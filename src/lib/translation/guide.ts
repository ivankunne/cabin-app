import "server-only";
import { revalidateTag } from "next/cache";
import { guideTags } from "@/lib/domain/guide";
import { createAdminClient } from "@/lib/supabase/admin";
import type { createClient } from "@/lib/supabase/server";
import { deeplUsage, translationEnabled } from "./deepl";
import { syncExtraTranslations, syncItemTranslations, syncPropertyTranslation } from "./service";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** Stop automatic background translation when this share of the monthly quota is used. */
const QUOTA_GUARD = 0.9;

/**
 * Translates whatever is missing or out of date in one guide: every
 * guest-visible entry plus the tagline and welcome message. Entries that are
 * already translated cost nothing — only changed text is sent to DeepL.
 */
export async function translateGuide(
  supabase: Supabase,
  propertyId: string,
): Promise<{ translated: number; failed: boolean }> {
  const { data: items, error } = await supabase
    .from("knowledge_items")
    .select("id, title, body, status, visibility, category")
    .eq("property_id", propertyId);
  if (error) return { translated: 0, failed: true };
  const result = await syncItemTranslations(supabase, propertyId, items);
  const { data: property } = await supabase
    .from("properties")
    .select("id, tagline, welcome_message, content_language")
    .eq("id", propertyId)
    .maybeSingle();
  if (property) await syncPropertyTranslation(supabase, property);
  const { data: extras } = await supabase
    .from("extras")
    .select("id, title, description, translations, source_hash")
    .eq("property_id", propertyId)
    .eq("active", true);
  const extrasResult = await syncExtraTranslations(supabase, propertyId, extras ?? []);
  return { translated: result.translated + extrasResult.translated, failed: result.failed || extrasResult.failed };
}

/** Whether automatic background translation may spend characters right now. */
export async function withinQuota(): Promise<boolean> {
  const usage = await deeplUsage();
  // Unknown usage: don't block — saves translate anyway, and DeepL rejects over-quota calls.
  return !usage || usage.used < usage.limit * QUOTA_GUARD;
}

/**
 * Hourly safety net: published guides with anything untranslated (saved before
 * DeepL was set up, or while it was briefly unavailable) get translated, so
 * hosts never have to press a button for it.
 */
export async function backfillTranslations(): Promise<{ guides: number; translated: number; skipped?: string }> {
  if (!translationEnabled()) return { guides: 0, translated: 0, skipped: "translation disabled" };
  if (!(await withinQuota())) return { guides: 0, translated: 0, skipped: "quota guard" };
  const admin = createAdminClient();
  const { data: properties, error } = await admin
    .from("properties")
    .select("id, slug")
    .eq("status", "published")
    .eq("content_language", "nb");
  if (error) throw error;
  let translated = 0;
  for (const property of properties ?? []) {
    const result = await translateGuide(admin, property.id);
    if (result.translated > 0) {
      translated += result.translated;
      for (const tag of guideTags(property)) revalidateTag(tag, { expire: 0 });
    }
  }
  return { guides: properties?.length ?? 0, translated };
}
