import { ArrowRight, CalendarDays, MapPin } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { LogoMark } from "@/components/brand/logo";
import { CleanerReportForm } from "@/components/cleaner/report-form";
import { RichText } from "@/components/guest/rich-text";
import { Skeleton } from "@/components/ui/skeleton";
import { brand } from "@/lib/brand";
import { getCleanerView } from "@/lib/data/cleaner";
import { osloToday } from "@/lib/data/stays";
import { stayDay } from "@/lib/domain/stays";

export const metadata: Metadata = {
  title: "Renhold",
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
};

/** The cleaner's link: next changeovers, the host's cleaning notes, and a way to report back. */
export default function CleanerPage({ params }: PageProps<"/c/[token]">) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto grid max-w-(--container-guide) gap-4 px-5 py-10">
          <Skeleton className="h-10 w-2/3" />
          <Skeleton className="h-40" />
        </div>
      }
    >
      <Cleaner params={params} />
    </Suspense>
  );
}

async function Cleaner({ params }: Pick<PageProps<"/c/[token]">, "params">) {
  const { token } = await params;
  const view = await getCleanerView(token);
  if (!view) notFound();
  await connection(); // "today" is request-time data
  const today = osloToday();
  const [next, ...later] = view.changeovers;

  return (
    <main lang="nb" className="mx-auto grid max-w-(--container-guide) gap-10 px-5 pt-8 pb-20">
      <header>
        <p className="eyebrow">Renhold</p>
        <h1 className="font-display-tight mt-2 text-display text-fg">{view.property.name}</h1>
        {view.property.address && (
          <a
            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(view.property.address)}`}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex items-center gap-1.5 text-brand underline-offset-4 hover:underline"
          >
            <MapPin className="size-4" aria-hidden="true" /> {view.property.address}
          </a>
        )}
      </header>

      <section aria-labelledby="next-title" className="grid gap-3">
        <h2 id="next-title" className="eyebrow">
          Neste skifte
        </h2>
        {next ? (
          <div className="rounded-xl border border-border bg-surface p-5">
            <div className="flex flex-wrap items-center gap-3">
              <Day label="Gjestene reiser" iso={next.checkOut} today={today} />
              <ArrowRight className="size-5 text-fg-subtle" aria-hidden="true" />
              {next.nextCheckIn ? (
                <div>
                  <Day label="Neste gjester kommer" iso={next.nextCheckIn} today={today} />
                  {next.nextArrivalTime && (
                    <p className="text-sm text-fg-muted">
                      ca. kl. {next.nextArrivalTime}
                      {next.nextGuests ? ` · ${next.nextGuests} ${next.nextGuests === 1 ? "gjest" : "gjester"}` : ""}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-fg-muted">Ingen ny booking ennå</p>
              )}
            </div>
            {next.nextCheckIn === next.checkOut && (
              <p className="mt-4 rounded-md bg-warning-soft px-3 py-2 text-sm font-medium text-warning">
                Inn og ut samme dag – stedet må være klart til innsjekk.
              </p>
            )}
          </div>
        ) : (
          <p className="rounded-lg bg-surface-sunken px-5 py-4 text-fg-muted">Ingen kommende skifter registrert.</p>
        )}
        {later.length > 0 && (
          <ul className="divide-y divide-border-subtle rounded-lg border border-border bg-surface text-sm">
            {later.map((c) => (
              <li key={c.checkOut + (c.nextCheckIn ?? "")} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <span className="inline-flex items-center gap-2 text-fg">
                  <CalendarDays className="size-4 text-fg-subtle" aria-hidden="true" /> Ut {stayDay(c.checkOut)}
                </span>
                <span className="text-fg-muted">{c.nextCheckIn ? `Inn ${stayDay(c.nextCheckIn)}` : "Ingen ny booking ennå"}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="report-title" className="grid gap-3">
        <h2 id="report-title" className="eyebrow">
          Meld fra til verten
        </h2>
        <CleanerReportForm token={token} />
      </section>

      {view.notes.length > 0 && (
        <section aria-labelledby="notes-title" className="grid gap-3">
          <h2 id="notes-title" className="eyebrow">
            Notater fra verten
          </h2>
          <div className="rounded-xl border border-border bg-surface px-5">
            {view.notes.map((note) => (
              <details key={note.id} className="group border-b border-border-subtle last:border-b-0" open={view.notes.length <= 3}>
                <summary className="flex min-h-14 cursor-pointer list-none items-center py-3 text-lg font-medium text-fg [&::-webkit-details-marker]:hidden">
                  {note.title}
                </summary>
                <div className="pb-4">
                  <RichText text={note.body} />
                </div>
              </details>
            ))}
          </div>
        </section>
      )}

      <footer className="inline-flex items-center gap-1.5 text-sm text-fg-subtle">
        <LogoMark className="size-4 text-fg-subtle" /> {brand.name}
      </footer>
    </main>
  );
}

function Day({ label, iso, today }: { label: string; iso: string; today: string }) {
  return (
    <div>
      <p className="text-sm text-fg-muted">{label}</p>
      <p className="font-display-tight text-2xl text-fg">{iso === today ? "I dag" : stayDay(iso)}</p>
    </div>
  );
}
