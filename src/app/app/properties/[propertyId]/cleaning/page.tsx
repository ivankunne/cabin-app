import { Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CleanerLink } from "@/components/stays/cleaner-link";
import { OperationReports } from "@/components/stays/operation-reports";
import { Skeleton } from "@/components/ui/skeleton";
import { getProperty } from "@/lib/data/properties";
import { getStaysOverview } from "@/lib/data/stays";
import { siteUrl } from "@/lib/env";

export const metadata: Metadata = { title: "Renhold" };

type Props = PageProps<"/app/properties/[propertyId]/cleaning">;

export default function CleaningPage({ params }: Props) {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <Cleaning params={params} />
    </Suspense>
  );
}

async function Cleaning({ params }: Pick<Props, "params">) {
  const { propertyId } = await params;
  const property = await getProperty(propertyId);
  const { reports } = await getStaysOverview(property.id);
  const open = reports.filter((r) => !r.resolved_at && (r.kind === "issue" || r.kind === "restock"));

  return (
    <div className="grid gap-12">
      <section className="grid gap-4">
        <div>
          <h1 className="font-display-tight text-2xl text-fg">Renhold</h1>
          <p className="mt-1 max-w-2xl text-fg-muted">Lenken til renholderen, og det de melder fra om.</p>
        </div>
        <CleanerLink
          propertyId={property.id}
          url={property.cleaner_enabled && property.cleaner_token ? `${siteUrl()}/c/${property.cleaner_token}` : null}
        />
        <p className="text-sm text-fg-subtle">
          Renholderen ser det du skriver under{" "}
          <Link href={`/app/properties/${property.id}/guide#operations`} className="text-brand underline underline-offset-4">
            Guide → Drift
          </Link>{" "}
          (vises aldri for gjester), og datoene fra{" "}
          <Link href={`/app/properties/${property.id}/stays`} className="text-brand underline underline-offset-4">
            Bookinger
          </Link>
          .
        </p>
      </section>

      <section className="grid gap-4">
        <h2 className="font-display-tight text-xl text-fg">
          Meldinger fra renhold
          {open.length > 0 && <span className="ml-2 font-sans text-base text-accent">{open.length} åpne</span>}
        </h2>
        {reports.length > 0 ? (
          <OperationReports reports={reports} />
        ) : (
          <div className="flex items-start gap-3 rounded-lg bg-surface-sunken px-5 py-6 text-fg-muted">
            <Sparkles className="mt-0.5 size-5 shrink-0 text-fg-subtle" aria-hidden="true" />
            <p>Ingen meldinger ennå. Når renholderen trykker «Ferdig» eller melder fra om noe, dukker det opp her.</p>
          </div>
        )}
      </section>
    </div>
  );
}
