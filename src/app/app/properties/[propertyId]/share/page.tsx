import { Download, ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";
import { LogoMark } from "@/components/brand/logo";
import { CopyButton } from "@/components/common/copy-button";
import { FormAlert } from "@/components/form/form-alert";
import { PrintButton } from "@/components/properties/print-button";
import { MessageTemplates } from "@/components/stays/message-templates";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getProperty } from "@/lib/data/properties";
import { siteUrl } from "@/lib/env";
import { qrSvg } from "@/lib/qr";

export const metadata: Metadata = { title: "Del guiden" };

export default function SharePage({ params }: PageProps<"/app/properties/[propertyId]/share">) {
  return (
    <Suspense fallback={<Skeleton className="h-96" />}>
      <Share params={params} />
    </Suspense>
  );
}

async function Share({ params }: Pick<PageProps<"/app/properties/[propertyId]/share">, "params">) {
  const { propertyId } = await params;
  const property = await getProperty(propertyId);
  const url = `${siteUrl()}/stay/${property.slug}`;
  const svg = await qrSvg(url, { forPage: true });
  const published = property.status === "published";

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:gap-14">
      <div className="grid content-start gap-8 print:hidden">
        <div>
          <h1 className="font-display-tight text-2xl text-fg">Del guiden med gjestene</h1>
          <p className="mt-1 max-w-xl text-fg-muted">
            Samme lenke og QR-kode gjelder for alltid – endringer i guiden vises automatisk.
          </p>
        </div>

        {!published && (
          <FormAlert tone="warning">
            Guiden er ikke publisert ennå. Gjester som bruker lenken nå, får beskjed om at den ikke finnes.
          </FormAlert>
        )}

        <section className="grid gap-3">
          <h2 className="font-medium text-fg">Lenke</h2>
          <div className="flex flex-wrap items-center gap-2 rounded-md border border-border bg-surface p-2 pl-3">
            <code className="min-w-0 flex-1 truncate font-mono text-sm">{url}</code>
            <CopyButton value={url} size="sm" label="Kopier" />
            <Button variant="ghost" size="sm" asChild>
              <a href={url} target="_blank" rel="noreferrer">
                <ExternalLink aria-hidden="true" /> Åpne<span className="sr-only"> (ny fane)</span>
              </a>
            </Button>
          </div>
        </section>

        <section className="grid gap-3">
          <h2 className="font-medium text-fg">Meldinger til gjestene</h2>
          <p className="text-sm text-fg-muted">
            Ferdige meldinger for Airbnb, Booking.com eller SMS. Vil du ha gjestens navn og datoer med, lag en{" "}
            <a href={`/app/properties/${property.id}/stays`} className="text-brand underline underline-offset-4">
              lenke for bookingen
            </a>
            .
          </p>
          <MessageTemplates
            input={{
              propertyName: property.name,
              link: url,
              hostName: property.host_name,
              checkInTime: property.check_in_time,
              checkOutTime: property.check_out_time,
            }}
          />
        </section>

        <section className="grid gap-3">
          <h2 className="font-medium text-fg">QR-kode til hytta</h2>
          <p className="text-sm text-fg-muted">
            Skriv ut kortet og sett det ved inngangen eller på kjøleskapet. SVG passer for trykkerier.
          </p>
          <div className="flex flex-wrap gap-2">
            <PrintButton />
            <Button variant="outline" asChild>
              <a href={`/app/properties/${property.id}/qr?format=png`} download>
                <Download aria-hidden="true" /> PNG
              </a>
            </Button>
            <Button variant="outline" asChild>
              <a href={`/app/properties/${property.id}/qr?format=svg`} download>
                <Download aria-hidden="true" /> SVG
              </a>
            </Button>
          </div>
        </section>
      </div>

      {/* Printable card — the only thing that prints. */}
      <div className="print-card content-start">
        <div className="mx-auto max-w-xs rounded-xl border border-border bg-surface p-8 text-center shadow-sm print:max-w-none print:border-0 print:shadow-none">
          <p className="eyebrow">Velkommen · Welcome</p>
          <p className="font-display-tight mt-2 text-3xl text-fg">{property.name}</p>
          <div
            className="mx-auto mt-6 w-full max-w-56 text-fg [&_svg]:h-auto [&_svg]:w-full"
            dangerouslySetInnerHTML={{ __html: svg }}
          />
          <p className="mt-4 text-md font-medium text-fg">Skann for guiden</p>
          <p className="text-sm text-fg-muted">Scan for the guest guide</p>
          <p className="mt-6 inline-flex items-center gap-1.5 text-xs text-fg-subtle">
            <LogoMark className="size-4 text-fg-subtle" /> Wi-Fi, innsjekk, husregler og tips
          </p>
        </div>
      </div>
    </div>
  );
}
