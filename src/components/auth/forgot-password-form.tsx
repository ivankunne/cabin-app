"use client";

import { useActionState } from "react";
import { describedBy, Field } from "@/components/form/field";
import { FormAlert } from "@/components/form/form-alert";
import { SubmitButton } from "@/components/form/submit-button";
import { Input } from "@/components/ui/input";
import { requestPasswordReset } from "@/lib/actions/auth";

export function ForgotPasswordForm() {
  const [state, action] = useActionState(requestPasswordReset, null);
  if (state?.ok) {
    return (
      <FormAlert tone="success">
        Hvis det finnes en konto med denne adressen, har vi sendt en lenke for å lage nytt passord.
      </FormAlert>
    );
  }
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  return (
    <form action={action} className="grid gap-5" noValidate>
      {state && !state.ok && <FormAlert>{state.message}</FormAlert>}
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
      <SubmitButton size="lg" pendingLabel="Sender…">
        Send lenke
      </SubmitButton>
    </form>
  );
}
