import {
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ImageIcon,
  Plus,
  Sparkles,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import {
  type AttentionItem,
  AttentionList,
} from "@/components/today/attention-list";
import {
  type MessageDue,
  MessagesToday,
} from "@/components/today/messages-today";
import { WeekBookings } from "@/components/today/week-bookings";
import { CreatePropertyForm } from "@/components/properties/create-property-form";
import { ReadinessMeter } from "@/components/properties/readiness-meter";
import { StatusBadge } from "@/components/properties/status-badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { photos } from "@/assets/photos";
import { requireMembership } from "@/lib/auth/dal";
import { getOrgActivity } from "@/lib/data/activity";
import { listProperties } from "@/lib/data/properties";
import { siteUrl } from "@/lib/env";
import { translationEnabled } from "@/lib/translation/deepl";
import { photoUrl } from "@/lib/storage";

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const [{ user }, properties] = await Promise.all([
    requireMembership(),
    listProperties(),
  ]);

  if (properties.length === 0) {
    return <FirstRun email={user.email} />;
  }

  const activity = await getOrgActivity();
  const { today } = activity;
  const names = new Map(properties.map((p) => [p.id, p.name]));
  const placeName = (id: string) => names.get(id) ?? "Ukjent sted";
  const base = siteUrl();

  const attention: AttentionItem[] = [
    ...activity.guestIssues.map((f) => ({
      type:
        f.kind === "issue"
          ? ("guest_issue" as const)
          : ("missing_info" as const),
      id: f.id,
      place: placeName(f.property_id),
      placeId: f.property_id,
      message: f.message,
      context: f.context,
      photo: f.photo_path,
      at: f.created_at,
    })),
    ...activity.cleanerReports.map((r) => ({
      type:
        r.kind === "issue"
          ? ("cleaner_issue" as const)
          : ("cleaner_restock" as const),
      id: r.id,
      place: placeName(r.property_id),
      placeId: r.property_id,
      message: r.message,
      who: r.reporter_name,
      photo: r.photo_path,
      at: r.created_at,
    })),
    ...activity.extraRequests.map((r) => {
      const stay = r.stays as unknown as { guest_name: string | null } | null;
      return {
        type: "extra_request" as const,
        id: r.id,
        place: placeName(r.property_id),
        placeId: r.property_id,
        title: r.extra_title,
        guest: stay?.guest_name ?? r.guest_name ?? "En gjest",
        message: r.message ?? (r.contact ? `Kontakt: ${r.contact}` : null),
        at: r.created_at,
      };
    }),
  ].sort((a, b) => b.at.localeCompare(a.at));
  // Unanswered questions and suggestions are grouped per place.
  for (const p of properties) {
    const questions = activity.unanswered.filter((q) => q.property_id === p.id);
    // The newest few, one row each, so they can be answered right here.
    for (const [index, q] of questions.slice(0, 3).entries()) {
      attention.push({
        type: "unanswered",
        id: q.id,
        place: p.name,
        placeId: p.id,
        question: q.question,
        at: q.created_at,
        more: index === 2 ? questions.length - 3 : 0,
      });
    }
    if (p.pendingSuggestions > 0) {
      attention.push({
        type: "suggestions",
        id: p.id,
        place: p.name,
        placeId: p.id,
        count: p.pendingSuggestions,
      });
    }
  }

  const bookings = activity.stays.flatMap((s) => {
    const row = {
      guest: s.guest_name,
      place: placeName(s.property_id),
      placeId: s.property_id,
      link: `${base}/s/${s.token}`,
      eta: s.arrival_eta,
    };
    return [
      ...(s.check_in >= today
        ? [{ ...row, key: `${s.id}:in`, kind: "in" as const, date: s.check_in }]
        : []),
      ...(s.check_out >= today
        ? [
            {
              ...row,
              key: `${s.id}:out`,
              kind: "out" as const,
              date: s.check_out,
            },
          ]
        : []),
    ];
  });
  // Guest messages due today: before arrival (1–3 days ahead), on the arrival
  // day, and the evening before departure — unless already marked as sent.
  const shift = (n: number) => {
    const d = new Date(`${today}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  };
  const placeInfo = new Map(activity.places.map((p) => [p.id, p]));
  const due: MessageDue[] = [];
  for (const s of activity.stays) {
    const place = placeInfo.get(s.property_id);
    if (!place || place.status !== "published") continue;
    const sent = (
      s.messages_sent && typeof s.messages_sent === "object"
        ? s.messages_sent
        : {}
    ) as Record<string, string>;
    const input = {
      propertyName: place.name,
      hostName: place.host_name,
      guestName: s.guest_name,
      checkInTime: place.check_in_time?.slice(0, 5) ?? null,
      checkOutTime: place.check_out_time?.slice(0, 5) ?? null,
      link: `${base}/s/${s.token}`,
    };
    const add = (kind: MessageDue["kind"]) =>
      due.push({
        key: `${s.id}:${kind}`,
        stayId: s.id,
        kind,
        guest: s.guest_name,
        place: place.name,
        input,
      });
    if (
      s.check_in > today &&
      s.check_in <= shift(3) &&
      !sent.before &&
      !sent.arrival
    )
      add("before");
    if (s.check_in === today && !sent.arrival) add("arrival");
    if (s.check_out === shift(1) && !sent.departure) add("departure");
  }

  const weekEnd = new Date(`${today}T12:00:00Z`);
  weekEnd.setUTCDate(weekEnd.getUTCDate() + 7);
  const weekRows = bookings.filter(
    (b) => b.date <= weekEnd.toISOString().slice(0, 10),
  );
  const todayLabel = new Intl.DateTimeFormat("nb-NO", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${today}T12:00:00Z`));
  const firstUnpublished = properties.find((p) => p.status !== "published");

  return (
    <div className="grid gap-12">
      <PageHeader
        eyebrow={todayLabel}
        title="I dag"
        description={
          attention.length === 0
            ? "Alt er i orden. Her samles det som trenger deg – fra gjester, renholdere og kalenderen."
            : `${attention.length} ting trenger deg.`
        }
        actions={
          <Button variant="outline" asChild>
            <Link href="/app/properties/new">
              <Plus aria-hidden="true" /> Legg til sted
            </Link>
          </Button>
        }
      />

      <div className="grid gap-12 xl:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] xl:gap-10">
        <section
          aria-labelledby="attention-heading"
          className="grid content-start gap-3"
        >
          <h2
            id="attention-heading"
            className="font-display-tight text-xl text-fg"
          >
            Trenger deg
          </h2>
          {attention.length > 0 ? (
            <AttentionList
              items={attention}
              translationEnabled={translationEnabled()}
            />
          ) : (
            <div className="flex items-start gap-3 rounded-lg bg-success-soft px-5 py-5 text-success">
              <CheckCircle2
                className="mt-0.5 size-5 shrink-0"
                aria-hidden="true"
              />
              <p>Ingen åpne problemer eller ubesvarte spørsmål. Godt jobbet!</p>
            </div>
          )}
          {firstUnpublished && (
            <Link
              href={`/app/properties/${firstUnpublished.id}`}
              className="flex items-center gap-3 rounded-lg border border-dashed border-border-strong px-4 py-3 text-sm text-fg-muted hover:border-brand hover:text-fg"
            >
              <Sparkles
                className="size-4 shrink-0 text-brand"
                aria-hidden="true"
              />
              <span className="flex-1">
                <strong className="font-medium text-fg">
                  {firstUnpublished.name}
                </strong>{" "}
                er ikke publisert ennå – gjør den klar og del lenken.
              </span>
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          )}
        </section>

        <div className="grid content-start gap-12">
          {due.length > 0 && (
            <section
              aria-labelledby="messages-heading"
              className="grid content-start gap-3"
            >
              <h2
                id="messages-heading"
                className="font-display-tight text-xl text-fg"
              >
                Meldinger å sende
              </h2>
              <MessagesToday messages={due} />
            </section>
          )}
          <section
            aria-labelledby="week-heading"
            className="grid content-start gap-3"
          >
            <h2
              id="week-heading"
              className="font-display-tight text-xl text-fg"
            >
              Neste 7 dager
            </h2>
            {weekRows.length > 0 ? (
              <WeekBookings rows={weekRows} today={today} />
            ) : (
              <div className="rounded-lg bg-surface-sunken px-5 py-5 text-sm text-fg-muted">
                <p>Ingen inn- eller utsjekk denne uken.</p>
                <Link
                  href={`/app/properties/${properties[0].id}/stays`}
                  className="mt-2 inline-flex items-center gap-1 font-medium text-brand underline-offset-4 hover:underline"
                >
                  <CalendarDays className="size-4" aria-hidden="true" /> Koble
                  til Airbnb- eller Booking-kalenderen
                </Link>
              </div>
            )}
          </section>
        </div>
      </div>

      <section aria-labelledby="places-heading" className="grid gap-3">
        <h2 id="places-heading" className="font-display-tight text-xl text-fg">
          Dine steder
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {properties.map((property) => (
            <li key={property.id}>
              <Link
                href={`/app/properties/${property.id}`}
                className="group grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-4 rounded-lg border border-border bg-surface p-3 shadow-xs transition-base transition-[border-color,box-shadow] hover:border-border-strong hover:shadow-sm"
              >
                <div className="relative aspect-[4/3] overflow-hidden rounded-md bg-surface-sunken">
                  {property.coverPath ? (
                    <Image
                      src={photoUrl(property.coverPath)}
                      alt=""
                      fill
                      sizes="5.5rem"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-fg-subtle">
                      <ImageIcon className="size-5" aria-hidden="true" />
                    </div>
                  )}
                </div>
                <div className="min-w-0">
                  <StatusBadge status={property.status} />
                  <p className="mt-1 truncate font-medium text-fg group-hover:text-brand">
                    {property.name}
                  </p>
                  <ReadinessMeter
                    className="mt-2"
                    done={property.readiness.done}
                    total={property.readiness.total}
                  />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function FirstRun({ email }: { email: string | null }) {
  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:gap-16">
      <div className="max-w-xl">
        <p className="eyebrow">Kom i gang</p>
        <h1 className="font-display-tight mt-3 text-display text-brand">
          La oss lage guiden til stedet ditt.
        </h1>
        <span
          className="mt-6 block h-0.5 w-14 bg-brand-muted"
          aria-hidden="true"
        />
        <p className="mt-6 text-lg text-fg-muted">
          Start med et navn. Etterpå kan du lime inn velkomstbrevet eller
          husmanualen du allerede har, så deles det opp i forslag – du bestemmer
          hva som publiseres.
        </p>
        <div className="mt-10 rounded-xl border border-border bg-surface p-6 shadow-sm">
          <CreatePropertyForm autoFocus />
        </div>
        {email && (
          <p className="mt-6 text-sm text-fg-subtle">Innlogget som {email}</p>
        )}
      </div>
      <div className="grid content-start gap-6">
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl shadow-md">
          <Image
            src={photos.redHouseFjord}
            alt="Et rødt sjøhus i en bergvik"
            fill
            priority
            placeholder="blur"
            sizes="(min-width: 64rem) 32rem, 100vw"
            className="object-cover"
          />
        </div>
        <ol className="grid gap-5">
          {[
            ["Gi stedet et navn", "Det tar ti sekunder."],
            [
              "Del det du allerede har",
              "Lim inn velkomstbrevet, husmanualen eller notatene dine.",
            ],
            [
              "Se over og publiser",
              "Godkjenn forslagene, og del lenken eller QR-koden med gjestene.",
            ],
          ].map(([title, text], index) => (
            <li key={title} className="grid grid-cols-[2rem_1fr] gap-3">
              <span className="font-display text-2xl text-accent-decor">
                {index + 1}
              </span>
              <div>
                <p className="font-medium text-fg">{title}</p>
                <p className="mt-0.5 text-sm text-fg-muted">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="grid gap-10" aria-busy="true" aria-label="Laster steder">
      <Skeleton className="h-12 w-64" />
      <div className="grid gap-4">
        <Skeleton className="h-36" />
        <Skeleton className="h-36" />
      </div>
    </div>
  );
}
