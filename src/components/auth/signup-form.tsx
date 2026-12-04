"use client";

import { MailCheck } from "lucide-react";
import { useActionState } from "react";
import { describedBy, Field } from "@/components/form/field";
import { FormAlert } from "@/components/form/form-alert";
import { SubmitButton } from "@/components/form/submit-button";
import { Input } from "@/components/ui/input";
import { signUp } from "@/lib/actions/auth";

export function SignupForm({ next, email }: { next?: string; email?: string } = {}) {
  const [state, action] = useActionState(signUp, null);

  if (state?.ok && state.data.needsConfirmation) {
    return (
      <div role="status" className="rounded-lg border border-border bg-surface p-6">
        <MailCheck className="size-6 text-brand" aria-hidden="true" />
        <h2 className="font-display-tight mt-3 text-xl text-fg">Sjekk e-posten din</h2>
        <p className="mt-2 text-fg-muted">
          Vi har sendt en bekreftelseslenke til <strong className="text-fg">{state.data.email}</strong>.
          Klikk på den for å komme i gang. Finner du den ikke, sjekk søppelpost.
        </p>
      </div>
    );
  }

  const errors = state && !state.ok ? state.fieldErrors : undefined;
  return (
    <form action={action} className="grid gap-5" noValidate>
      <input type="hidden" name="next" value={next ?? ""} />
      {state && !state.ok && <FormAlert>{state.message}</FormAlert>}
      <Field id="fullName" label="Navn" error={errors?.fullName}>
        <Input
          id="fullName"
          name="fullName"
          autoComplete="name"
          required
          aria-invalid={Boolean(errors?.fullName)}
          aria-describedby={describedBy("fullName", { error: errors?.fullName })}
        />
      </Field>
      <Field id="email" label="E-post" error={errors?.email}>
        <Input
          id="email"
          name="email"
          type="email"
          defaultValue={email}
          autoComplete="email"
          required
          aria-invalid={Boolean(errors?.email)}
          aria-describedby={describedBy("email", { error: errors?.email })}
        />
      </Field>
      <Field id="password" label="Passord" hint="Minst 10 tegn." error={errors?.password}>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={10}
          required
          aria-invalid={Boolean(errors?.password)}
          aria-describedby={describedBy("password", { hint: true, error: errors?.password })}
        />
      </Field>
      <SubmitButton size="lg" pendingLabel="Oppretter konto…">
        Opprett konto
      </SubmitButton>
    </form>
  );
}
