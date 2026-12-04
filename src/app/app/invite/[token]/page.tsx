import type { Metadata } from "next";
import { Suspense } from "react";
import { AcceptInvite } from "@/components/team/accept-invite";
import { Skeleton } from "@/components/ui/skeleton";
import { requireUser } from "@/lib/auth/dal";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = { title: "Bli med", robots: { index: false, follow: false } };

export default function AcceptInvitePage({ params }: PageProps<"/app/invite/[token]">) {
  return (
    <Suspense fallback={<Skeleton className="h-48 max-w-md" />}>
      <Accept params={params} />
    </Suspense>
  );
}

async function Accept({ params }: Pick<PageProps<"/app/invite/[token]">, "params">) {
  const [{ token }, user] = await Promise.all([params, requireUser()]);
  const { data: invite } = /^[a-f0-9]{64}$/.test(token)
    ? await createAdminClient()
        .from("organization_invites")
        .select("email, organizations(name)")
        .eq("token", token)
        .maybeSingle()
    : { data: null };
  const org = (invite?.organizations as unknown as { name: string } | null)?.name ?? "vertskapet";
  return (
    <div className="max-w-md">
      <p className="eyebrow">Invitasjon</p>
      <h1 className="font-display-tight mt-2 text-3xl text-fg">Bli med i {org}</h1>
      <p className="mt-2 text-fg-muted">
        Du ser stedene, bookingene og varslene i {org}, og kan jobbe med alt der. Du er logget inn som {user.email}.
      </p>
      <div className="mt-6">
        <AcceptInvite token={token} />
      </div>
    </div>
  );
}
