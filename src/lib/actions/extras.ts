"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { requireMembership } from "@/lib/auth/dal";
import { guideTags } from "@/lib/domain/guide";
import { createClient } from "@/lib/supabase/server";
import { syncExtraTranslations } from "@/lib/translation/service";
import { type ActionResult, fieldErrors, optionalText, requiredText, uuid } from "@/lib/validation/common";

const GENERIC_ERROR = "Noe gikk galt. Prøv igjen om litt.";

const extraSchema = z.object({
  id: uuid.optional(),
  title: requiredText(120, "Gi tillegget et navn, f.eks. Sen utsjekk"),
  description: z.string().trim().max(1000, "Maks 1000 tegn").default(""),
  price: optionalText(60),
  active: z.boolean().default(true),
});

async function invalidate(propertyId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("properties").select("id, slug").eq("id", propertyId).maybeSingle();
  if (data) for (const tag of guideTags(data)) updateTag(tag);
}

export async function saveExtra(propertyId: string, input: unknown): Promise<ActionResult> {
  const { organizationId } = await requireMembership();
  if (!uuid.safeParse(propertyId).success) return { ok: false, message: GENERIC_ERROR };
  const parsed = extraSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: "Sjekk feltene.", fieldErrors: fieldErrors(parsed.error) };
  const v = parsed.data;
  const supabase = await createClient();
  const fields = { title: v.title, description: v.description, price_text: v.price, active: v.active };

  let row;
  if (v.id) {
    const { data, error } = await supabase
      .from("extras")
      .update(fields)
      .eq("id", v.id)
      .eq("property_id", propertyId)
      .select("id, title, description, translations, source_hash")
      .maybeSingle();
    if (error || !data) return { ok: false, message: GENERIC_ERROR };
    row = data;
  } else {
    const { data: last } = await supabase
      .from("extras")
      .select("position")
      .eq("property_id", propertyId)
      .order("position", { ascending: false })
      .limit(1)
      .maybeSingle();
    const { data, error } = await supabase
      .from("extras")
      .insert({ ...fields, property_id: propertyId, organization_id: organizationId, position: (last?.position ?? -1) + 1 })
      .select("id, title, description, translations, source_hash")
      .single();
    if (error || !data) {
      console.error("saveExtra failed", error);
      return { ok: false, message: GENERIC_ERROR };
    }
    row = data;
  }
  // Guests reading the guide in another language see it translated too.
  if (v.active) await syncExtraTranslations(supabase, propertyId, [row]);
  await invalidate(propertyId);
  refresh();
  return { ok: true };
}

export async function deleteExtra(extraId: string): Promise<ActionResult> {
  await requireMembership();
  if (!uuid.safeParse(extraId).success) return { ok: false, message: GENERIC_ERROR };
  const supabase = await createClient();
  const { data, error } = await supabase.from("extras").delete().eq("id", extraId).select("property_id").maybeSingle();
  if (error || !data) return { ok: false, message: GENERIC_ERROR };
  await invalidate(data.property_id);
  refresh();
  return { ok: true };
}

export async function decideExtraRequest(requestId: string, status: "approved" | "declined" | "pending"): Promise<ActionResult> {
  await requireMembership();
  if (!uuid.safeParse(requestId).success || !["approved", "declined", "pending"].includes(status)) {
    return { ok: false, message: GENERIC_ERROR };
  }
  const supabase = await createClient();
  const { error } = await supabase
    .from("extra_requests")
    .update({ status, decided_at: status === "pending" ? null : new Date().toISOString() })
    .eq("id", requestId);
  if (error) return { ok: false, message: GENERIC_ERROR };
  refresh();
  return { ok: true };
}
