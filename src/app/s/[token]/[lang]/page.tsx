import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { GuideSkeleton } from "@/components/guest/guide-skeleton";
import { GuideView } from "@/components/guest/guide-view";
import { getStayGuide } from "@/lib/data/guide";
import { osloToday } from "@/lib/data/stays";
import { isGuestLocale } from "@/lib/i18n/guest-locale";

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
  return <GuideView guide={guide} locale={lang} stayToken={token} today={osloToday()} />;
}
