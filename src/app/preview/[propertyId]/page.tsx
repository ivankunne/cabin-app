import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { GuideSkeleton } from "@/components/guest/guide-skeleton";
import { GuideView } from "@/components/guest/guide-view";
import { getGuidePreview } from "@/lib/data/guide";
import { isCompleteIn } from "@/lib/domain/guide";
import { isGuestLocale } from "@/lib/i18n/guest-locale";
import { TRANSLATION_LOCALE_LABELS, type TranslationLocale } from "@/lib/translation/locales";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Forhåndsvisning", robots: { index: false, follow: false } };

type Props = PageProps<"/preview/[propertyId]">;

/** Host preview: the real guest view, including unpublished guides. */
export default function PreviewPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={<GuideSkeleton />}>
      <Preview params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Preview({ params, searchParams }: Props) {
  const [{ propertyId }, query] = await Promise.all([params, searchParams]);
  const lang = typeof query.lang === "string" && isGuestLocale(query.lang) ? query.lang : "nb";
  const guide = await getGuidePreview(propertyId, lang);
  if (!guide) notFound();
  return (
    <>
      <div className="sticky top-0 z-(--z-header) flex items-center justify-between gap-3 bg-fg px-4 py-2 text-sm text-fg-inverse">
        <Link href={`/app/properties/${propertyId}`} className="inline-flex items-center gap-1.5 rounded-sm hover:underline">
          <ArrowLeft className="size-4" aria-hidden="true" /> Tilbake til redigering
        </Link>
        <span className="hidden sm:inline">Slik ser gjestene guiden</span>
      </div>
      {!isCompleteIn(guide, lang) && (
        <p className="bg-warning-soft px-4 py-2 text-center text-sm text-warning">
          Guiden er ikke ferdig oversatt til {(TRANSLATION_LOCALE_LABELS[lang as TranslationLocale] ?? lang).toLowerCase()}. Gjestene ser den på engelsk eller norsk til
          oversettelsen er klar – den lages automatisk når guiden er publisert.
        </p>
      )}
      <GuideView guide={guide} locale={lang} preview={guide.property.status !== "published"} />
    </>
  );
}
