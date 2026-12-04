import { ArrowRight, MessageCircleQuestion, Sparkles } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { CopyButton } from "@/components/common/copy-button";
import { type FeatureStep, FeatureChecklist } from "@/components/properties/feature-checklist";
import { PublishPanel } from "@/components/properties/publish-panel";
import { ReadinessChecklist } from "@/components/properties/readiness-checklist";
import { ReadinessMeter } from "@/components/properties/readiness-meter";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getRecentActivity } from "@/lib/data/insights";
import { getKnowledgeItems, getProperty, getPropertyReadiness } from "@/lib/data/properties";
import { getStaysOverview, osloToday } from "@/lib/data/stays";
import { stayDay } from "@/lib/domain/stays";
import { countExtras } from "@/lib/data/extras";
import { hasPushDevice, hasTranslations } from "@/lib/data/translations";
import { siteUrl } from "@/lib/env";
import { timeAgo } from "@/lib/format";

export default function PropertyOverviewPage({ params }: PageProps<"/app/properties/[propertyId]">) {
  return (
    <Suspense fallback={<OverviewSkeleton />}>
      <Overview params={params} />
    </Suspense>
  );
}

async function Overview({ params }: Pick<PageProps<"/app/properties/[propertyId]">, "params">) {
  const { propertyId } = await params;
  const [property, readiness, items, activity, bookings, translated, pushOn, extrasCount] = await Promise.all([
    getProperty(propertyId),
    getPropertyReadiness(propertyId),
    getKnowledgeItems(propertyId),
    getRecentActivity(propertyId),
    getStaysOverview(propertyId),
    hasTranslations(propertyId),
    hasPushDevice(),
    countExtras(propertyId),
  ]);
  const today = osloToday();
  // On a changeover day the arriving guests matter most.
  const nextStay =
    bookings.stays.find((s) => s.check_in === today) ??
    bookings.stays.find((s) => s.check_in < today && s.check_out > today) ??
    bookings.stays.find((s) => s.check_in > today);
  const base = `/app/properties/${propertyId}`;
  const featureSteps: FeatureStep[] = [
    {
      key: "type",
      label: "Velg type sted",
      description: "Da foreslår vi det gjester ofte spør om på steder som ditt.",
      href: `${base}/details`,
      done: Boolean(property.property_type),
    },
    {
      key: "calendar",
      label: "Koble til Airbnb- eller Booking-kalenderen",
      description: "Nye bookinger kommer inn av seg selv, hver med sin egen gjestelenke.",
      href: `${base}/stays`,
      done: bookings.feeds.length > 0,
    },
    {
      key: "stay-only",
      label: "Skjul dørkoden for andre enn gjestene",
      description: "Merk punkter som «Kun for gjester med booking-lenke» når du redigerer dem i guiden.",
      href: `${base}/guide`,
      done: items.some((i) => i.stay_only),
    },
    {
      key: "cleaner",
      label: "Lag lenke for renhold",
      description: "Renholderen ser neste skifte og kan melde fra med bilde.",
      href: `${base}/cleaning`,
      done: property.cleaner_enabled,
    },
    ...(property.content_language === "nb"
      ? [
          {
            key: "translate",
            label: "Guiden på fem språk",
            description: "Oversettes automatisk når guiden er publisert – engelsk, tysk, nederlandsk, fransk og spansk.",
            href: `${base}/guide`,
            done: translated,
          },
        ]
      : []),
    {
      key: "push",
      label: "Få varsler på telefonen",
      description: "Slå på push-varsler under Konto, så vet du det med en gang en gjest trenger deg.",
      href: "/app/account",
      done: pushOn,
    },
    {
      key: "extras",
      label: "Tilby tillegg som sen utsjekk eller ved",
      description: "Gjestene ber om det i guiden, du godtar med ett trykk – og tjener litt ekstra.",
      href: `${base}/extras`,
      done: extrasCount > 0,
    },
    {
      key: "share",
      label: "Send lenken til gjestene",
      description: "Ferdige meldinger for Airbnb, Booking.com og SMS, og QR-kode til veggen.",
      href: `${base}/share`,
      done: property.status === "published" && (bookings.stays.length > 0 || activity.questions.length > 0),
    },
  ];
  const suggestions = items.filter((i) => i.status === "suggested").length;
  const guestItems = items.filter((i) => i.status !== "suggested").length;
  const guideUrl = `${siteUrl()}/stay/${property.slug}`;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:gap-10">
      <h1 className="sr-only">Oversikt for {property.name}</h1>
      <div className="grid content-start gap-8">
        <PublishPanel
          propertyId={property.id}
          published={property.status === "published"}
          guideUrl={guideUrl}
          essentialsDone={readiness.essentialsDone}
        />

        {nextStay && <NextStayCard stay={nextStay} today={today} link={`${siteUrl()}/s/${nextStay.token}`} href={`${base}/stays`} />}

        {suggestions > 0 && (
          <Link
            href={`/app/properties/${property.id}/setup#review`}
            className="group flex items-center gap-4 rounded-lg border border-warning-border bg-warning-soft p-4 transition-fast transition-colors hover:border-warning"
          >
            <Sparkles className="size-5 shrink-0 text-warning" aria-hidden="true" />
            <span className="min-w-0 flex-1">
              <span className="block font-medium text-fg">
                {suggestions} forslag venter på deg
              </span>
              <span className="block text-sm text-fg-muted">
                Teksten du limte inn er delt opp i forslag. Ingenting vises for gjester før du godkjenner det.
              </span>
            </span>
            <ArrowRight className="size-4 shrink-0 text-warning transition-transform transition-fast group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        )}

        {guestItems === 0 && suggestions === 0 && (
          <section className="rounded-lg border border-dashed border-border-strong p-6">
            <h2 className="font-display-tight text-xl text-fg">Fyll guiden på et par minutter</h2>
            <p className="mt-2 max-w-prose text-fg-muted">
              Har du et velkomstbrev, en husmanual eller notater på telefonen? Lim det inn, så får du
              et utkast du kan se over.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button asChild>
                <Link href={`/app/properties/${property.id}/setup`}>
                  <Sparkles aria-hidden="true" /> Importer det du har
                </Link>
              </Button>
              <Button variant="outline" asChild>
                <Link href={`/app/properties/${property.id}/guide`}>Skriv selv</Link>
              </Button>
            </div>
          </section>
        )}

        <section aria-labelledby="activity-heading">
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="activity-heading" className="font-medium text-fg">
              Siste fra gjestene
            </h2>
            <Link href={`/app/properties/${property.id}/insights`} className="text-sm text-brand underline-offset-4 hover:underline">
              Se innsikt
            </Link>
          </div>
          {activity.questions.length === 0 && activity.feedback.length === 0 ? (
            <p className="mt-3 rounded-md bg-surface-sunken px-4 py-5 text-sm text-fg-muted">
              {property.status === "published"
                ? "Ingen spørsmål eller tilbakemeldinger ennå. Når gjestene bruker guiden, dukker det opp her."
                : "Når guiden er publisert og i bruk, ser du gjestenes spørsmål og tilbakemeldinger her."}
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-border-subtle rounded-lg border border-border bg-surface">
              {activity.questions.map((q) => (
                <li key={q.id} className="flex items-start gap-3 px-4 py-3">
                  <MessageCircleQuestion className="mt-0.5 size-4 shrink-0 text-fg-subtle" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-fg">{q.question}</p>
                    <p className="mt-0.5 text-xs text-fg-subtle">
                      {timeAgo(q.created_at)} ·{" "}
                      {q.outcome === "answered" ? (
                        "Besvart fra guiden"
                      ) : q.outcome === "unknown" ? (
                        <span className="font-medium text-accent">Guiden manglet svar</span>
                      ) : (
                        "Ikke besvart"
                      )}
                    </p>
                  </div>
                </li>
              ))}
              {activity.feedback.map((f) => (
                <li key={f.id} className="px-4 py-3">
                  <p className="text-sm text-fg">
                    {f.kind === "stay_rating" ? `Vurdering: ${f.rating} av 5` : f.context ? `Om «${f.context}»` : "Tilbakemelding"}
                  </p>
                  {f.message && <p className="mt-0.5 text-sm text-fg-muted">«{f.message}»</p>}
                  <p className="mt-0.5 text-xs text-fg-subtle">{timeAgo(f.created_at)}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <aside aria-labelledby="readiness-heading" className="grid content-start gap-6">
        <div className="rounded-lg border border-border bg-surface p-5 shadow-xs">
          <h2 id="readiness-heading" className="font-medium text-fg">
            Hva gjestene trenger
          </h2>
          <ReadinessMeter className="mt-3" done={readiness.done} total={readiness.total} />
          {readiness.done === readiness.total ? (
            <details className="group mt-3">
              <summary className="cursor-pointer text-sm text-fg-muted hover:text-fg">
                Alt det viktigste er på plass – vis listen
              </summary>
              <div className="mt-2">
                <ReadinessChecklist propertyId={property.id} readiness={readiness} />
              </div>
            </details>
          ) : (
            <div className="mt-2">
              <ReadinessChecklist propertyId={property.id} readiness={readiness} />
            </div>
          )}
        </div>
        <div className="rounded-lg border border-border bg-surface p-5 shadow-xs">
          <h2 className="font-medium text-fg">Få mer ut av Hostwell</h2>
          <p className="mt-1 text-sm text-fg-subtle">
            {featureSteps.filter((s) => s.done).length} av {featureSteps.length} tatt i bruk
          </p>
          <div className="mt-1">
            <FeatureChecklist steps={featureSteps} />
          </div>
        </div>
      </aside>
    </div>
  );
}

function OverviewSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]" aria-busy="true">
      <div className="grid content-start gap-6">
        <Skeleton className="h-40" />
        <Skeleton className="h-48" />
      </div>
      <Skeleton className="h-96" />
    </div>
  );
}

function NextStayCard({
  stay,
  today,
  link,
  href,
}: {
  stay: { guest_name: string | null; check_in: string; check_out: string };
  today: string;
  link: string;
  href: string;
}) {
  const label = stay.check_in === today ? "Ankommer i dag" : stay.check_in < today ? "Gjester nå" : "Neste gjest";
  return (
    <section aria-labelledby="next-stay-heading" className="rounded-lg border border-border bg-surface p-5 shadow-xs">
      <p id="next-stay-heading" className="eyebrow">
        {label}
      </p>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="font-display-tight truncate text-2xl text-fg">{stay.guest_name ?? "Gjest uten navn"}</p>
          <p className="text-sm text-fg-muted">
            {stayDay(stay.check_in)} – {stayDay(stay.check_out)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <CopyButton value={link} size="sm" label="Kopier gjestelenke" />
          <Button variant="ghost" size="sm" asChild>
            <Link href={href}>
              Meldinger og bookinger <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
