import "server-only";
import type { createClient } from "@/lib/supabase/server";
import { translateTexts, translationEnabled } from "./deepl";
import { knowledgeSourceHash, propertySourceHash } from "./hash";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** Locales we translate host content into. Content written in English is left as is. */
export const TRANSLATION_LOCALE = "en" as const;

type ItemForTranslation = {
  id: string;
  title: string;
  body: string;
  status: string;
  visibility: string;
  category: string;
};

/** Only content guests can actually see is worth translating. */
function needsTranslation(item: ItemForTranslation): boolean {
  return item.status === "published" && item.visibility === "guest" && item.category !== "operations";
}

async function contentLanguage(supabase: Supabase, propertyId: string): Promise<string> {
  const { data } = await supabase.from("properties").select("content_language").eq("id", propertyId).maybeSingle();
  return data?.content_language ?? "nb";
}

/**
 * Machine-translate the given items where the stored translation is missing
 * or stale. Never throws: a failed translation must not fail a save — guests
 * simply see the original text until the next successful attempt.
 */
export async function syncItemTranslations(
  supabase: Supabase,
  propertyId: string,
  items: ItemForTranslation[],
): Promise<{ translated: number; failed: boolean }> {
  const candidates = items.filter(needsTranslation);
  if (!translationEnabled() || candidates.length === 0) return { translated: 0, failed: false };
  if ((await contentLanguage(supabase, propertyId)) !== "nb") return { translated: 0, failed: false };

  try {
    const { data: existing } = await supabase
      .from("knowledge_translations")
      .select("item_id, source_hash")
      .eq("locale", TRANSLATION_LOCALE)
      .in(
        "item_id",
        candidates.map((i) => i.id),
      );
    const current = new Map((existing ?? []).map((t) => [t.item_id, t.source_hash]));
    const todo = candidates.filter((i) => current.get(i.id) !== knowledgeSourceHash(i.title, i.body));
    if (todo.length === 0) return { translated: 0, failed: false };

    const translated = await translateTexts(todo.flatMap((i) => [i.title, i.body]));
    const rows = todo.map((item, index) => ({
      item_id: item.id,
      locale: TRANSLATION_LOCALE,
      title: (translated[index * 2] || item.title).slice(0, 300),
      body: translated[index * 2 + 1].slice(0, 16000),
      source_hash: knowledgeSourceHash(item.title, item.body),
      origin: "machine" as const,
    }));
    const { error } = await supabase.from("knowledge_translations").upsert(rows, { onConflict: "item_id,locale" });
    if (error) throw error;
    return { translated: rows.length, failed: false };
  } catch (error) {
    console.error("item translation failed", error);
    return { translated: 0, failed: true };
  }
}

/** Store a translation the host wrote or corrected themselves. */
export async function saveHostTranslation(
  supabase: Supabase,
  item: { id: string; title: string; body: string },
  translation: { title: string; body: string },
) {
  const { error } = await supabase.from("knowledge_translations").upsert(
    {
      item_id: item.id,
      locale: TRANSLATION_LOCALE,
      title: translation.title,
      body: translation.body,
      source_hash: knowledgeSourceHash(item.title, item.body),
      origin: "host",
    },
    { onConflict: "item_id,locale" },
  );
  if (error) console.error("saveHostTranslation failed", error);
}

export async function syncPropertyTranslation(
  supabase: Supabase,
  property: { id: string; tagline: string | null; welcome_message: string | null; content_language: string },
): Promise<void> {
  if (!translationEnabled() || property.content_language !== "nb") return;
  if (!property.tagline && !property.welcome_message) return;
  const hash = propertySourceHash(property.tagline, property.welcome_message);
  try {
    const { data: existing } = await supabase
      .from("property_translations")
      .select("source_hash")
      .eq("property_id", property.id)
      .eq("locale", TRANSLATION_LOCALE)
      .maybeSingle();
    if (existing?.source_hash === hash) return;
    const [tagline, welcome] = await translateTexts([property.tagline ?? "", property.welcome_message ?? ""]);
    const { error } = await supabase.from("property_translations").upsert(
      {
        property_id: property.id,
        locale: TRANSLATION_LOCALE,
        tagline: tagline || null,
        welcome_message: welcome || null,
        source_hash: hash,
        origin: "machine",
      },
      { onConflict: "property_id,locale" },
    );
    if (error) throw error;
  } catch (error) {
    console.error("property translation failed", error);
  }
}

export type ItemTranslationState = {
  title: string;
  body: string;
  origin: "machine" | "host";
  stale: boolean;
};

/** Translation state per item, for the host editor. */
export async function getItemTranslations(
  supabase: Supabase,
  items: { id: string; title: string; body: string }[],
): Promise<Record<string, ItemTranslationState>> {
  if (items.length === 0) return {};
  const { data, error } = await supabase
    .from("knowledge_translations")
    .select("item_id, title, body, origin, source_hash")
    .eq("locale", TRANSLATION_LOCALE)
    .in(
      "item_id",
      items.map((i) => i.id),
    );
  if (error) throw error;
  const byId = new Map(items.map((i) => [i.id, i]));
  const out: Record<string, ItemTranslationState> = {};
  for (const t of data ?? []) {
    const item = byId.get(t.item_id);
    if (!item) continue;
    out[t.item_id] = {
      title: t.title,
      body: t.body,
      origin: t.origin,
      stale: t.source_hash !== knowledgeSourceHash(item.title, item.body),
    };
  }
  return out;
}
