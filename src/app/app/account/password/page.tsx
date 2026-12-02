import type { Metadata } from "next";
import { PasswordForm } from "@/components/account/password-form";
import { PageHeader } from "@/components/layout/page-header";

export const metadata: Metadata = { title: "Endre passord" };

export default function PasswordPage() {
  return (
    <div className="grid max-w-(--container-form) gap-8">
      <PageHeader title="Velg nytt passord" />
      <section className="rounded-lg border border-border bg-surface p-6">
        <PasswordForm />
      </section>
    </div>
  );
}
