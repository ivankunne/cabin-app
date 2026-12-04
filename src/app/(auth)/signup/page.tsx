import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { SignupForm } from "@/components/auth/signup-form";

export const metadata: Metadata = { title: "Opprett konto", robots: { index: false } };

export default function SignupPage({ searchParams }: PageProps<"/signup">) {
  return (
    <>
      <h1 className="font-display-tight text-3xl text-fg">Lag din første guide</h1>
      <p className="mt-2 text-fg-muted">
        Gratis å komme i gang. Du trenger ikke betalingskort.
      </p>
      <div className="mt-8">
        <Suspense fallback={<SignupForm />}>
          <SignupWithParams searchParams={searchParams} />
        </Suspense>
      </div>
      <p className="mt-4 text-xs text-fg-subtle">
        Ved å opprette en konto godtar du{" "}
        <Link href="/vilkar" className="underline underline-offset-4 hover:text-fg">
          vilkårene
        </Link>{" "}
        og bekrefter at du har lest{" "}
        <Link href="/personvern" className="underline underline-offset-4 hover:text-fg">
          personvernerklæringen
        </Link>
        .
      </p>
      <p className="mt-8 text-sm text-fg-muted">
        Har du allerede en konto?{" "}
        <Link href="/login" className="font-medium text-brand underline underline-offset-4">
          Logg inn
        </Link>
      </p>
    </>
  );
}

/** An invitation link carries where to go after sign-up, and the invited address. */
async function SignupWithParams({ searchParams }: Pick<PageProps<"/signup">, "searchParams">) {
  const params = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  return <SignupForm next={one(params.next)} email={one(params.email)} />;
}
