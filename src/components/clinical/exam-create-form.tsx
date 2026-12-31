"use client";

import { VoiceAssist } from "@/components/clinical/voice-assist";
import { preserveFormSubmit } from "@/components/clinical/preserve-form-submit";

import { useActionState, useState } from "react";
import {
  createExamAction,
  type ActionState,
} from "@/lib/clinical/actions";
import { Alert, Button, Field, Input } from "@/components/ui";
import type { Suggestion } from "@/lib/voice/fields";

const initial: ActionState = { ok: false };

const selectClass =
  "min-h-11 w-full rounded-[var(--radius-control)] border border-border bg-surface px-3.5 py-2.5 text-sm text-text-primary outline-none focus:border-brand-blue-600";

export function ExamCreateForm({
  patientId,
  episodes,
}: {
  patientId: string;
  episodes: Array<{ id: string; label: string }>;
}) {
  const [state, action, pending] = useActionState(createExamAction, initial);
  const [date, setDate] = useState("");
  const [selected, setSelected] = useState("");
  // When there is only one context, preselect it. If the list later changes,
  // preserve an explicit valid choice and require selection if ambiguous.
  const episodeId = episodes.some(episode => episode.id === selected)
    ? selected : episodes.length === 1 ? episodes[0].id : "";
  function apply(suggestion: Suggestion) {
    if (suggestion.field !== "examDate") return false;
    setDate(suggestion.value);
    return true;
  }

  if (episodes.length === 0) {
    return (
      <Alert tone="info">
        Cadastre um contexto gestacional antes de criar o exame.
      </Alert>
    );
  }

  return (
    <form action={action} onSubmit={event=>preserveFormSubmit(event,action)} className="space-y-5">
      <input name="patientId" type="hidden" value={patientId} />
      <fieldset disabled={pending} className="min-w-0 space-y-5">
      <VoiceAssist scope="examDate" applyControlled={apply} />
      {state.error ? <Alert tone="error">{state.error} Os valores preenchidos foram mantidos.</Alert> : null}

      <Field error={state.fieldErrors?.pregnancyEpisodeId?.[0]} htmlFor="pregnancyEpisodeId" label="Gestação" hint="Selecione o contexto correto. O vínculo será preservado no exame.">
        <select
          className={selectClass}
          value={episodeId}
          onChange={e => setSelected(e.target.value)}
          aria-invalid={Boolean(state.fieldErrors?.pregnancyEpisodeId)}
          id="pregnancyEpisodeId"
          name="pregnancyEpisodeId"
          required
        >
          {episodes.length > 1 ? <option value="" disabled>Selecione um contexto gestacional</option> : null}
          {episodes.map((episode) => (
            <option key={episode.id} value={episode.id}>
              {episode.label}
            </option>
          ))}
        </select>
      </Field>

      <Field htmlFor="examDate" label="Data do exame" error={state.fieldErrors?.examDate?.[0]}>
        <Input value={date} onChange={e => setDate(e.target.value)} invalid={Boolean(state.fieldErrors?.examDate)} id="examDate" name="examDate" type="date" />
      </Field>

      <p className="text-sm text-text-secondary">
        Protocolo: Ultrassonografia obstétrica com Doppler · gestação única
      </p>

      <Button pending={pending} type="submit">
        Novo exame
      </Button>
      </fieldset>
    </form>
  );
}
