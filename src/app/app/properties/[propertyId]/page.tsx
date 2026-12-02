import { ArrowRight, MessageCircleQuestion, Sparkles } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { PublishPanel } from "@/components/properties/publish-panel";
import { ReadinessChecklist } from "@/components/properties/readiness-checklist";
import { ReadinessMeter } from "@/components/properties/readiness-meter";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getRecentActivity } from "@/lib/data/insights";
import { getKnowledgeItems, getProperty, getPropertyReadiness } from "@/lib/data/properties";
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
  const [property, readiness, items, activity] = await Promise.all([
    getProperty(propertyId),
    getPropertyReadiness(propertyId),
    getKnowledgeItems(propertyId),
    getRecentActivity(propertyId),
  ]);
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
                Assistenten har laget forslag fra materialet ditt. Ingenting vises for gjester før du godkjenner det.
              </span>
            </span>
            <ArrowRight className="size-4 shrink-0 text-warning transition-transform transition-fast group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>
        )}

        {guestItems === 0 && suggestions === 0 && (
          <section className="rounded-lg border border-dashed border-border-strong p-6">
            <h2 className="font-display-tight text-xl text-fg">Fyll guiden på et par minutter</h2>
            <p className="mt-2 max-w-prose text-fg-muted">
              Har du et velkomstbrev, en husmanual eller notater på telefonen? Lim det inn, så lager
              assistenten et utkast du kan se over.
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

      <aside aria-labelledby="readiness-heading" className="content-start">
        <div className="rounded-lg border border-border bg-surface p-5 shadow-xs">
          <h2 id="readiness-heading" className="font-medium text-fg">
            Hva gjestene trenger
          </h2>
          <ReadinessMeter className="mt-3" done={readiness.done} total={readiness.total} />
          <div className="mt-2">
            <ReadinessChecklist propertyId={property.id} readiness={readiness} />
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
