import "server-only";
import { notFound } from "next/navigation";
import { cache } from "react";
import { requireMembership } from "@/lib/auth/dal";
import type { KnowledgeCategory } from "@/lib/domain/categories";
import { computeReadiness } from "@/lib/domain/readiness";
import type { Tables } from "@/lib/supabase/database.types";
import { createClient } from "@/lib/supabase/server";

export type Property = Tables<"properties">;
export type KnowledgeItem = Tables<"knowledge_items">;
export type PropertyPhoto = Tables<"property_photos">;

export type PropertySummary = Pick<
  Property,
  "id" | "slug" | "name" | "area" | "status" | "updated_at"
> & {
  coverPath: string | null;
  readiness: { done: number; total: number; essentialsDone: boolean };
  pendingSuggestions: number;
};

/** All properties in the host's organisation, with readiness summaries. */
export const listProperties = cache(async (): Promise<PropertySummary[]> => {
  const { organizationId } = await requireMembership();
  const supabase = await createClient();

  const [properties, items, photos] = await Promise.all([
    supabase
      .from("properties")
      .select("*")
      .eq("organization_id", organizationId)
      .neq("status", "archived")
      .order("created_at", { ascending: true }),
    supabase
      .from("knowledge_items")
      .select("property_id, category, status, visibility")
      .eq("organization_id", organizationId),
    supabase
      .from("property_photos")
      .select("property_id, storage_path, position")
      .eq("organization_id", organizationId)
      .order("position", { ascending: true }),
  ]);
  if (properties.error) throw properties.error;
  if (items.error) throw items.error;
  if (photos.error) throw photos.error;

  return properties.data.map((property) => {
    const own = items.data.filter((i) => i.property_id === property.id);
    const ownPhotos = photos.data.filter((p) => p.property_id === property.id);
    const readiness = computeReadiness({
      property,
      photoCount: ownPhotos.length,
      publishedByCategory: countPublished(own),
    });
    return {
      id: property.id,
      slug: property.slug,
      name: property.name,
      area: property.area,
      status: property.status,
      updated_at: property.updated_at,
      coverPath: ownPhotos[0]?.storage_path ?? null,
      readiness: {
        done: readiness.done,
        total: readiness.total,
        essentialsDone: readiness.essentialsDone,
      },
      pendingSuggestions: own.filter((i) => i.status === "suggested").length,
    };
  });
});

/** One property the host can access, or 404. RLS enforces tenancy. */
export const getProperty = cache(async (propertyId: string): Promise<Property> => {
  await requireMembership();
  if (!/^[0-9a-f-]{36}$/i.test(propertyId)) notFound();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("properties")
    .select("*")
    .eq("id", propertyId)
    .maybeSingle();
  if (error) throw error;
  if (!data) notFound();
  return data;
});

export const getKnowledgeItems = cache(async (propertyId: string): Promise<KnowledgeItem[]> => {
  await getProperty(propertyId);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("knowledge_items")
    .select("*")
    .eq("property_id", propertyId)
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data;
});

export const getPhotos = cache(async (propertyId: string): Promise<PropertyPhoto[]> => {
  await getProperty(propertyId);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("property_photos")
    .select("*")
    .eq("property_id", propertyId)
    .order("position", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw error;
  return data;
});

export async function getPropertyReadiness(propertyId: string) {
  const [property, items, photos] = await Promise.all([
    getProperty(propertyId),
    getKnowledgeItems(propertyId),
    getPhotos(propertyId),
  ]);
  return computeReadiness({
    property,
    photoCount: photos.length,
    publishedByCategory: countPublished(items),
  });
}

function countPublished(
  items: Pick<KnowledgeItem, "category" | "status" | "visibility">[],
): Partial<Record<KnowledgeCategory, number>> {
  const counts: Partial<Record<KnowledgeCategory, number>> = {};
  for (const item of items) {
    if (item.status !== "published" || item.visibility !== "guest") continue;
    counts[item.category] = (counts[item.category] ?? 0) + 1;
  }
  return counts;
}
