import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { GuideSkeleton } from "@/components/guest/guide-skeleton";
import { GuideView } from "@/components/guest/guide-view";
import { getAvailableLocales, getStayGuide } from "@/lib/data/guide";
import { fallbackLocale, isCompleteIn } from "@/lib/domain/guide";
import { osloToday } from "@/lib/data/stays";
import { isGuestLocale, type GuestLocale } from "@/lib/i18n/guest-locale";

/**
 * A booking's own stay link: the published guide plus the guest's dates and,
 * around the stay, entries the host marked "only for booked guests".
 */
export const metadata: Metadata = {
  title: "Ditt opphold",
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
};

export default function StayLinkPage({ params }: PageProps<"/s/[token]/[lang]">) {
  return (
    <Suspense fallback={<GuideSkeleton />}>
      <StayGuide params={params} />
    </Suspense>
  );
}

async function StayGuide({ params }: Pick<PageProps<"/s/[token]/[lang]">, "params">) {
  const { token, lang } = await params;
  if (!isGuestLocale(lang)) notFound();
  await connection();
  const guide = await getStayGuide(token, lang);
  if (!guide) notFound();
  const content = guide.property.contentLanguage as GuestLocale;
  const available = await getAvailableLocales(guide.property.slug);
  if (!isCompleteIn(guide, lang)) {
    // Stay-only entries may lack a translation even when the public guide has one.
    const next = lang === "en" || !available.includes("en") ? content : fallbackLocale(lang, available, content);
    redirect(`/s/${token}/${next}`);
  }
  return <GuideView guide={guide} locale={lang} locales={available} stayToken={token} today={osloToday()} />;
}
