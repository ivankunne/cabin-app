"use server";

import { randomBytes } from "node:crypto";
import { refresh } from "next/cache";
import { z } from "zod";
import { requireMembership } from "@/lib/auth/dal";
import { isAllowedCalendarUrl } from "@/lib/calendar/ical";
import { syncFeed } from "@/lib/calendar/sync";
import { createClient } from "@/lib/supabase/server";
import { type ActionResult, fieldErrors, optionalText, requiredText, uuid } from "@/lib/validation/common";

const GENERIC_ERROR = "Noe gikk galt. Prøv igjen om litt.";

const staySchema = z
  .object({
    guestName: optionalText(120),
    checkIn: z.iso.date("Velg ankomstdato"),
    checkOut: z.iso.date("Velg avreisedato"),
  })
  .refine((v) => v.checkOut >= v.checkIn, { path: ["checkOut"], message: "Avreise må være etter ankomst" })
  .refine((v) => (Date.parse(v.checkOut) - Date.parse(v.checkIn)) / 86_400_000 <= 120, {
    path: ["checkOut"],
    message: "Et opphold kan være maks 120 netter",
  });

export async function createStay(propertyId: string, input: unknown): Promise<ActionResult<{ token: string }>> {
  const { organizationId } = await requireMembership();
  if (!uuid.safeParse(propertyId).success) return { ok: false, message: GENERIC_ERROR };
  const parsed = staySchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Sjekk feltene.", fieldErrors: fieldErrors(parsed.error) };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("stays")
    .insert({
      property_id: propertyId,
      organization_id: organizationId,
      guest_name: parsed.data.guestName,
      check_in: parsed.data.checkIn,
      check_out: parsed.data.checkOut,
    })
    .select("token")
    .single();
  if (error || !data) {
    console.error("createStay failed", error);
    return { ok: false, message: GENERIC_ERROR };
  }
  refresh();
  return { ok: true, data: { token: data.token } };
}

export async function updateStayGuestName(stayId: string, guestName: string): Promise<ActionResult> {
  await requireMembership();
  const name = optionalText(120).safeParse(guestName);
  if (!uuid.safeParse(stayId).success || !name.success) return { ok: false, message: "Navnet er for langt." };
  const supabase = await createClient();
  const { error } = await supabase.from("stays").update({ guest_name: name.data }).eq("id", stayId);
  if (error) return { ok: false, message: GENERIC_ERROR };
  refresh();
  return { ok: true };
}

/** "Not a booking": hide imported dates (e.g. blocked on Booking.com); later syncs keep them hidden. */
export async function setStayIgnored(stayId: string, ignored: boolean): Promise<ActionResult> {
  await requireMembership();
  if (!uuid.safeParse(stayId).success) return { ok: false, message: GENERIC_ERROR };
  const supabase = await createClient();
  const { error } = await supabase
    .from("stays")
    .update({ ignored_at: ignored ? new Date().toISOString() : null })
    .eq("id", stayId)
    .eq("source", "ical");
  if (error) return { ok: false, message: GENERIC_ERROR };
  refresh();
  return { ok: true };
}

const messageKind = z.enum(["before", "arrival", "departure"]);

/** Remember that a guest message was sent, so "I dag" stops suggesting it. */
export async function markMessageSent(stayId: string, kind: string, sent = true): Promise<ActionResult> {
  await requireMembership();
  const k = messageKind.safeParse(kind);
  if (!uuid.safeParse(stayId).success || !k.success) return { ok: false, message: GENERIC_ERROR };
  const supabase = await createClient();
  const { data } = await supabase.from("stays").select("messages_sent").eq("id", stayId).maybeSingle();
  if (!data) return { ok: false, message: GENERIC_ERROR };
  const current = (data.messages_sent && typeof data.messages_sent === "object" ? data.messages_sent : {}) as Record<string, string>;
  const next = { ...current };
  if (sent) next[k.data] = new Date().toISOString();
  else delete next[k.data];
  const { error } = await supabase.from("stays").update({ messages_sent: next }).eq("id", stayId);
  if (error) return { ok: false, message: GENERIC_ERROR };
  refresh();
  return { ok: true };
}

