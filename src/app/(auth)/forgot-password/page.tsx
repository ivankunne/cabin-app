import type { Metadata } from "next";
import Link from "next/link";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export const metadata: Metadata = { title: "Glemt passord", robots: { index: false } };

export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="font-display-tight text-3xl text-fg">Glemt passordet?</h1>
      <p className="mt-2 text-fg-muted">Skriv inn e-postadressen din, så sender vi deg en lenke.</p>
      <div className="mt-8">
        <ForgotPasswordForm />
      </div>
      <p className="mt-8 text-sm text-fg-muted">
        <Link href="/login" className="font-medium text-brand underline underline-offset-4">
          Tilbake til innlogging
        </Link>
      </p>
    </>
  );
}
