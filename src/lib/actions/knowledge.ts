"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { requireMembership } from "@/lib/auth/dal";
import { KNOWLEDGE_CATEGORIES } from "@/lib/domain/categories";
import { guideTags } from "@/lib/domain/guide";
import { PHOTO_BUCKET } from "@/lib/storage";
import type { Json } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";
import { type ActionResult, fieldErrors, uuid } from "@/lib/validation/common";
import { translationEnabled } from "@/lib/translation/deepl";
import { TRANSLATION_LOCALES } from "@/lib/translation/locales";
import { saveHostTranslation, syncItemTranslations, syncPropertyTranslation } from "@/lib/translation/service";
import { knowledgeItemSchema } from "@/lib/validation/knowledge";

const GENERIC_ERROR = "Noe gikk galt. Prøv igjen om litt.";

async function invalidateForProperty(propertyId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("properties").select("id, slug").eq("id", propertyId).maybeSingle();
  if (data) for (const tag of guideTags(data)) updateTag(tag);
}

const hostTranslationsSchema = z
  .array(
    z.object({
      locale: z.enum(TRANSLATION_LOCALES),
      title: z.string().trim().min(1).max(300),
      body: z.string().trim().max(16000),
    }),
  )
  .max(TRANSLATION_LOCALES.length)
  .optional();

/**
 * Create or update a knowledge item. Its translations are refreshed too: the
 * host's own wording for languages they edited, machine translation for the rest.
 */
