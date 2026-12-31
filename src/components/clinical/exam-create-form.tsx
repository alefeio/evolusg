"use client";

import { VoiceAssist } from "@/components/clinical/voice-assist";

import { useActionState } from "react";
import {
  createExamAction,
  type ActionState,
} from "@/lib/clinical/actions";
import { Alert, Button, Field, Input } from "@/components/ui";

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

  if (episodes.length === 0) {
    return (
      <Alert tone="info">
        Cadastre um contexto gestacional antes de criar o exame.
      </Alert>
    );
  }

  return (
    <form action={action} className="space-y-5">
      <VoiceAssist scope="examDate" />
      <input name="patientId" type="hidden" value={patientId} />
      {state.error ? <Alert tone="error">{state.error}</Alert> : null}

      <Field htmlFor="pregnancyEpisodeId" label="Gestação" hint="Selecione o contexto correto. O vínculo será preservado no exame.">
        <select
          className={selectClass}
          defaultValue={episodes.length === 1 ? episodes[0]?.id : ""}
          id="pregnancyEpisodeId"
          key={episodes.map((episode) => episode.id).join("|")}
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

      <Field htmlFor="examDate" label="Data do exame">
        <Input id="examDate" name="examDate" type="date" />
      </Field>

      <p className="text-sm text-text-secondary">
        Protocolo: Ultrassonografia obstétrica com Doppler · gestação única
      </p>

      <Button pending={pending} type="submit">
        Novo exame
      </Button>
    </form>
  );
}
