"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth/session";
import { isOpenTestRegistration } from "@/lib/pilot-registration";
import { createPatient } from "@/lib/clinical/patient-service";
import { createPregnancyEpisode } from "@/lib/clinical/episode-service";
import {
  createObstetricDopplerDraft,
  updateExamDraft,
} from "@/lib/clinical/exam-service";
import { snapshotFromExam, type DraftFieldSnapshot } from "@/lib/clinical/draft-baseline";
import { DuctusAssessmentError, DUCTUS_PI_REQUIRED_MESSAGE } from "@/lib/clinical/ductus-assessment";
import { ClinicalAccessError } from "@/lib/clinical/ownership";
import {
  createExamSchema,
  createPatientSchema,
  createPregnancyEpisodeSchema,
  TRANSDUCER_RAW_COLLECTION_MAX,
  updateExamDraftSchema,
} from "@/lib/clinical/schemas";

export type ActionState = {
  ok: boolean;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  saved?: DraftFieldSnapshot;
};

function formDataToObject(formData: FormData): Record<string, unknown> {
  const entries: Record<string, unknown> = {};
  for (const [key, value] of formData.entries()) {
    if (typeof value !== "string" || key === "transducersUsed") {
      continue;
    }
    entries[key] = value;
  }
  const rawTransducers = formData.getAll("transducersUsed");
  // Bound the raw multipart collection before filtering empty values.
  entries.transducersUsed =
    rawTransducers.length > TRANSDUCER_RAW_COLLECTION_MAX
      ? rawTransducers
      : rawTransducers.filter(
          (value): value is string => typeof value === "string" && value.length > 0,
        );
  // Explicit checkboxes: absent means unchecked
  for (const name of [
    "bodyMovementsPresent",
    "swallowingPresent",
    "uterineArteryRightNotch",
    "uterineArteryLeftNotch",
  ]) {
    if (!(name in entries)) {
      entries[name] = false;
    }
  }
  return entries;
}

export async function createPatientAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireSession();
  const parsed = createPatientSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) {
    return {
      ok: false,
      error: "Revise os campos da paciente.",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const patient = await createPatient(session.user.id, parsed.data);
  redirect(`/app/pacientes/${patient.id}`);
}

export async function createEpisodeAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireSession();
  const parsed = createPregnancyEpisodeSchema.safeParse(
    formDataToObject(formData),
  );
  if (!parsed.success) {
    return {
      ok: false,
      error: "Revise o contexto gestacional.",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  try {
    await createPregnancyEpisode(session.user.id, parsed.data);
  } catch (error) {
    if (error instanceof ClinicalAccessError) {
      return { ok: false, error: error.message };
    }
    throw error;
  }

  revalidatePath(`/app/pacientes/${parsed.data.patientId}`);
  return { ok: true };
}

export async function createExamAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireSession();
  const parsed = createExamSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) {
    return {
      ok: false,
      error: "Confira a gestação selecionada e a data do exame.",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  try {
    const exam = await createObstetricDopplerDraft(
      session.user.id,
      parsed.data.patientId,
      parsed.data.pregnancyEpisodeId,
      parsed.data.examDate,
    );
    redirect(`/app/exames/${exam.id}`);
  } catch (error) {
    if (error instanceof ClinicalAccessError) {
      return { ok: false, error: error.message };
    }
    throw error;
  }
}

export async function saveExamDraftAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const session = await requireSession();
  const parsed = updateExamDraftSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) {
    const ductusIssue = parsed.error.issues.find(
      (issue) => issue.message === DUCTUS_PI_REQUIRED_MESSAGE,
    );
    return {
      ok: false,
      error: ductusIssue?.message ?? "Não foi possível salvar. Revise os campos.",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  try {
    const exam = await updateExamDraft(session.user.id, parsed.data);
    revalidatePath(`/app/exames/${exam.id}`);
    if (formData.get("intent") === "review-report" && isOpenTestRegistration()) redirect(`/app/exames/${exam.id}/laudo`);
    return { ok: true, saved: snapshotFromExam(exam) };
  } catch (error) {
    if (error instanceof ClinicalAccessError || error instanceof DuctusAssessmentError) {
      return { ok: false, error: error.message };
    }
    throw error;
  }
}
