import type { Metadata } from "next";
import { Suspense } from "react";
import { type BoardItem, KnowledgeBoard } from "@/components/knowledge/knowledge-board";
import { Skeleton } from "@/components/ui/skeleton";
import { requireMembership } from "@/lib/auth/dal";
import { getKnowledgeItems, getProperty, listProperties } from "@/lib/data/properties";
import { isPropertyType, missingStarterTopics } from "@/lib/domain/property-types";
import { createClient } from "@/lib/supabase/server";
import { translationEnabled } from "@/lib/translation/deepl";
import { getItemTranslations, missingAnyTranslation } from "@/lib/translation/service";

export const metadata: Metadata = { title: "Guide" };

export default function GuidePage({ params }: PageProps<"/app/properties/[propertyId]/guide">) {
  return (
    <>
      <div className="max-w-2xl">
        <h1 className="font-display-tight text-2xl text-fg">Guiden</h1>
        <p className="mt-1 text-fg-muted">
          Alt du skriver her brukes både i guiden og av assistenten som svarer gjestene. Oppdater det ett sted, så er det
          oppdatert overalt.
        </p>
      </div>
      <Suspense fallback={<BoardSkeleton />}>
        <Board params={params} />
      </Suspense>
    </>
  );
}

async function Board({ params }: Pick<PageProps<"/app/properties/[propertyId]/guide">, "params">) {
  const { propertyId } = await params;
  const [{ organizationId }, property, items, properties] = await Promise.all([
    requireMembership(),
    getProperty(propertyId),
    getKnowledgeItems(propertyId),
    listProperties(),
  ]);
  const propertyType = isPropertyType(property.property_type) ? property.property_type : null;
  const starterTopics = missingStarterTopics(
    propertyType,
    items.filter((i) => i.status !== "suggested").map((i) => i.title),
  );
  const translations = await getItemTranslations(await createClient(), items);
  const canTranslate = translationEnabled() && property.content_language === "nb";
  const boardItems: BoardItem[] = items
    .filter((i) => i.status !== "suggested")
    .map((i) => ({
      id: i.id,
      category: i.category,
      title: i.title,
      body: i.body,
      visibility: i.visibility,
      status: i.status,
      is_featured: i.is_featured,
      stay_only: i.stay_only,
      details: (i.details ?? {}) as BoardItem["details"],
      source: i.source,
      source_excerpt: i.source_excerpt,
      position: i.position,
      translations: translations[i.id] ?? {},
      question_aliases: i.question_aliases,
      image: i.image_path
        ? { path: i.image_path, alt: i.image_alt, width: i.image_width, height: i.image_height }
        : null,
    }));
  const untranslated = canTranslate
    ? boardItems.filter(
        (i) =>
          i.status === "published" &&
          i.visibility === "guest" &&
          i.category !== "operations" &&
          missingAnyTranslation(i.translations),
      ).length
    : 0;
  return (
    <KnowledgeBoard
      propertyId={propertyId}
      items={boardItems}
      suggestionCount={items.length - boardItems.length}
      translationEnabled={canTranslate}
      untranslatedCount={untranslated}
      organizationId={organizationId}
      starterTopics={starterTopics}
      hasPropertyType={propertyType !== null}
      published={property.status === "published"}
      otherProperties={properties.filter((p) => p.id !== propertyId).map((p) => ({ id: p.id, name: p.name }))}
    />
  );
}

function BoardSkeleton() {
  return (
    <div className="grid gap-6" aria-busy="true">
      <Skeleton className="h-10" />
      <Skeleton className="h-40" />
      <Skeleton className="h-40" />
    </div>
  );
}
