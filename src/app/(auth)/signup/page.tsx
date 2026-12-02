import type { Metadata } from "next";
import Link from "next/link";
import { SignupForm } from "@/components/auth/signup-form";

export const metadata: Metadata = { title: "Opprett konto", robots: { index: false } };

export default function SignupPage() {
  return (
    <>
      <h1 className="font-display-tight text-3xl text-fg">Lag din første guide</h1>
      <p className="mt-2 text-fg-muted">
        Gratis å komme i gang. Du trenger ikke betalingskort.
      </p>
      <div className="mt-8">
        <SignupForm />
      </div>
      <p className="mt-8 text-sm text-fg-muted">
        Har du allerede en konto?{" "}
        <Link href="/login" className="font-medium text-brand underline underline-offset-4">
          Logg inn
        </Link>
      </p>
    </>
  );
}
