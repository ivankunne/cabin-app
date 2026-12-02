"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { requireMembership } from "@/lib/auth/dal";
import { KNOWLEDGE_CATEGORIES } from "@/lib/domain/categories";
import { guideTags } from "@/lib/domain/guide";
import type { Json } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { type ActionResult, fieldErrors, uuid } from "@/lib/validation/common";
import { translationEnabled } from "@/lib/translation/deepl";
import { saveHostTranslation, syncItemTranslations, syncPropertyTranslation } from "@/lib/translation/service";
import { knowledgeItemSchema } from "@/lib/validation/knowledge";

const GENERIC_ERROR = "Noe gikk galt. Prøv igjen om litt.";

async function invalidateForProperty(propertyId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("properties").select("id, slug").eq("id", propertyId).maybeSingle();
  if (data) for (const tag of guideTags(data)) updateTag(tag);
}

const hostTranslationSchema = z
  .object({ title: z.string().trim().max(300), body: z.string().trim().max(16000) })
  .nullable()
  .optional();

/**
 * Create or update a knowledge item. Its English version is refreshed too:
 * the host's own translation if they edited it, otherwise a machine one.
 */
export async function saveKnowledgeItem(
  input: unknown,
  translationInput?: unknown,
): Promise<ActionResult<{ id: string }>> {
  const { user } = await requireMembership();
  const hostTranslation = hostTranslationSchema.safeParse(translationInput);
  const parsed = knowledgeItemSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Sjekk feltene som er markert.", fieldErrors: fieldErrors(parsed.error) };
  }
  const v = parsed.data;
  const supabase = await createClient();

  const fields = {
    category: v.category,
    title: v.title,
    body: v.body,
    visibility: v.visibility,
    status: v.status,
    is_featured: v.isFeatured,
    details: v.details as Json,
    updated_by: user.id,
    published_at: v.status === "published" ? new Date().toISOString() : null,
  };

  let id = v.id;
  if (id) {
    const { data, error } = await supabase
      .from("knowledge_items")
      .update(fields)
      .eq("id", id)
      .eq("property_id", v.propertyId)
      .select("id")
      .maybeSingle();
    if (error || !data) {
      console.error("saveKnowledgeItem update failed", error);
      return { ok: false, message: GENERIC_ERROR };
    }
  } else {
    const { data: last } = await supabase
      .from("knowledge_items")
      .select("position")
      .eq("property_id", v.propertyId)
      .eq("category", v.category)
      .order("position", { ascending: false })
      .limit(1)
      .maybeSingle();
    const { data, error } = await supabase
      .from("knowledge_items")
      .insert({
        ...fields,
        property_id: v.propertyId,
        source: "host",
        created_by: user.id,
        position: (last?.position ?? -1) + 1,
      })
      .select("id")
      .single();
    if (error || !data) {
      console.error("saveKnowledgeItem insert failed", error);
      return { ok: false, message: GENERIC_ERROR };
    }
    id = data.id;
  }

  const saved = { id: id!, title: v.title, body: v.body, status: v.status, visibility: v.visibility, category: v.category };
  if (hostTranslation.success && hostTranslation.data?.title) {
    await saveHostTranslation(supabase, saved, hostTranslation.data);
  } else {
    await syncItemTranslations(supabase, v.propertyId, [saved]);
  }

  await invalidateForProperty(v.propertyId);
  refresh();
  return { ok: true, data: { id: id! } };
}

export async function deleteKnowledgeItem(itemId: string): Promise<ActionResult> {
  await requireMembership();
  if (!uuid.safeParse(itemId).success) return { ok: false, message: GENERIC_ERROR };
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("knowledge_items")
    .delete()
    .eq("id", itemId)
    .select("property_id")
    .maybeSingle();
  if (error || !data) return { ok: false, message: GENERIC_ERROR };
  await invalidateForProperty(data.property_id);
  refresh();
  return { ok: true };
}

