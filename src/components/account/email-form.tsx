"use client";

import { useActionState } from "react";
import { describedBy, Field } from "@/components/form/field";
import { FormAlert } from "@/components/form/form-alert";
import { SubmitButton } from "@/components/form/submit-button";
import { Input } from "@/components/ui/input";
import { changeEmail } from "@/lib/actions/account";

export function EmailForm({ currentEmail }: { currentEmail: string | null }) {
  const [state, action] = useActionState(changeEmail, null);
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  if (state?.ok) {
    return (
      <FormAlert tone="success">
        Vi har sendt en bekreftelseslenke. Av sikkerhetshensyn må du bekrefte endringen fra både den gamle og den nye
        adressen. Til da logger du inn med {currentEmail}.
      </FormAlert>
    );
  }
  return (
    <form action={action} className="grid gap-5" noValidate>
      {state && !state.ok && <FormAlert>{state.message}</FormAlert>}
      <Field id="email" label="Ny e-postadresse" hint={`Nå: ${currentEmail ?? "ukjent"}`} error={errors?.email}>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          aria-invalid={Boolean(errors?.email)}
          aria-describedby={describedBy("email", { hint: true, error: errors?.email })}
        />
      </Field>
      <div>
        <SubmitButton pendingLabel="Sender…">Endre e-post</SubmitButton>
      </div>
    </form>
  );
}
