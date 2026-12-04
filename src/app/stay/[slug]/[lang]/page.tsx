import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { GuideView } from "@/components/guest/guide-view";
import { GuideSkeleton } from "@/components/guest/guide-skeleton";
import { brand } from "@/lib/brand";
import { getAvailableLocales, getPublishedGuide } from "@/lib/data/guide";
import { fallbackLocale, isCompleteIn } from "@/lib/domain/guide";
import { photoUrl } from "@/lib/storage";
import { isGuestLocale, type GuestLocale } from "@/lib/i18n/guest-locale";

type Props = PageProps<"/stay/[slug]/[lang]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const guide = await getPublishedGuide(slug);
  const cover = guide?.photos[0];
  return {
    title: guide ? { absolute: guide.property.name } : "Guide",
    description: guide?.property.tagline ?? undefined,
    // Guides contain access details — never index them.
    robots: { index: false, follow: false, nocache: true },
    // When a host shares the link, the preview shows their own place.
    openGraph: guide
      ? {
          title: guide.property.name,
          description: guide.property.tagline ?? `Velkommen til ${guide.property.name}`,
          siteName: brand.name,
          ...(cover && { images: [{ url: photoUrl(cover.path), alt: cover.alt ?? guide.property.name }] }),
        }
      : undefined,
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
  const guide = await getPublishedGuide(slug, lang);
  if (!guide) notFound();
  const content = guide.property.contentLanguage as GuestLocale;
  const available = await getAvailableLocales(slug);
  // Never show a half-translated guide: switch the whole page to a language it's complete in.
  if (!isCompleteIn(guide, lang)) redirect(`/stay/${slug}/${fallbackLocale(lang, available, content)}`);
  return <GuideView guide={guide} locale={lang} locales={available} />;
}
