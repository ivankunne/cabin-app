import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata: Metadata = {
  title: "Invitasjon",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/** Public landing for an invitation link: who invited you, and how to join. */
export default function InvitePage({ params }: PageProps<"/invite/[token]">) {
  return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center gap-8 px-5 py-16">
      <Logo />
      <Suspense fallback={null}>
        <Invite params={params} />
      </Suspense>
    </main>
  );
}

async function Invite({ params }: Pick<PageProps<"/invite/[token]">, "params">) {
  await connection();
  const { token } = await params;
  const invite = /^[a-f0-9]{64}$/.test(token)
    ? (
        await createAdminClient()
          .from("organization_invites")
          .select("email, expires_at, accepted_at, organizations(name)")
          .eq("token", token)
          .maybeSingle()
      ).data
    : null;
  if (!invite || !isUsable(invite)) {
    return (
      <div>
        <h1 className="font-display-tight text-3xl text-fg">Invitasjonen gjelder ikke lenger</h1>
        <p className="mt-2 text-fg-muted">Den er brukt eller utløpt. Be den som inviterte deg om en ny.</p>
      </div>
    );
  }
  const org = (invite.organizations as unknown as { name: string } | null)?.name ?? "et vertskap";
  const next = encodeURIComponent(`/app/invite/${token}`);
  return (
    <div className="grid gap-6">
      <div>
        <p className="eyebrow">Invitasjon</p>
        <h1 className="font-display-tight mt-2 text-3xl text-fg">Bli med i {org}</h1>
        <p className="mt-2 text-fg-muted">
          Du er invitert til å hjelpe til med stedene i {org} på Hostwell. Invitasjonen ble sendt til{" "}
          <strong className="text-fg">{invite.email}</strong>.
        </p>
      </div>
      <div className="grid gap-2">
        <Button size="lg" asChild>
          <Link href={`/signup?next=${next}&email=${encodeURIComponent(invite.email)}`}>Lag konto og bli med</Link>
        </Button>
        <Button size="lg" variant="outline" asChild>
          <Link href={`/login?next=${next}`}>Jeg har allerede konto – logg inn</Link>
        </Button>
      </div>
    </div>
  );
}

function isUsable(invite: { accepted_at: string | null; expires_at: string }): boolean {
  return !invite.accepted_at && Date.parse(invite.expires_at) > Date.now();
}
