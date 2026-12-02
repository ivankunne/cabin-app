import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { CreatePropertyForm } from "@/components/properties/create-property-form";

export const metadata: Metadata = { title: "Nytt sted" };

export default function NewPropertyPage() {
  return (
    <div className="max-w-(--container-form)">
      <PageHeader
        eyebrow="Nytt sted"
        title="Hva heter stedet?"
        description="Du trenger bare et navn for å begynne. Resten legger vi til sammen."
      />
      <div className="mt-8 rounded-lg border border-border bg-surface p-6 shadow-xs">
        <CreatePropertyForm autoFocus />
      </div>
    </div>
  );
}
