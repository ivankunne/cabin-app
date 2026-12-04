import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AccountForm } from "@/components/account/account-form";
import { DeleteAccount } from "@/components/account/delete-account";
import { EmailAlertsToggle } from "@/components/account/email-alerts-toggle";
import { EmailForm } from "@/components/account/email-form";
import { PushToggle } from "@/components/account/push-toggle";
import { PageHeader } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { requireMembership } from "@/lib/auth/dal";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Konto" };

export default function AccountPage() {
  return (
    <div className="grid max-w-(--container-form) gap-10">
      <PageHeader title="Konto og vertskap" />
      <Suspense fallback={<Skeleton className="h-64" />}>
        <Account />
      </Suspense>
    </div>
  );
}

async function Account() {
  const { user, organizationName, role } = await requireMembership();
  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, email_alerts")
    .eq("id", user.id)
    .maybeSingle();
  return (
    <>
      <section className="rounded-lg border border-border bg-surface p-6">
        <AccountForm fullName={profile?.full_name ?? ""} organizationName={organizationName} canRename={role !== "member"} />
      </section>
      <section className="grid gap-3 rounded-lg border border-border bg-surface p-6">
        <h2 className="font-medium text-fg">Varsler</h2>
        <PushToggle />
        <EmailAlertsToggle enabled={profile?.email_alerts ?? true} />
      </section>
      <section className="grid gap-4 rounded-lg border border-border bg-surface p-6">
        <h2 className="font-medium text-fg">E-postadresse</h2>
        <EmailForm currentEmail={user.email} />
      </section>
      <section className="grid gap-2">
        <h2 className="font-medium text-fg">Passord</h2>
        <p className="text-sm text-fg-muted">
          Har du glemt passordet, kan du også be om en lenke fra innloggingssiden.
        </p>
        <Link href="/app/account/password" className="text-sm font-medium text-brand underline underline-offset-4">
          Endre passord
        </Link>
      </section>
      <DeleteAccount email={user.email} />
    </>
  );
}
