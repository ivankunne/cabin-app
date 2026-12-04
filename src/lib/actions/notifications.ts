"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";
import { type ActionResult, uuid } from "@/lib/validation/common";

export async function markNotificationRead(id: string): Promise<ActionResult> {
  await requireMembership();
  if (!uuid.safeParse(id).success) return { ok: false, message: "Ugyldig varsel." };
  const supabase = await createClient();
  const { error } = await supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id).is("read_at", null);
  if (error) return { ok: false, message: "Noe gikk galt." };
  refresh();
  return { ok: true };
}

export async function markAllNotificationsRead(): Promise<ActionResult> {
  const { organizationId } = await requireMembership();
  const supabase = await createClient();
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("organization_id", organizationId)
    .is("read_at", null);
  if (error) return { ok: false, message: "Noe gikk galt." };
  refresh();
  return { ok: true };
}

export async function setEmailAlerts(enabled: boolean): Promise<ActionResult> {
  const { user } = await requireMembership();
  if (!z.boolean().safeParse(enabled).success) return { ok: false, message: "Ugyldig valg." };
  const supabase = await createClient();
  const { error } = await supabase.from("profiles").update({ email_alerts: enabled }).eq("id", user.id);
  if (error) return { ok: false, message: "Kunne ikke lagre valget." };
  refresh();
  return { ok: true };
}
