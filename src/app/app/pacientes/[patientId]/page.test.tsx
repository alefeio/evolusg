import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getPatientDetail: vi.fn() }));
vi.mock("@/lib/auth/session", () => ({ requireSession: async () => ({user: {id: "owner"}}) }));
vi.mock("@/lib/clinical/patient-service", () => ({getPatientDetail: mocks.getPatientDetail}));
vi.mock("@/lib/clinical/actions", () => ({
  createEpisodeAction: async () => ({ ok: true }),
  createExamAction: async () => ({ ok: true }),
}));

import PatientDetailPage from "./page";

const first = {
  id: "first-context", lmp: null, datingUltrasoundDate: null,
  datingUltrasoundGaWeeks: null, datingUltrasoundGaDays: null,
  gravidity: 1, parity: 0, abortions: 0,
  createdAt: new Date("2026-03-02T12:00:00Z"),
};
const second = {...first, id: "second-context", datingUltrasoundDate: new Date("2026-03-01T00:00:00Z"), datingUltrasoundGaWeeks: 8, datingUltrasoundGaDays: 0};

describe("patient gestational context UI (synthetic)", () => {
  it("allows a patient without gestation to start an obstetric test exam without registered gestational context",async()=>{
    vi.stubEnv("EVOLUSG_OPEN_TEST_REGISTRATION","true");
    try{
      mocks.getPatientDetail.mockResolvedValue({id:"synthetic-patient",fullName:"Paciente fictícia",pregnancyEpisodes:[],exams:[]});
      const html=renderToStaticMarkup(await PatientDetailPage({params:Promise.resolve({patientId:"synthetic-patient"})}));
      expect(html).toContain("/app/pacientes/synthetic-patient/exame-sem-contexto");
      expect(html).toContain("Ultrassonografia sem contexto");
      expect(html).toContain("Ultrassonografia com contexto");
      expect(html).not.toContain("Exame não gestacional");
    }finally{vi.unstubAllEnvs();}
  });
  it("distinguishes both contexts and preserves the earlier exam's link", async () => {
    mocks.getPatientDetail.mockResolvedValue({
      id: "synthetic-patient", fullName: "Paciente fictícia",
      pregnancyEpisodes: [second, first],
      exams: [{id: "first-exam", status: "DRAFT", examDate: null, updatedAt: first.createdAt, pregnancyEpisodeId: first.id, pregnancyEpisode: first}],
    });
    const html = renderToStaticMarkup(await PatientDetailPage({params: Promise.resolve({patientId: "synthetic-patient"})}));
    expect(mocks.getPatientDetail).toHaveBeenCalledWith("synthetic-patient", "owner");
    expect(html).toContain("Contextos gestacionais cadastrados");
    expect(html).toContain("01/03/2026");
    expect(html).toContain("Datação pela 1ª USG incompleta.");
    expect(html).toContain("Selecione um contexto gestacional");
    expect(html).toMatch(/<option[^>]+disabled=""[^>]+selected=""/);
    expect(html).toContain("1 exame vinculado");
    expect(html).toContain("0 exames vinculados");
    expect(html).toContain("Contexto: Sem data da 1ª USG");
    expect(html).toContain("Data do exame: Não informada");
  });
});
