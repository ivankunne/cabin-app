import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GuideView } from "@/components/guest/guide-view";
import { GuideSkeleton } from "@/components/guest/guide-skeleton";
import { aiConfigured } from "@/lib/ai/models";
import { getPublishedGuide } from "@/lib/data/guide";
import { isGuestLocale } from "@/lib/i18n/guest-locale";

type Props = PageProps<"/stay/[slug]/[lang]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const guide = await getPublishedGuide(slug);
  return {
    title: guide ? { absolute: guide.property.name } : "Guide",
    description: guide?.property.tagline ?? undefined,
    // Guides contain access details — never index them.
    robots: { index: false, follow: false, nocache: true },
  };
}

export default function GuestGuidePage({ params }: Props) {
  return (
    <Suspense fallback={<GuideSkeleton />}>
      <Guide params={params} />
    </Suspense>
  );
}

async function Guide({ params }: Pick<Props, "params">) {
  const { slug, lang } = await params;
  if (!isGuestLocale(lang)) notFound();
  const guide = await getPublishedGuide(slug);
  if (!guide) notFound();
  return <GuideView guide={guide} locale={lang} assistantEnabled={aiConfigured()} />;
}
