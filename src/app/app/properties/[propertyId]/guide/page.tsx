import type { Metadata } from "next";
import { Suspense } from "react";
import { type BoardItem, KnowledgeBoard } from "@/components/knowledge/knowledge-board";
import { Skeleton } from "@/components/ui/skeleton";
import { getKnowledgeItems, getProperty } from "@/lib/data/properties";
import { createClient } from "@/lib/supabase/server";
import { translationEnabled } from "@/lib/translation/deepl";
import { getItemTranslations } from "@/lib/translation/service";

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
  const [property, items] = await Promise.all([getProperty(propertyId), getKnowledgeItems(propertyId)]);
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
      details: (i.details ?? {}) as BoardItem["details"],
      source: i.source,
      source_excerpt: i.source_excerpt,
      position: i.position,
      translation: translations[i.id] ?? null,
    }));
  const untranslated = canTranslate
    ? boardItems.filter(
        (i) =>
          i.status === "published" &&
          i.visibility === "guest" &&
          i.category !== "operations" &&
          (!i.translation || i.translation.stale),
      ).length
    : 0;
  return (
    <KnowledgeBoard
      propertyId={propertyId}
      items={boardItems}
      suggestionCount={items.length - boardItems.length}
      translationEnabled={canTranslate}
      untranslatedCount={untranslated}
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
