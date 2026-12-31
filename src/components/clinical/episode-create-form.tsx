"use client";

import { VoiceAssist } from "@/components/clinical/voice-assist";
import { preserveFormSubmit } from "@/components/clinical/preserve-form-submit";
import { useActionState, useState } from "react";
import { createEpisodeAction, type ActionState } from "@/lib/clinical/actions";
import { Alert, Button, Field, Input } from "@/components/ui";
import type { Suggestion } from "@/lib/voice/fields";

const initial: ActionState = { ok: false };
const empty = { lmp: "", gravidity: "", parity: "", abortions: "", datingUltrasoundDate: "", datingUltrasoundGaWeeks: "", datingUltrasoundGaDays: "" };

export function EpisodeCreateForm({ patientId }: { patientId: string }) {
  const [values, setValues] = useState(empty);
  const [state, action, pending] = useActionState(async (previous: ActionState, formData: FormData) => {
    const result = await createEpisodeAction(previous, formData);
    if (result.ok) setValues(empty);
    return result;
  }, initial);
  function change(key: keyof typeof empty, value: string) {
    setValues(old => ({ ...old, [key]: value }));
  }
  function apply(suggestion: Suggestion) {
    if (!Object.hasOwn(empty, suggestion.field)) return false;
    change(suggestion.field as keyof typeof empty, suggestion.value);
    return true;
  }
  function renderField(key: keyof typeof empty, label: string, type: "date" | "number", max?: number) {
    return <Field htmlFor={key} label={label} error={state.fieldErrors?.[key]?.[0]}>
      <Input id={key} name={key} type={type} min={type === "number" ? 0 : undefined} max={max}
        value={values[key]} onChange={e => change(key, e.target.value)}
        invalid={Boolean(state.fieldErrors?.[key])} />
    </Field>;
  }

  return (
    <form action={action} onSubmit={event=>preserveFormSubmit(event,action)} className="space-y-5">
      <input name="patientId" type="hidden" value={patientId} />
      <fieldset disabled={pending} className="min-w-0 space-y-5">
        <VoiceAssist scope="episode" applyControlled={apply} />
        {state.error ? <Alert tone="error">{state.error} Os valores preenchidos foram mantidos.</Alert> : null}
        {state.ok ? <Alert tone="success">Contexto cadastrado. Confira os dados na lista acima e selecione a gestação ao criar o novo exame.</Alert> : null}
        {renderField("lmp", "DUM (informativa)", "date")}
        <div className="grid gap-4 sm:grid-cols-3">
          {renderField("gravidity", "Gestações (G)", "number", 40)}
          {renderField("parity", "Partos (P)", "number", 40)}
          {renderField("abortions", "Abortos (A)", "number", 40)}
        </div>
        {renderField("datingUltrasoundDate", "Data da 1ª ultrassonografia", "date")}
        <div className="grid gap-4 sm:grid-cols-2">
          {renderField("datingUltrasoundGaWeeks", "IG na 1ª USG (semanas)", "number", 40)}
          {renderField("datingUltrasoundGaDays", "IG na 1ª USG (dias)", "number", 6)}
        </div>
        <Button pending={pending} type="submit">Salvar contexto gestacional</Button>
      </fieldset>
    </form>
  );
}
