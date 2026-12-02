import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ImportPanel } from "@/components/onboarding/import-panel";
import { type Suggestion, SuggestionReview } from "@/components/onboarding/suggestion-review";
import { Skeleton } from "@/components/ui/skeleton";
import { aiConfigured } from "@/lib/ai/models";
import { getKnowledgeItems, getProperty } from "@/lib/data/properties";
import { FormAlert } from "@/components/form/form-alert";

export const metadata: Metadata = { title: "Importer" };

export default function SetupPage({ params }: PageProps<"/app/properties/[propertyId]/setup">) {
  return (
    <Suspense fallback={<SetupSkeleton />}>
      <Setup params={params} />
    </Suspense>
  );
}

async function Setup({ params }: Pick<PageProps<"/app/properties/[propertyId]/setup">, "params">) {
  const { propertyId } = await params;
  const [property, items] = await Promise.all([getProperty(propertyId), getKnowledgeItems(propertyId)]);
  const suggestions: Suggestion[] = items
    .filter((i) => i.status === "suggested")
    .map((i) => ({
      id: i.id,
      category: i.category,
      title: i.title,
      body: i.body,
      visibility: i.visibility,
      status: i.status,
      is_featured: i.is_featured,
      details: (i.details ?? {}) as Suggestion["details"],
      source: i.source,
      source_excerpt: i.source_excerpt,
    }));
  const approved = items.filter((i) => i.status === "published").length;

  return (
    <div className="grid gap-12">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-12">
        <div className="grid content-start gap-6">
          <div>
            <h1 className="font-display-tight text-2xl text-fg">Del det du allerede har</h1>
            <p className="mt-1 max-w-2xl text-fg-muted">
              Assistenten gjør teksten, PDF-en eller bildene dine om til en ryddig guide. Du ser over alt før noe blir
              synlig for gjestene.
            </p>
          </div>
          {aiConfigured() ? (
            <ImportPanel
              propertyId={property.id}
              currentFacts={{
                wifiNetwork: property.wifi_network,
                wifiPassword: property.wifi_password,
                checkInTime: property.check_in_time?.slice(0, 5) ?? null,
                checkOutTime: property.check_out_time?.slice(0, 5) ?? null,
                hostPhone: property.host_phone,
                hostEmail: property.host_email,
                maxGuests: property.max_guests,
                address: property.address,
              }}
            />
          ) : (
            <FormAlert tone="info">
              Assistenten er ikke aktivert i dette miljøet ennå. Du kan bygge guiden manuelt under{" "}
              <Link className="font-medium underline" href={`/app/properties/${property.id}/guide`}>
                Guide
              </Link>
              .
            </FormAlert>
          )}
        </div>
        <aside className="content-start lg:pt-14">
          <h2 className="eyebrow">Fungerer godt med</h2>
          <ul className="mt-3 grid gap-2 text-sm text-fg-muted">
            <li>Velkomstbrevet du sender gjestene i dag</li>
            <li>Husmanualen eller permen i hytta (PDF eller bilder)</li>
            <li>Meldinger du ofte svarer gjestene på</li>
            <li>Bilder av bruksanvisninger og skilt</li>
            <li>Notater til vaskehjelpen – de blir private</li>
          </ul>
        </aside>
      </div>

      <SuggestionReview propertyId={property.id} suggestions={suggestions} />

      {suggestions.length === 0 && approved > 0 && (
        <Link
          href={`/app/properties/${property.id}`}
          className="group flex items-center justify-between gap-4 rounded-lg border border-border bg-surface p-5 hover:border-border-strong"
        >
          <span>
            <span className="block font-medium text-fg">Guiden har {approved} godkjente punkter</span>
            <span className="block text-sm text-fg-muted">Se hva som gjenstår, og publiser når du er klar.</span>
          </span>
          <ArrowRight className="size-4 text-brand transition-transform transition-fast group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

function SetupSkeleton() {
  return (
    <div className="grid gap-6" aria-busy="true">
      <Skeleton className="h-12 w-80" />
      <Skeleton className="h-72" />
    </div>
  );
}
