import { CalendarDays } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { FormAlert } from "@/components/form/form-alert";
import { AddStayDialog } from "@/components/stays/add-stay-dialog";
import { CalendarFeeds } from "@/components/stays/calendar-feeds";
import { CleanerLink } from "@/components/stays/cleaner-link";
import { OperationReports } from "@/components/stays/operation-reports";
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
  const { stays, feeds, reports } = await getStaysOverview(property.id);
  const today = osloToday();
  const base = siteUrl();
  const feedLabels = new Map(feeds.map((f) => [f.id, f.label]));
  const rows = stays.map((s) => ({ ...s, feedLabel: s.feed_id ? (feedLabels.get(s.feed_id) ?? null) : null }));
  const current = rows.filter((s) => stayPhase(s.check_in, s.check_out, today) !== "past");
  const past = rows.filter((s) => stayPhase(s.check_in, s.check_out, today) === "past").reverse();
  const message = {
    propertyName: property.name,
    hostName: property.host_name,
    checkInTime: property.check_in_time,
    checkOutTime: property.check_out_time,
  };

  return (
    <div className="grid gap-12">
      <section className="grid gap-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display-tight text-2xl text-fg">Bookinger</h1>
            <p className="mt-1 max-w-2xl text-fg-muted">
              Hver booking får sin egen lenke: «Velkommen, familien Hansen», datoene deres – og det du har merket «kun for
              gjester med booking», som dørkoden, fra dagen før ankomst til dagen etter avreise.
            </p>
          </div>
          <AddStayDialog propertyId={property.id} today={today} />
        </div>
        {property.status !== "published" && (
          <FormAlert tone="warning">Guiden er ikke publisert ennå, så booking-lenkene virker først når du publiserer.</FormAlert>
        )}
        {current.length > 0 ? (
          <StayList stays={current} today={today} siteUrl={base} message={message} />
        ) : (
          <div className="flex items-start gap-3 rounded-lg bg-surface-sunken px-5 py-6 text-fg-muted">
            <CalendarDays className="mt-0.5 size-5 shrink-0 text-fg-subtle" aria-hidden="true" />
            <p>
              Ingen kommende bookinger. Legg til en selv, eller koble til kalenderen fra Airbnb eller Booking.com under – da
              kommer de inn av seg selv.
            </p>
          </div>
        )}
        {past.length > 0 && (
          <details className="group">
            <summary className="cursor-pointer text-sm text-fg-muted hover:text-fg">Nylig avsluttet ({past.length})</summary>
            <StayList stays={past} today={today} siteUrl={base} message={message} />
          </details>
        )}
      </section>

      <section className="grid gap-4">
        <div>
          <h2 className="font-display-tight text-xl text-fg">Kalendere</h2>
          <p className="mt-1 max-w-2xl text-sm text-fg-muted">
            Lim inn eksportlenken fra Airbnb, Booking.com eller Vrbo, så hentes nye bookinger automatisk – og du får beskjed.
            Plattformene deler ikke gjestens navn, så det legger du til selv om du vil.
          </p>
        </div>
        <CalendarFeeds propertyId={property.id} feeds={feeds} />
      </section>

      <section className="grid gap-4">
        <div>
          <h2 className="font-display-tight text-xl text-fg">Renhold</h2>
          <p className="mt-1 max-w-2xl text-sm text-fg-muted">
            Renholderen ser neste skifte og notatene dine under «Drift», og kan melde fra rett til deg.
          </p>
        </div>
        <CleanerLink
          propertyId={property.id}
          url={property.cleaner_enabled && property.cleaner_token ? `${base}/c/${property.cleaner_token}` : null}
        />
        {reports.length > 0 && (
          <div className="grid gap-2">
            <h3 className="text-sm font-medium text-fg-muted">Siste meldinger fra renhold</h3>
            <OperationReports reports={reports} />
          </div>
        )}
      </section>
    </div>
  );
}
