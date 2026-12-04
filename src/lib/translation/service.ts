import "server-only";
import type { createClient } from "@/lib/supabase/server";
import { translateTexts, translationEnabled } from "./deepl";
import { knowledgeSourceHash, propertySourceHash } from "./hash";
import { TRANSLATION_LOCALES, TRANSLATION_TARGETS, type TranslationLocale } from "./locales";

type Supabase = Awaited<ReturnType<typeof createClient>>;

export { TRANSLATION_LOCALES, TRANSLATION_TARGETS, type TranslationLocale } from "./locales";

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
 * Machine-translate the given items into every guest language where the
 * stored translation is missing or stale. Never throws: a failed translation
 * must not fail a save — guests see the original until the next attempt.
 */
export async function syncItemTranslations(
  supabase: Supabase,
  propertyId: string,
  items: ItemForTranslation[],
): Promise<{ translated: number; failed: boolean }> {
  const candidates = items.filter(needsTranslation);
  if (!translationEnabled() || candidates.length === 0) return { translated: 0, failed: false };
  if ((await contentLanguage(supabase, propertyId)) !== "nb") return { translated: 0, failed: false };

  let translated = 0;
  try {
    const { data: existing } = await supabase
      .from("knowledge_translations")
      .select("item_id, locale, source_hash")
      .in(
        "item_id",
        candidates.map((i) => i.id),
      );
    const current = new Map((existing ?? []).map((t) => [`${t.item_id}:${t.locale}`, t.source_hash]));

    for (const locale of TRANSLATION_LOCALES) {
      const todo = candidates.filter((i) => current.get(`${i.id}:${locale}`) !== knowledgeSourceHash(i.title, i.body));
      if (todo.length === 0) continue;
      const out = await translateTexts(
        todo.flatMap((i) => [i.title, i.body]),
        { target: TRANSLATION_TARGETS[locale] },
      );
      const rows = todo.map((item, index) => ({
        item_id: item.id,
        locale,
        title: (out[index * 2] || item.title).slice(0, 300),
        body: out[index * 2 + 1].slice(0, 16000),
        source_hash: knowledgeSourceHash(item.title, item.body),
        origin: "machine" as const,
      }));
      const { error } = await supabase.from("knowledge_translations").upsert(rows, { onConflict: "item_id,locale" });
      if (error) throw error;
      translated += todo.length;
    }
    return { translated, failed: false };
  } catch (error) {
    console.error("item translation failed", error);
    return { translated, failed: true };
  }
}

/** Store a translation the host wrote or corrected themselves. */
export async function saveHostTranslation(
  supabase: Supabase,
  item: { id: string; title: string; body: string },
  translation: { locale: TranslationLocale; title: string; body: string },
) {
  const { error } = await supabase.from("knowledge_translations").upsert(
    {
      item_id: item.id,
      locale: translation.locale,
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
      .select("locale, source_hash")
      .eq("property_id", property.id);
    const current = new Map((existing ?? []).map((t) => [t.locale, t.source_hash]));
    for (const locale of TRANSLATION_LOCALES) {
      if (current.get(locale) === hash) continue;
      const [tagline, welcome] = await translateTexts([property.tagline ?? "", property.welcome_message ?? ""], {
        target: TRANSLATION_TARGETS[locale],
      });
      const { error } = await supabase.from("property_translations").upsert(
        {
          property_id: property.id,
          locale,
          tagline: tagline || null,
          welcome_message: welcome || null,
          source_hash: hash,
          origin: "machine",
        },
        { onConflict: "property_id,locale" },
      );
      if (error) throw error;
    }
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

export type ItemTranslations = Partial<Record<TranslationLocale, ItemTranslationState>>;

/** Translation state per item and language, for the host editor. */
export async function getItemTranslations(
  supabase: Supabase,
  items: { id: string; title: string; body: string }[],
): Promise<Record<string, ItemTranslations>> {
  if (items.length === 0) return {};
  const { data, error } = await supabase
    .from("knowledge_translations")
    .select("item_id, locale, title, body, origin, source_hash")
    .in(
      "item_id",
      items.map((i) => i.id),
    );
  if (error) throw error;
  const byId = new Map(items.map((i) => [i.id, i]));
  const out: Record<string, ItemTranslations> = {};
  for (const t of data ?? []) {
    const item = byId.get(t.item_id);
    if (!item || !(t.locale in TRANSLATION_TARGETS)) continue;
    (out[t.item_id] ??= {})[t.locale as TranslationLocale] = {
      title: t.title,
      body: t.body,
      origin: t.origin,
      stale: t.source_hash !== knowledgeSourceHash(item.title, item.body),
    };
  }
  return out;
}

/** True when an item is missing a current translation in any guest language. */
export function missingAnyTranslation(translations: ItemTranslations | undefined): boolean {
  return TRANSLATION_LOCALES.some((locale) => {
    const t = translations?.[locale];
    return !t || t.stale;
  });
}

type ExtraForTranslation = {
  id: string;
  title: string;
  description: string;
  translations: unknown;
  source_hash: string | null;
};

/**
 * Translate extras (late checkout, firewood …) into every guest language.
 * Stored on the row with the hash of the text they were made from; only
 * changed extras are sent to DeepL.
 */
export async function syncExtraTranslations(
  supabase: Supabase,
  propertyId: string,
  extras: ExtraForTranslation[],
): Promise<{ translated: number; failed: boolean }> {
  if (!translationEnabled() || extras.length === 0) return { translated: 0, failed: false };
  if ((await contentLanguage(supabase, propertyId)) !== "nb") return { translated: 0, failed: false };
  const todo = extras.filter((e) => {
    const hash = knowledgeSourceHash(e.title, e.description);
    const t = (e.translations ?? {}) as Record<string, unknown>;
    return e.source_hash !== hash || TRANSLATION_LOCALES.some((l) => !t[l]);
  });
  if (todo.length === 0) return { translated: 0, failed: false };
  try {
    const out: Record<string, Record<string, { title: string; description: string }>> = {};
    for (const locale of TRANSLATION_LOCALES) {
      const texts = await translateTexts(
        todo.flatMap((e) => [e.title, e.description]),
        { target: TRANSLATION_TARGETS[locale] },
      );
      todo.forEach((e, i) => {
        (out[e.id] ??= {})[locale] = { title: texts[i * 2] || e.title, description: texts[i * 2 + 1] ?? "" };
      });
    }
    for (const e of todo) {
      const { error } = await supabase
        .from("extras")
        .update({ translations: out[e.id], source_hash: knowledgeSourceHash(e.title, e.description) })
        .eq("id", e.id);
      if (error) throw error;
    }
    return { translated: todo.length, failed: false };
  } catch (error) {
    console.error("extra translation failed", error);
    return { translated: 0, failed: true };
  }
}
