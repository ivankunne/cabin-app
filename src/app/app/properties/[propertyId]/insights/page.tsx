import { Eye, MessageCircleQuestion, QrCode, Star, ThumbsUp } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { GapList } from "@/components/insights/gap-list";
import { ReportList } from "@/components/insights/report-list";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getInsights } from "@/lib/data/insights";
import { getProperty } from "@/lib/data/properties";
import { CATEGORY_META, type KnowledgeCategory } from "@/lib/domain/categories";
import { timeAgo } from "@/lib/format";
import { translationEnabled } from "@/lib/translation/deepl";

export const metadata: Metadata = { title: "Innsikt" };

export default function InsightsPage({ params }: PageProps<"/app/properties/[propertyId]/insights">) {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <Insights params={params} />
    </Suspense>
  );
}

async function Insights({ params }: Pick<PageProps<"/app/properties/[propertyId]/insights">, "params">) {
  const { propertyId } = await params;
  const [property, data] = await Promise.all([getProperty(propertyId), getInsights(propertyId)]);
  const { totals } = data;
  const hasAnything = totals.guideVisits + totals.questions + totals.feedback > 0;

  return (
    <div className="grid gap-12">
      <div>
        <h1 className="font-display-tight text-2xl text-fg">Innsikt</h1>
        <p className="mt-1 max-w-2xl text-fg-muted">
          Basert på hvordan gjestene faktisk bruker guiden de siste {data.windowDays} dagene. Bruk det til å fylle hull
          og gjøre oppholdet enklere.
        </p>
      </div>

      {!hasAnything ? (
        <EmptyInsights propertyId={property.id} published={property.status === "published"} />
      ) : (
        <>
          <p className="flex flex-wrap gap-x-6 gap-y-2 border-y border-border py-4 text-fg">
            <Stat icon={<Eye className="size-4" />} value={totals.guideVisits} label="besøk i guiden" />
            <Stat icon={<MessageCircleQuestion className="size-4" />} value={totals.questions} label="spørsmål" />
            <Stat icon={<Star className="size-4" />} value={totals.feedback} label={totals.feedback === 1 ? "tilbakemelding" : "tilbakemeldinger"} />
            {totals.rated > 0 && (
              <Stat
                icon={<ThumbsUp className="size-4" />}
                value={Math.round((totals.helpful / totals.rated) * 100)}
                label={`% nyttige svar (${totals.rated} vurdert)`}
              />
            )}
          </p>

          {data.unanswered.length > 0 && (
            <Section
              title="Spørsmål guiden ikke kunne svare på"
              description="Det mest nyttige du kan gjøre: legg til svarene, så slipper neste gjest å lure."
            >
              <GapList
                propertyId={property.id}
                questions={data.unanswered}
                items={data.linkableItems}
                translationEnabled={translationEnabled() && property.content_language === "nb"}
              />
            </Section>
          )}

          {data.notHelpful.length > 0 && (
            <Section
              title="Svar gjestene ikke var fornøyd med"
              description="Gjestene trykket «Nei» på «Var dette til hjelp?». Gjør punktet tydeligere, eller del det opp."
            >
              <ul className="divide-y divide-border-subtle rounded-lg border border-border bg-surface">
                {data.notHelpful.map((q) => (
                  <li key={q.id} className="px-4 py-3">
                    <p className="text-fg">«{q.question}»</p>
                    <p className="mt-0.5 text-xs text-fg-subtle">
                      {q.sourceTitle ? `Svarte med «${q.sourceTitle}»` : "Svarte uten kilde"} · {timeAgo(q.created_at)}
                    </p>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          {data.openReports.length > 0 && (
            <Section title="Gjestene meldte fra" description="Problemer og «Mangler noe her?» fra guiden. Marker som løst når det er ordnet.">
              <ReportList reports={data.openReports} />
            </Section>
          )}

          <div className="grid gap-12 lg:grid-cols-2">
            {data.topQuestions.length > 0 && (
              <Section title="Det gjestene spør om">
                <RankedList
                  rows={data.topQuestions.map((q) => ({
                    key: q.text,
                    label: q.text,
                    count: q.count,
                    note: q.unanswered > 0 ? `${q.unanswered} uten svar` : undefined,
                  }))}
                />
              </Section>
            )}
            {(data.mostUsedKnowledge.length > 0 || data.topSections.length > 0) && (
              <Section title="Det gjestene bruker mest">
                {data.mostUsedKnowledge.length > 0 ? (
                  <RankedList
                    unit="svar"
                    rows={data.mostUsedKnowledge.map((k) => ({
                      key: k.id,
                      label: k.item.title,
                      count: k.count,
                      note: CATEGORY_META[k.item.category as KnowledgeCategory]?.label,
                    }))}
                  />
                ) : (
                  <RankedList unit="åpninger" rows={data.topSections.map((s) => ({ key: s.target, label: s.target, count: s.count }))} />
                )}
              </Section>
            )}
          </div>

          {(totals.ratings > 0 || data.comments.length > 0) && (
            <Section title="Tilbakemeldinger på oppholdet">
              {totals.ratings > 0 && (
                <p className="text-fg">
                  {data.averageRating !== null ? (
                    <>
                      Snitt <strong className="font-display-tight text-2xl">{data.averageRating.toFixed(1)}</strong> av 5 fra{" "}
                      {totals.ratings} vurderinger.
                    </>
                  ) : (
                    <span className="text-fg-muted">
                      {totals.ratings} {totals.ratings === 1 ? "vurdering" : "vurderinger"} så langt. Snittet vises når det
                      er minst tre.
                    </span>
                  )}
                </p>
              )}
              {data.comments.length > 0 && (
                <ul className="mt-4 grid gap-3">
                  {data.comments.map((c) => (
                    <li key={c.id} className="rounded-lg border border-border bg-surface px-4 py-3">
                      <p className="text-fg">«{c.message}»</p>
                      <p className="mt-1 text-xs text-fg-subtle">
                        {c.rating ? `${c.rating} av 5 · ` : ""}
                        {timeAgo(c.created_at)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </Section>
          )}
        </>
      )}
    </div>
  );
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: number; label: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="text-brand" aria-hidden="true">
        {icon}
      </span>
      <strong className="font-display-tight text-2xl tabular-nums">{value}</strong>
      <span className="text-fg-muted">{label}</span>
    </span>
  );
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="grid content-start gap-4">
      <div>
        <h2 className="font-medium text-fg">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-fg-subtle">{description}</p>}
      </div>
      {children}
    </section>
  );
}

function RankedList({
  rows,
  unit = "ganger",
}: {
  rows: { key: string; label: string; count: number; note?: string }[];
  unit?: string;
}) {
  const max = Math.max(...rows.map((r) => r.count), 1);
  return (
    <ol className="grid gap-3">
      {rows.map((row) => (
        <li key={row.key} className="grid gap-1.5">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate text-fg">{row.label}</span>
            <span className="shrink-0 tabular-nums text-fg-subtle">
              {row.count} {unit}
              {row.note && <span className="text-accent"> · {row.note}</span>}
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-surface-strong" aria-hidden="true">
            <div className="h-full origin-left rounded-full bg-brand" style={{ transform: `scaleX(${row.count / max})` }} />
          </div>
        </li>
      ))}
    </ol>
  );
}

function EmptyInsights({ propertyId, published }: { propertyId: string; published: boolean }) {
  return (
    <div className="grid gap-8 rounded-xl border border-dashed border-border-strong p-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div>
        <h2 className="font-display-tight text-xl text-fg">Ingen data ennå – og det er helt som forventet</h2>
        <p className="mt-2 text-fg-muted">
          Innsikt bygger seg opp når gjestene bruker guiden. Her vil du etter hvert se hva de spør om, hva guiden manglet
          svar på, og hva de synes om oppholdet. Vi viser bare tall som faktisk finnes.
        </p>
      </div>
      <ol className="grid content-start gap-4 text-sm">
        <li className="flex gap-3">
          <span className="font-display-tight text-lg text-accent">1</span>
          <span>
            <span className="font-medium text-fg">{published ? "Guiden er publisert" : "Publiser guiden"}</span>
            <span className="block text-fg-muted">
              {published ? "Gjestene kan åpne den nå." : "Den er ikke tilgjengelig for gjester før du publiserer."}
            </span>
          </span>
        </li>
        <li className="flex gap-3">
          <span className="font-display-tight text-lg text-accent">2</span>
          <span>
            <span className="font-medium text-fg">Del lenken og QR-koden</span>
            <span className="block text-fg-muted">I velkomstmeldingen og på et kort i hytta.</span>
          </span>
        </li>
        <li>
          <Button variant="outline" size="sm" asChild className="ml-7">
            <Link href={`/app/properties/${propertyId}/${published ? "share" : ""}`}>
              <QrCode aria-hidden="true" /> {published ? "Del guiden" : "Gå til publisering"}
            </Link>
          </Button>
        </li>
      </ol>
    </div>
  );
}
