import { ShoppingBag } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { ExtrasManager } from "@/components/extras/extras-manager";
import { type ExtraRequestRow, RequestList } from "@/components/extras/request-list";
import { Skeleton } from "@/components/ui/skeleton";
import { getExtrasOverview } from "@/lib/data/extras";
import { getProperty } from "@/lib/data/properties";

export const metadata: Metadata = { title: "Tillegg" };

type Props = PageProps<"/app/properties/[propertyId]/extras">;

export default function ExtrasPage({ params }: Props) {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <Extras params={params} />
    </Suspense>
  );
}

async function Extras({ params }: Pick<Props, "params">) {
  const { propertyId } = await params;
  const property = await getProperty(propertyId);
  const { extras, requests } = await getExtrasOverview(property.id);
  const rows: ExtraRequestRow[] = requests.map((r) => ({
    ...r,
    status: r.status,
    stay: (r.stays as unknown as ExtraRequestRow["stay"]) ?? null,
  }));
  const open = rows.filter((r) => r.status === "pending");
  const decided = rows.filter((r) => r.status !== "pending");

  return (
    <div className="grid gap-12">
      <section className="grid gap-4">
        <div>
          <h1 className="font-display-tight text-2xl text-fg">Tillegg</h1>
          <p className="mt-1 max-w-2xl text-fg-muted">
            Sen utsjekk, ved, sengetøy, sluttvask – gjestene ser tilleggene i guiden og kan be om dem med ett trykk. Du
            får varsel og godtar eller avslår.
          </p>
        </div>
        <ExtrasManager propertyId={property.id} extras={extras} />
      </section>

      <section aria-labelledby="requests-heading" className="grid gap-4">
        <h2 id="requests-heading" className="font-display-tight text-xl text-fg">
          Forespørsler
          {open.length > 0 && <span className="ml-2 font-sans text-base text-accent">{open.length} venter</span>}
        </h2>
        {rows.length === 0 ? (
          <div className="flex items-start gap-3 rounded-lg bg-surface-sunken px-5 py-6 text-fg-muted">
            <ShoppingBag className="mt-0.5 size-5 shrink-0 text-fg-subtle" aria-hidden="true" />
            <p>Ingen forespørsler ennå. Når en gjest ber om et tillegg, dukker det opp her – og du får varsel.</p>
          </div>
        ) : (
          <>
            {open.length > 0 && <RequestList requests={open} />}
            {decided.length > 0 && (
              <details className="group">
                <summary className="cursor-pointer text-sm text-fg-muted hover:text-fg">Besvarte ({decided.length})</summary>
                <div className="mt-2">
                  <RequestList requests={decided} />
                </div>
              </details>
            )}
          </>
        )}
      </section>
    </div>
  );
}
