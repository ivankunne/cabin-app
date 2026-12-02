"use client";

import { useActionState } from "react";
import { describedBy, Field } from "@/components/form/field";
import { FormAlert } from "@/components/form/form-alert";
import { SubmitButton } from "@/components/form/submit-button";
import { Input } from "@/components/ui/input";
import { updateAccount } from "@/lib/actions/account";

export function AccountForm({
  fullName,
  organizationName,
  canRename,
}: {
  fullName: string;
  organizationName: string;
  canRename: boolean;
}) {
  const [state, action] = useActionState(updateAccount, null);
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  return (
    <form action={action} className="grid gap-5" noValidate>
      {state?.ok && <FormAlert tone="success">Lagret.</FormAlert>}
      {state && !state.ok && <FormAlert>{state.message}</FormAlert>}
      <Field id="fullName" label="Ditt navn" error={errors?.fullName}>
        <Input
          id="fullName"
          name="fullName"
          defaultValue={fullName}
          autoComplete="name"
          aria-invalid={Boolean(errors?.fullName)}
          aria-describedby={describedBy("fullName", { error: errors?.fullName })}
        />
      </Field>
      <Field
        id="organizationName"
        label="Vertskap"
        hint="Navnet på utleievirksomheten din. Vises bare for deg og teamet ditt."
        error={errors?.organizationName}
      >
        <Input
          id="organizationName"
          name="organizationName"
          defaultValue={organizationName}
          readOnly={!canRename}
          aria-invalid={Boolean(errors?.organizationName)}
          aria-describedby={describedBy("organizationName", { hint: true, error: errors?.organizationName })}
        />
      </Field>
      <div>
        <SubmitButton pendingLabel="Lagrer…">Lagre</SubmitButton>
      </div>
    </form>
  );
}
