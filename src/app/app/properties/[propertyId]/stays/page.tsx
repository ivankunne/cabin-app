import { CalendarDays } from "lucide-react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { FormAlert } from "@/components/form/form-alert";
import { AddStayDialog } from "@/components/stays/add-stay-dialog";
import { CalendarFeeds } from "@/components/stays/calendar-feeds";
import { HiddenStays } from "@/components/stays/hidden-stays";
import { StayList } from "@/components/stays/stay-list";
import { Skeleton } from "@/components/ui/skeleton";
import { getProperty } from "@/lib/data/properties";
import { getStaysOverview, osloToday } from "@/lib/data/stays";
import { stayPhase } from "@/lib/domain/stays";
import { siteUrl } from "@/lib/env";

export const metadata: Metadata = { title: "Bookinger" };

type Props = PageProps<"/app/properties/[propertyId]/stays">;

export default function StaysPage({ params }: Props) {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <Stays params={params} />
    </Suspense>
  );
}

async function Stays({ params }: Pick<Props, "params">) {
  const { propertyId } = await params;
  const property = await getProperty(propertyId);
  const { stays, feeds } = await getStaysOverview(property.id);
  await connection(); // "today" is request-time data
  const today = osloToday();
  const base = siteUrl();
  const feedLabels = new Map(feeds.map((f) => [f.id, f.label]));
  const all = stays.map((s) => ({ ...s, feedLabel: s.feed_id ? (feedLabels.get(s.feed_id) ?? null) : null }));
  const rows = all.filter((s) => !s.ignored_at);
  const hidden = all.filter((s) => s.ignored_at && s.check_out >= today);
  const current = rows.filter((s) => stayPhase(s.check_in, s.check_out, today) !== "past");
  const past = rows.filter((s) => stayPhase(s.check_in, s.check_out, today) === "past").reverse();
  const message = {
    propertyName: property.name,
    hostName: property.host_name,
    checkInTime: property.check_in_time,
    checkOutTime: property.check_out_time,
  };

  const calendars = (
    <section aria-labelledby="calendars-heading" className="grid gap-4">
      <div>
        <h2 id="calendars-heading" className="font-display-tight text-xl text-fg">
          {feeds.length === 0 ? "Hent bookingene automatisk" : "Tilkoblede kalendere"}
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-fg-muted">
          {feeds.length === 0
            ? "Koble til kalenderen fra Airbnb, Booking.com eller Vrbo én gang. Nye bookinger kommer inn av seg selv – med egen gjestelenke – og du får beskjed."
            : "Nye bookinger hentes automatisk hver time. Har du koblet til flere plattformer, hentes hver booking bare én gang. Ser du datoer som ikke er bookinger, velger du ··· → «Ikke en booking»."}
        </p>
      </div>
      <CalendarFeeds propertyId={property.id} feeds={feeds} />
    </section>
  );

  return (
    <div className="grid gap-12">
      <section className="grid gap-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display-tight text-2xl text-fg">Bookinger</h1>
            <p className="mt-1 max-w-2xl text-fg-muted">
              Hver booking får sin egen gjestelenke med navn, datoer og dørkoden – synlig fra dagen før ankomst.
            </p>
          </div>
          <AddStayDialog propertyId={property.id} today={today} />
        </div>
        {property.status !== "published" && (
          <FormAlert tone="warning">Guiden er ikke publisert ennå, så booking-lenkene virker først når du publiserer.</FormAlert>
        )}
      </section>

      {/* Not connected yet: syncing is the easiest way to get bookings in, so it comes first. */}
      {feeds.length === 0 && calendars}

      <section aria-labelledby="bookings-heading" className="grid gap-4">
        <h2 id="bookings-heading" className={feeds.length === 0 ? "font-display-tight text-xl text-fg" : "sr-only"}>
          Kommende bookinger
        </h2>
        {current.length > 0 ? (
          <StayList stays={current} today={today} siteUrl={base} message={message} />
        ) : (
          <div className="flex items-start gap-3 rounded-lg bg-surface-sunken px-5 py-6 text-fg-muted">
            <CalendarDays className="mt-0.5 size-5 shrink-0 text-fg-subtle" aria-hidden="true" />
            <p>
              {feeds.length === 0
                ? "Ingen bookinger ennå. Koble til kalenderen over, eller legg til en booking selv."
                : "Ingen kommende bookinger akkurat nå. Nye dukker opp her av seg selv."}
            </p>
          </div>
        )}
        {past.length > 0 && (
          <details className="group">
            <summary className="cursor-pointer text-sm text-fg-muted hover:text-fg">Nylig avsluttet ({past.length})</summary>
            <StayList stays={past} today={today} siteUrl={base} message={message} />
          </details>
        )}
        {hidden.length > 0 && <HiddenStays stays={hidden} />}
      </section>

      {feeds.length > 0 && calendars}
    </div>
  );
}