/** Approve AI suggestions as-is: they become published, trusted knowledge. */
export async function acceptSuggestions(
  propertyId: string,
  itemIds: string[],
): Promise<ActionResult<{ accepted: number }>> {
  const { user } = await requireMembership();
  const parsed = z.object({ propertyId: uuid, itemIds: z.array(uuid).min(1).max(200) }).safeParse({
    propertyId,
    itemIds,
  });
  if (!parsed.success) return { ok: false, message: GENERIC_ERROR };

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("knowledge_items")
    .update({ status: "published", published_at: new Date().toISOString(), updated_by: user.id })
    .eq("property_id", parsed.data.propertyId)
    .eq("status", "suggested")
    .in("id", parsed.data.itemIds)
    .select("id, title, body, status, visibility, category");
  if (error) {
    console.error("acceptSuggestions failed", error);
    return { ok: false, message: GENERIC_ERROR };
  }
  await syncItemTranslations(supabase, parsed.data.propertyId, data);
  await invalidateForProperty(parsed.data.propertyId);
  refresh();
  return { ok: true, data: { accepted: data.length } };
}

export async function dismissSuggestions(propertyId: string, itemIds: string[]): Promise<ActionResult> {
  await requireMembership();
  const parsed = z.object({ propertyId: uuid, itemIds: z.array(uuid).min(1).max(200) }).safeParse({
    propertyId,
    itemIds,
  });
  if (!parsed.success) return { ok: false, message: GENERIC_ERROR };
  const supabase = await createClient();
  const { error } = await supabase
    .from("knowledge_items")
    .delete()
    .eq("property_id", parsed.data.propertyId)
    .eq("status", "suggested")
    .in("id", parsed.data.itemIds);
  if (error) return { ok: false, message: GENERIC_ERROR };
  refresh();
  return { ok: true };
}

/** Persist a new order within one category. */
export async function reorderKnowledge(
  propertyId: string,
  category: string,
  orderedIds: string[],
): Promise<ActionResult> {
  await requireMembership();
  const parsed = z
    .object({ propertyId: uuid, category: z.enum(KNOWLEDGE_CATEGORIES), orderedIds: z.array(uuid).max(200) })
    .safeParse({ propertyId, category, orderedIds });
  if (!parsed.success) return { ok: false, message: GENERIC_ERROR };
  const supabase = await createClient();
  const results = await Promise.all(
    parsed.data.orderedIds.map((id, position) =>
      supabase
        .from("knowledge_items")
        .update({ position })
        .eq("id", id)
        .eq("property_id", parsed.data.propertyId)
        .eq("category", parsed.data.category),
    ),
  );
  if (results.some((r) => r.error)) return { ok: false, message: GENERIC_ERROR };
  await invalidateForProperty(parsed.data.propertyId);
  refresh();
  return { ok: true };
}

/** Translate every guest-visible item whose English version is missing or outdated. */
export async function translateMissing(propertyId: string): Promise<ActionResult<{ translated: number }>> {
  await requireMembership();
  if (!uuid.safeParse(propertyId).success) return { ok: false, message: GENERIC_ERROR };
  if (!translationEnabled()) return { ok: false, message: "Automatisk oversettelse er ikke aktivert." };
  const supabase = await createClient();
  const { data: items, error } = await supabase
    .from("knowledge_items")
    .select("id, title, body, status, visibility, category")
    .eq("property_id", propertyId);
  if (error) return { ok: false, message: GENERIC_ERROR };
  const result = await syncItemTranslations(supabase, propertyId, items);
  if (result.failed) return { ok: false, message: "Oversettelsen feilet. Prøv igjen om litt." };
  // The tagline and welcome note are part of the guide too.
  const { data: property } = await supabase
    .from("properties")
    .select("id, tagline, welcome_message, content_language")
    .eq("id", propertyId)
    .maybeSingle();
  if (property) await syncPropertyTranslation(supabase, property);
  await invalidateForProperty(propertyId);
  refresh();
  return { ok: true, data: { translated: result.translated } };
}
