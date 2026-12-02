import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { parseGuide, type GuestGuide } from "@/lib/domain/guide";
import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import { getProperty } from "./properties";

/**
 * Published guide for guests. Cached on the server and invalidated by tag
 * whenever the host changes anything that appears in it, so guests get a fast
 * page and still see edits immediately.
 */
export async function getPublishedGuide(slug: string): Promise<GuestGuide | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(`guide:${slug}`);

  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("get_guest_guide", { p_slug: slug });
  if (error) throw error;
  const guide = parseGuide(data);
  if (guide) cacheTag(`guide-id:${guide.property.id}`);
  return guide;
}

/** Uncached preview for the host, including unpublished drafts of the guide. */
export async function getGuidePreview(propertyId: string): Promise<GuestGuide | null> {
  const property = await getProperty(propertyId);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_guest_guide", {
    p_slug: property.slug,
    p_preview: true,
  });
  if (error) throw error;
  return parseGuide(data);
}
