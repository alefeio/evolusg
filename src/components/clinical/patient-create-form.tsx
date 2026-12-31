"use client";

import { VoiceAssist } from "@/components/clinical/voice-assist";
import { preserveFormSubmit } from "@/components/clinical/preserve-form-submit";
import { useActionState, useState } from "react";
import { createPatientAction, type ActionState } from "@/lib/clinical/actions";
import { Alert, Button, Field, Input } from "@/components/ui";
import type { Suggestion } from "@/lib/voice/fields";

const initial: ActionState = { ok: false };
const empty = { fullName: "", birthDate: "", notes: "" };

export function PatientCreateForm() {
  const [state, action, pending] = useActionState(createPatientAction, initial);
  // A server action that returns a validation error can reset uncontrolled
  // form fields. Keep these in memory so a physician can correct and retry.
  const [values, setValues] = useState(empty);
  function change(key: keyof typeof empty, value: string) {
    setValues(old => ({ ...old, [key]: value }));
  }
  function apply(suggestion: Suggestion) {
    if (!Object.hasOwn(empty, suggestion.field)) return false;
    change(suggestion.field as keyof typeof empty, suggestion.value);
    return true;
  }

  return (
    <form action={action} onSubmit={event=>preserveFormSubmit(event,action)} className="space-y-5">
      <fieldset disabled={pending} className="min-w-0 space-y-5">
        <VoiceAssist scope="patient" applyControlled={apply} />
        {state.error ? <Alert tone="error">{state.error} Os valores preenchidos foram mantidos.</Alert> : null}
        <Field
          error={state.fieldErrors?.fullName?.[0]}
          htmlFor="fullName"
          label="Nome da paciente"
        >
          <Input autoComplete="off" id="fullName" name="fullName" maxLength={120}
            value={values.fullName} onChange={e => change("fullName", e.target.value)}
            invalid={Boolean(state.fieldErrors?.fullName)} required />
        </Field>
        <Field
          error={state.fieldErrors?.birthDate?.[0]}
          hint="Opcional — apenas para identificação fictícia neste piloto."
          htmlFor="birthDate"
          label="Data de nascimento"
        >
          <Input id="birthDate" name="birthDate" type="date"
            value={values.birthDate} onChange={e => change("birthDate", e.target.value)}
            invalid={Boolean(state.fieldErrors?.birthDate)}
          />
        </Field>
        <Field error={state.fieldErrors?.notes?.[0]} htmlFor="notes" label="Observações">
          <Input id="notes" name="notes" maxLength={2000}
            value={values.notes} onChange={e => change("notes", e.target.value)}
            invalid={Boolean(state.fieldErrors?.notes)} />
        </Field>
        <Button pending={pending} type="submit">Salvar paciente</Button>
      </fieldset>
    </form>
  );
}
