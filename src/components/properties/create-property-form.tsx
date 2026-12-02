"use client";

import { ArrowRight } from "lucide-react";
import { useActionState } from "react";
import { describedBy, Field } from "@/components/form/field";
import { FormAlert } from "@/components/form/form-alert";
import { SubmitButton } from "@/components/form/submit-button";
import { Input } from "@/components/ui/input";
import { createProperty } from "@/lib/actions/properties";

/** Deliberately tiny: a name and a place. Everything else comes later, guided. */
export function CreatePropertyForm({ autoFocus }: { autoFocus?: boolean }) {
  const [state, action] = useActionState(createProperty, null);
  const errors = state && !state.ok ? state.fieldErrors : undefined;
  return (
    <form action={action} className="grid gap-5" noValidate>
      {state && !state.ok && !errors && <FormAlert>{state.message}</FormAlert>}
      <Field
        id="name"
        label="Hva heter stedet?"
        hint="Slik gjestene kjenner det, f.eks. «Fjellro» eller «Hytta ved Tisleifjorden»."
        error={errors?.name}
      >
        <Input
          id="name"
          name="name"
          required
          maxLength={120}
          autoFocus={autoFocus}
          autoComplete="off"
          aria-invalid={Boolean(errors?.name)}
          aria-describedby={describedBy("name", { hint: true, error: errors?.name })}
        />
      </Field>
      <Field id="area" label="Hvor ligger det?" optional hint="Sted eller område, f.eks. Hemsedal." error={errors?.area}>
        <Input
          id="area"
          name="area"
          maxLength={120}
          autoComplete="off"
          aria-invalid={Boolean(errors?.area)}
          aria-describedby={describedBy("area", { hint: true, error: errors?.area })}
        />
      </Field>
      <div>
        <SubmitButton size="lg" pendingLabel="Oppretter…">
          Fortsett <ArrowRight aria-hidden="true" />
        </SubmitButton>
      </div>
    </form>
  );
}
