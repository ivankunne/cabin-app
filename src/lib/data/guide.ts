import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { isCompleteIn, parseGuide, type GuestGuide } from "@/lib/domain/guide";
import { GUEST_LOCALES, type GuestLocale } from "@/lib/i18n/guest-locale";
import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import { getProperty } from "./properties";

/**
 * Published guide for guests. Cached on the server and invalidated by tag
 * whenever the host changes anything that appears in it, so guests get a fast
 * page and still see edits immediately.
 */
export async function getPublishedGuide(slug: string, locale: GuestLocale = "nb"): Promise<GuestGuide | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(`guide:${slug}`, "guides");

  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("get_guest_guide", { p_slug: slug, p_locale: locale });
  if (error) throw error;
  const guide = parseGuide(data);
  if (guide) cacheTag(`guide-id:${guide.property.id}`);
  return guide;
}

/** Languages the published guide is completely available in (the original always is). */
export async function getAvailableLocales(slug: string): Promise<GuestLocale[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(`guide:${slug}`, "guides");
  const guides = await Promise.all(GUEST_LOCALES.map((locale) => getPublishedGuide(slug, locale)));
  return GUEST_LOCALES.filter((locale, i) => {
    const guide = guides[i];
    return guide !== null && isCompleteIn(guide, locale);
  });
}

/**
 * Guide for one booking (stay link). Never cached: what it includes depends
 * on today's date relative to the stay.
 */
export async function getStayGuide(token: string, locale: GuestLocale = "nb"): Promise<GuestGuide | null> {
  if (!/^[a-f0-9]{32}$/.test(token)) return null;
  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("get_stay_guide", { p_token: token, p_locale: locale });
  if (error) throw error;
  return parseGuide(data);
}

/** Uncached preview for the host, including unpublished drafts of the guide. */
export async function getGuidePreview(propertyId: string, locale: GuestLocale = "nb"): Promise<GuestGuide | null> {
  const property = await getProperty(propertyId);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_guest_guide", {
    p_slug: property.slug,
    p_preview: true,
    p_locale: locale,
  });
  if (error) throw error;
  return parseGuide(data);
}
