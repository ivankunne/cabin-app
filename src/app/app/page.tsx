import { ArrowUpRight, ImageIcon, Plus, Sparkles } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { CreatePropertyForm } from "@/components/properties/create-property-form";
import { ReadinessMeter } from "@/components/properties/readiness-meter";
import { StatusBadge } from "@/components/properties/status-badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { photos } from "@/assets/photos";
import { requireMembership } from "@/lib/auth/dal";
import { listProperties } from "@/lib/data/properties";
import { photoUrl } from "@/lib/storage";

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const [{ user }, properties] = await Promise.all([requireMembership(), listProperties()]);

  if (properties.length === 0) {
    return <FirstRun email={user.email} />;
  }

  return (
    <div className="grid gap-10">
      <PageHeader
        title="Dine steder"
        description="Hold guidene oppdatert – endringer vises for gjestene med en gang."
        actions={
          <Button asChild>
            <Link href="/app/properties/new">
              <Plus aria-hidden="true" /> Legg til sted
            </Link>
          </Button>
        }
      />
      <ul className="grid gap-4">
        {properties.map((property) => (
          <li key={property.id}>
            <Link
              href={`/app/properties/${property.id}`}
              className="group grid gap-5 rounded-lg border border-border bg-surface p-4 shadow-xs transition-base transition-[border-color,box-shadow] hover:border-border-strong hover:shadow-sm sm:grid-cols-[10rem_minmax(0,1fr)_auto] sm:items-center"
            >
              <div className="relative aspect-[4/3] overflow-hidden rounded-md bg-surface-sunken">
                {property.coverPath ? (
                  <Image
                    src={photoUrl(property.coverPath)}
                    alt=""
                    fill
                    sizes="(min-width: 40rem) 10rem, 100vw"
                    className="object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center text-fg-subtle">
                    <ImageIcon className="size-6" aria-hidden="true" />
                  </div>
                )}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={property.status} />
                  {property.pendingSuggestions > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-warning-soft px-2 py-0.5 text-xs font-medium text-warning">
                      <Sparkles className="size-3" aria-hidden="true" />
                      {property.pendingSuggestions} forslag å se over
                    </span>
                  )}
                </div>
                <h2 className="font-display-tight mt-2 truncate text-2xl text-fg">{property.name}</h2>
                {property.area && <p className="text-sm text-fg-muted">{property.area}</p>}
                <ReadinessMeter
                  className="mt-4 max-w-xs"
                  done={property.readiness.done}
                  total={property.readiness.total}
                />
              </div>
              <span className="hidden items-center gap-1 text-sm font-medium text-brand sm:inline-flex">
                Åpne
                <ArrowUpRight
                  className="size-4 transition-transform transition-fast group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FirstRun({ email }: { email: string | null }) {
  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:gap-16">
      <div className="max-w-xl">
        <p className="eyebrow">Kom i gang</p>
        <h1 className="font-display-tight mt-3 text-display text-brand">La oss lage guiden til stedet ditt.</h1>
        <span className="mt-6 block h-0.5 w-14 bg-brand-muted" aria-hidden="true" />
        <p className="mt-6 text-lg text-fg-muted">
          Start med et navn. Etterpå kan du lime inn velkomstbrevet eller husmanualen du allerede har, så deles det opp
          i forslag – du bestemmer hva som publiseres.
        </p>
        <div className="mt-10 rounded-xl border border-border bg-surface p-6 shadow-sm">
          <CreatePropertyForm autoFocus />
        </div>
        {email && <p className="mt-6 text-sm text-fg-subtle">Innlogget som {email}</p>}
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
            ["Del det du allerede har", "Lim inn velkomstbrevet, husmanualen eller notatene dine."],
            ["Se over og publiser", "Godkjenn forslagene, og del lenken eller QR-koden med gjestene."],
          ].map(([title, text], index) => (
            <li key={title} className="grid grid-cols-[2rem_1fr] gap-3">
              <span className="font-display text-2xl text-accent-decor">{index + 1}</span>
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