export async function saveKnowledgeItem(
  input: unknown,
  translationInput?: unknown,
): Promise<ActionResult<{ id: string }>> {
  const { user, organizationId } = await requireMembership();
  const hostTranslations = hostTranslationsSchema.safeParse(translationInput);
  const parsed = knowledgeItemSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: "Sjekk feltene som er markert.", fieldErrors: fieldErrors(parsed.error) };
  }
  const v = parsed.data;
  const supabase = await createClient();

  // Photos must live in this property's folder (storage RLS already enforced
  // the organisation on upload; this keeps rows and files consistent).
  if (v.image && !v.image.path.startsWith(`${organizationId}/${v.propertyId}/items/`)) {
    return { ok: false, message: GENERIC_ERROR };
  }
  let previousImage: string | null = null;
  if (v.id && v.image !== undefined) {
    const { data } = await supabase.from("knowledge_items").select("image_path").eq("id", v.id).maybeSingle();
    previousImage = data?.image_path ?? null;
  }

  const fields = {
    ...(v.image !== undefined && {
      image_path: v.image?.path ?? null,
      image_alt: v.image?.alt ?? null,
      image_width: v.image?.width ?? null,
      image_height: v.image?.height ?? null,
    }),
    category: v.category,
    title: v.title,
    body: v.body,
    visibility: v.visibility,
    status: v.status,
    is_featured: v.isFeatured,
    stay_only: v.stayOnly,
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

  if (previousImage && previousImage !== (v.image?.path ?? null)) {
    await supabase.storage.from(PHOTO_BUCKET).remove([previousImage]);
  }

  const saved = { id: id!, title: v.title, body: v.body, status: v.status, visibility: v.visibility, category: v.category };
  for (const translation of hostTranslations.success ? (hostTranslations.data ?? []) : []) {
    await saveHostTranslation(supabase, saved, translation);
  }
  // Languages the host didn't touch (or that are now outdated) get machine translation.
  await syncItemTranslations(supabase, v.propertyId, [saved]);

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
    .select("property_id, image_path")
    .maybeSingle();
  if (error || !data) return { ok: false, message: GENERIC_ERROR };
  if (data.image_path) await supabase.storage.from(PHOTO_BUCKET).remove([data.image_path]);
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

const MAX_ALIASES = 50;

/**
 * Learn from a gap: link a guest question the guide couldn't answer to the
 * entry that answers it. The phrasing is remembered on the entry, so the
 * assistant matches it next time, and the gap is marked as resolved.
 */
export async function linkQuestionToItem(questionId: string, itemId: string): Promise<ActionResult> {
  await requireMembership();
  if (!uuid.safeParse(questionId).success || !uuid.safeParse(itemId).success) {
    return { ok: false, message: GENERIC_ERROR };
  }
  const supabase = await createClient();
  const [{ data: question }, { data: item }] = await Promise.all([
    supabase.from("guest_questions").select("id, question, property_id").eq("id", questionId).maybeSingle(),
    supabase.from("knowledge_items").select("id, property_id, question_aliases").eq("id", itemId).maybeSingle(),
  ]);
  if (!question || !item || question.property_id !== item.property_id) {
    return { ok: false, message: "Fant ikke spørsmålet eller punktet." };
  }

  const phrasing = question.question.trim().slice(0, 300);
  const aliases = item.question_aliases.some((a) => a.toLowerCase() === phrasing.toLowerCase())
    ? item.question_aliases
    : [...item.question_aliases, phrasing].slice(-MAX_ALIASES);

  const [itemUpdate, questionUpdate] = await Promise.all([
    supabase.from("knowledge_items").update({ question_aliases: aliases }).eq("id", itemId),
    supabase.from("guest_questions").update({ resolved_item_id: itemId }).eq("id", questionId),
  ]);
  if (itemUpdate.error || questionUpdate.error) {
    console.error("linkQuestionToItem failed", itemUpdate.error ?? questionUpdate.error);
    return { ok: false, message: GENERIC_ERROR };
  }
  await invalidateForProperty(item.property_id);
  refresh();
  return { ok: true };
}

/** Forget a guest phrasing previously linked to an entry. */
export async function removeQuestionAlias(itemId: string, alias: string): Promise<ActionResult> {
  await requireMembership();
  if (!uuid.safeParse(itemId).success) return { ok: false, message: GENERIC_ERROR };
  const supabase = await createClient();
  const { data: item } = await supabase
    .from("knowledge_items")
    .select("id, property_id, question_aliases")
    .eq("id", itemId)
    .maybeSingle();
  if (!item) return { ok: false, message: GENERIC_ERROR };
  const { error } = await supabase
    .from("knowledge_items")
    .update({ question_aliases: item.question_aliases.filter((a) => a !== alias) })
    .eq("id", itemId);
  if (error) return { ok: false, message: GENERIC_ERROR };
  await invalidateForProperty(item.property_id);
  refresh();
  return { ok: true };
}

const copySchema = z.object({
  itemIds: z.array(uuid).min(1).max(200),
  targetPropertyId: uuid,
});

/**
 * Copies entries (with their photos and translations) to another property in
 * the same organisation — handy for hosts with several similar places.
 * Translations are copied as they are, so nothing is sent to DeepL again.
 */
export async function copyKnowledgeItems(input: unknown): Promise<ActionResult<{ copied: number }>> {
  const { user, organizationId } = await requireMembership();
  const parsed = copySchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: GENERIC_ERROR };
  const { itemIds, targetPropertyId } = parsed.data;
  const supabase = await createClient();

  const [{ data: target }, { data: items, error }] = await Promise.all([
    supabase.from("properties").select("id, organization_id").eq("id", targetPropertyId).maybeSingle(),
    supabase
      .from("knowledge_items")
      .select("*")
      .in("id", itemIds)
      .neq("status", "suggested")
      .order("position", { ascending: true }),
  ]);
  if (error || !target || target.organization_id !== organizationId || !items?.length) {
    return { ok: false, message: "Fant ikke stedet eller punktene." };
  }
  if (items.some((i) => i.property_id === targetPropertyId)) {
    return { ok: false, message: "Velg et annet sted enn det du kopierer fra." };
  }

  const { data: positions } = await supabase
    .from("knowledge_items")
    .select("category, position")
    .eq("property_id", targetPropertyId);
  const nextPosition = new Map<string, number>();
  for (const p of positions ?? []) nextPosition.set(p.category, Math.max(nextPosition.get(p.category) ?? -1, p.position));

  let copied = 0;
  for (const item of items) {
    let imagePath: string | null = null;
    if (item.image_path) {
      const path = `${organizationId}/${targetPropertyId}/items/${crypto.randomUUID()}.jpg`;
      const { error: copyError } = await supabase.storage.from(PHOTO_BUCKET).copy(item.image_path, path);
      if (copyError) console.error("copy item photo failed", copyError);
      else imagePath = path;
    }
    const position = (nextPosition.get(item.category) ?? -1) + 1;
    nextPosition.set(item.category, position);
    const { data: created, error: insertError } = await supabase
      .from("knowledge_items")
      .insert({
        property_id: targetPropertyId,
        category: item.category,
        title: item.title,
        body: item.body,
        details: item.details,
        status: item.status,
        visibility: item.visibility,
        source: "host",
        is_featured: item.is_featured,
        stay_only: item.stay_only,
        question_aliases: item.question_aliases,
        image_path: imagePath,
        image_alt: imagePath ? item.image_alt : null,
        image_width: imagePath ? item.image_width : null,
        image_height: imagePath ? item.image_height : null,
        position,
        created_by: user.id,
        updated_by: user.id,
        published_at: item.status === "published" ? new Date().toISOString() : null,
      })
      .select("id")
      .single();
    if (insertError || !created) {
      console.error("copyKnowledgeItems insert failed", insertError);
      continue;
    }
    copied++;

    const { data: translations } = await supabase
      .from("knowledge_translations")
      .select("locale, title, body, source_hash, origin")
      .eq("item_id", item.id);
    if (translations?.length) {
      const { error: trError } = await supabase
        .from("knowledge_translations")
        .insert(translations.map((t) => ({ ...t, item_id: created.id })));
      if (trError) console.error("copy translations failed", trError);
    }
  }

  if (copied === 0) return { ok: false, message: GENERIC_ERROR };
  await invalidateForProperty(targetPropertyId);
  refresh();
  return { ok: true, data: { copied } };
}
