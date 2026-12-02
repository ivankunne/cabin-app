import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = { title: "Logg inn", robots: { index: false } };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <>
      <h1 className="font-display-tight text-3xl text-fg">Velkommen tilbake</h1>
      <p className="mt-2 text-fg-muted">Logg inn for å holde guidene dine oppdatert.</p>
      <div className="mt-8">
        <Suspense fallback={<FormSkeleton />}>
          <LoginFormWithParams searchParams={searchParams} />
        </Suspense>
      </div>
      <p className="mt-8 text-sm text-fg-muted">
        Ny her?{" "}
        <Link href="/signup" className="font-medium text-brand underline underline-offset-4">
          Opprett en konto
        </Link>
      </p>
    </>
  );
}

async function LoginFormWithParams({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const params = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  return <LoginForm next={one(params.next)} error={one(params.error)} />;
}

function FormSkeleton() {
  return (
    <div className="grid gap-5" aria-hidden="true">
      <Skeleton className="h-16" />
      <Skeleton className="h-16" />
      <Skeleton className="h-11" />
    </div>
  );
}
