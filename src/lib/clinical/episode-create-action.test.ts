import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireSession: vi.fn(),
  createPregnancyEpisode: vi.fn(),
  revalidatePath: vi.fn(),
  redirect: vi.fn(),
  createPatient: vi.fn(),
  createObstetricDopplerDraft: vi.fn(),
  updateExamDraft: vi.fn(),
}));
vi.mock("@/lib/db/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/auth/session", () => ({ requireSession: mocks.requireSession }));
vi.mock("@/lib/clinical/episode-service", () => ({ createPregnancyEpisode: mocks.createPregnancyEpisode }));
vi.mock("@/lib/clinical/patient-service", () => ({ createPatient: mocks.createPatient }));
vi.mock("@/lib/clinical/exam-service", () => ({
  createObstetricDopplerDraft: mocks.createObstetricDopplerDraft,
  updateExamDraft: mocks.updateExamDraft,
}));
vi.mock("next/cache", () => ({ revalidatePath: mocks.revalidatePath }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));

import { createEpisodeAction } from "./actions";
import { ClinicalAccessError } from "./ownership";

function form() {
  const data = new FormData();
  Object.entries({
    patientId: "synthetic-patient",
    lmp: "2026-02-01",
    gravidity: "1",
    parity: "0",
    abortions: "0",
    datingUltrasoundDate: "2026-03-01",
    datingUltrasoundGaWeeks: "8",
    datingUltrasoundGaDays: "0",
  }).forEach(([key, value]) => data.set(key, value));
  return data;
}

describe("createEpisodeAction confirmation", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mocks.requireSession.mockResolvedValue({ user: { id: "synthetic-owner" } });
    mocks.createPregnancyEpisode.mockResolvedValue({ id: "new-context" });
  });
  it("refreshes the owned patient view only after successful creation", async () => {
    expect(await createEpisodeAction({ok: false}, form())).toEqual({ok: true});
    expect(mocks.createPregnancyEpisode).toHaveBeenCalledTimes(1);
    expect(mocks.createPregnancyEpisode).toHaveBeenCalledWith("synthetic-owner", expect.objectContaining({patientId: "synthetic-patient"}));
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/app/pacientes/synthetic-patient");
    expect(mocks.redirect).not.toHaveBeenCalled();
    expect(mocks.updateExamDraft).not.toHaveBeenCalled();
  });
  it("does not claim success or refresh when creation is denied", async () => {
    mocks.createPregnancyEpisode.mockRejectedValue(new ClinicalAccessError("Acesso negado"));
    const result = await createEpisodeAction({ok: false}, form());
    expect(result.ok).toBe(false);
    expect(mocks.revalidatePath).not.toHaveBeenCalled();
    expect(mocks.updateExamDraft).not.toHaveBeenCalled();
  });
});
