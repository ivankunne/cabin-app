"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { requireMembership } from "@/lib/auth/dal";
import { type ImportedFacts, parseGuideText } from "@/lib/import/parse-text";
import type { TablesInsert } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { type ActionResult, uuid } from "@/lib/validation/common";

const inputSchema = z.object({
  propertyId: uuid,
  text: z.string().trim().min(1, "Lim inn litt tekst først.").max(60_000, "Teksten er for lang (maks 60 000 tegn)."),
});

/**
 * Splits pasted text into suggested guide entries (status "suggested") for
 * the host to review. Nothing becomes guest-visible until it is approved.
 */
export async function importGuideText(
  propertyId: string,
  text: string,
): Promise<ActionResult<{ count: number; facts: ImportedFacts }>> {
  const { user } = await requireMembership();
  const parsed = inputSchema.safeParse({ propertyId, text });
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Ugyldig tekst." };

  const supabase = await createClient();
  // RLS: only returns the property if the user belongs to its organisation.
  const { data: property } = await supabase.from("properties").select("id").eq("id", propertyId).maybeSingle();
  if (!property) return { ok: false, message: "Fant ikke stedet." };

  const { items, facts } = parseGuideText(parsed.data.text);
  if (items.length > 0) {
    const rows: TablesInsert<"knowledge_items">[] = items.map((item, index) => ({
      property_id: propertyId,
      category: item.category,
      title: item.title,
      body: item.body,
      visibility: item.visibility,
      status: "suggested",
      source: "import",
      source_excerpt: item.sourceExcerpt,
      position: 1000 + index,
      created_by: user.id,
      updated_by: user.id,
    }));
    const { error } = await supabase.from("knowledge_items").insert(rows);
    if (error) {
      console.error("importGuideText failed", error);
      return { ok: false, message: "Noe gikk galt. Prøv igjen om litt." };
    }
  }

  refresh();
  return { ok: true, data: { count: items.length, facts } };
}
