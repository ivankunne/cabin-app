"use client";

import Link from "next/link";
import { useActionState } from "react";
import { describedBy, Field } from "@/components/form/field";
import { FormAlert } from "@/components/form/form-alert";
import { SubmitButton } from "@/components/form/submit-button";
import { Input } from "@/components/ui/input";
import { signIn } from "@/lib/actions/auth";

const LINK_ERRORS: Record<string, string> = {
  link: "Lenken er utløpt eller allerede brukt. Logg inn, eller be om en ny lenke.",
  "no-organization": "Kontoen din mangler et vertskap. Kontakt oss, så ordner vi det.",
  "account-deleted": "Kontoen din og alle dataene er slettet.",
};

export function LoginForm({ next, error }: { next?: string; error?: string }) {
  const [state, action] = useActionState(signIn, null);
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  const banner = state && !state.ok ? state.message : error ? LINK_ERRORS[error] : undefined;
  const bannerTone = !state && error === "account-deleted" ? "success" : "error";

  return (
    <form action={action} className="grid gap-5" noValidate>
      {banner && <FormAlert tone={bannerTone}>{banner}</FormAlert>}
      <input type="hidden" name="next" value={next ?? ""} />
      <Field id="email" label="E-post" error={errors?.email}>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          aria-invalid={Boolean(errors?.email)}
          aria-describedby={describedBy("email", { error: errors?.email })}
        />
      </Field>
      <Field id="password" label="Passord" error={errors?.password}>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          aria-invalid={Boolean(errors?.password)}
          aria-describedby={describedBy("password", { error: errors?.password })}
        />
      </Field>
      <div className="-mt-2 text-right">
        <Link href="/forgot-password" className="text-sm text-fg-muted underline-offset-4 hover:text-fg hover:underline">
          Glemt passordet?
        </Link>
      </div>
      <SubmitButton size="lg" pendingLabel="Logger inn…">
        Logg inn
      </SubmitButton>
    </form>
  );
}
