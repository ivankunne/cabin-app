"use client";

import { useActionState } from "react";
import { describedBy, Field } from "@/components/form/field";
import { FormAlert } from "@/components/form/form-alert";
import { SubmitButton } from "@/components/form/submit-button";
import { Input } from "@/components/ui/input";
import { updatePassword } from "@/lib/actions/auth";

export function PasswordForm() {
  const [state, action] = useActionState(updatePassword, null);
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  if (state?.ok) return <FormAlert tone="success">Passordet er endret.</FormAlert>;
  return (
    <form action={action} className="grid gap-5" noValidate>
      {state && !state.ok && <FormAlert>{state.message}</FormAlert>}
      <Field id="password" label="Nytt passord" hint="Minst 10 tegn." error={errors?.password}>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={10}
          aria-invalid={Boolean(errors?.password)}
          aria-describedby={describedBy("password", { hint: true, error: errors?.password })}
        />
      </Field>
      <div>
        <SubmitButton pendingLabel="Lagrer…">Endre passord</SubmitButton>
      </div>
    </form>
  );
}