export async function deleteStay(stayId: string): Promise<ActionResult> {
  await requireMembership();
  if (!uuid.safeParse(stayId).success) return { ok: false, message: GENERIC_ERROR };
  const supabase = await createClient();
  const { error } = await supabase.from("stays").delete().eq("id", stayId);
  if (error) return { ok: false, message: GENERIC_ERROR };
  refresh();
  return { ok: true };
}

// ─── Calendar feeds ────────────────────────────────────────────────────

const feedSchema = z.object({
  label: requiredText(60, "Gi kalenderen et navn, f.eks. Airbnb"),
  url: z
    .string()
    .trim()
    .max(1000)
    .refine(isAllowedCalendarUrl, "Lim inn eksportlenken (iCal) fra Airbnb, Booking.com, Vrbo eller Google Kalender"),
});

export async function addCalendarFeed(
  propertyId: string,
  input: unknown,
): Promise<ActionResult<{ added: number; error?: string }>> {
  const { organizationId } = await requireMembership();
  if (!uuid.safeParse(propertyId).success) return { ok: false, message: GENERIC_ERROR };
  const parsed = feedSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Sjekk feltene.", fieldErrors: fieldErrors(parsed.error) };
  const supabase = await createClient();
  const { data: feed, error } = await supabase
    .from("calendar_feeds")
    .insert({ property_id: propertyId, organization_id: organizationId, label: parsed.data.label, url: parsed.data.url })
    .select("id, property_id, organization_id, label, url, last_synced_at")
    .single();
  if (error || !feed) {
    console.error("addCalendarFeed failed", error);
    return { ok: false, message: GENERIC_ERROR };
  }
  const result = await syncFeed(feed);
  refresh();
  return { ok: true, data: result.ok ? { added: result.added } : { added: 0, error: result.error } };
}

export async function syncCalendarFeed(feedId: string): Promise<ActionResult<{ added: number }>> {
  await requireMembership();
  if (!uuid.safeParse(feedId).success) return { ok: false, message: GENERIC_ERROR };
  // Read through RLS first: only members of the feed's organisation get here.
  const supabase = await createClient();
  const { data: feed } = await supabase
    .from("calendar_feeds")
    .select("id, property_id, organization_id, label, url, last_synced_at")
    .eq("id", feedId)
    .maybeSingle();
  if (!feed) return { ok: false, message: "Fant ikke kalenderen." };
  const result = await syncFeed(feed);
  refresh();
  return result.ok ? { ok: true, data: { added: result.added } } : { ok: false, message: result.error };
}

export async function removeCalendarFeed(feedId: string): Promise<ActionResult> {
  await requireMembership();
  if (!uuid.safeParse(feedId).success) return { ok: false, message: GENERIC_ERROR };
  const supabase = await createClient();
  const { error } = await supabase.from("calendar_feeds").delete().eq("id", feedId);
  if (error) return { ok: false, message: GENERIC_ERROR };
  refresh();
  return { ok: true };
}

// ─── Cleaner link & reports ────────────────────────────────────────────

export async function setCleanerLink(
  propertyId: string,
  mode: "enable" | "disable" | "regenerate",
): Promise<ActionResult> {
  await requireMembership();
  if (!uuid.safeParse(propertyId).success) return { ok: false, message: GENERIC_ERROR };
  const supabase = await createClient();
  const { data: property } = await supabase.from("properties").select("cleaner_token").eq("id", propertyId).maybeSingle();
  if (!property) return { ok: false, message: GENERIC_ERROR };
  const token = mode === "regenerate" || !property.cleaner_token ? randomBytes(16).toString("hex") : property.cleaner_token;
  const { error } = await supabase
    .from("properties")
    .update({ cleaner_enabled: mode !== "disable", cleaner_token: token })
    .eq("id", propertyId);
  if (error) {
    console.error("setCleanerLink failed", error);
    return { ok: false, message: GENERIC_ERROR };
  }
  refresh();
  return { ok: true };
}

export async function resolveReport(reportId: string, resolved: boolean): Promise<ActionResult> {
  await requireMembership();
  if (!uuid.safeParse(reportId).success) return { ok: false, message: GENERIC_ERROR };
  const supabase = await createClient();
  const { error } = await supabase
    .from("operation_reports")
    .update({ resolved_at: resolved ? new Date().toISOString() : null })
    .eq("id", reportId);
  if (error) return { ok: false, message: GENERIC_ERROR };
  refresh();
  return { ok: true };
}
