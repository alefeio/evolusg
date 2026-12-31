import { beforeEach,afterEach,describe,expect,it,vi } from "vitest";
import { syntheticReportExam } from "@/lib/document/exam-test-report.fixture";
const mocks=vi.hoisted(()=>({requireSession:vi.fn(),updateExamDraft:vi.fn(),revalidatePath:vi.fn(),redirect:vi.fn()}));
vi.mock("@/lib/db/prisma",()=>({prisma:{}}));
vi.mock("@/lib/auth/session",()=>({requireSession:mocks.requireSession}));
vi.mock("@/lib/clinical/exam-service",()=>({updateExamDraft:mocks.updateExamDraft,createObstetricDopplerDraft:vi.fn()}));
vi.mock("@/lib/clinical/patient-service",()=>({createPatient:vi.fn()}));
vi.mock("@/lib/clinical/episode-service",()=>({createPregnancyEpisode:vi.fn()}));
vi.mock("next/cache",()=>({revalidatePath:mocks.revalidatePath}));
vi.mock("next/navigation",()=>({redirect:mocks.redirect}));
import { saveExamDraftAction } from "./actions";
import { ClinicalAccessError } from "./ownership";
const form=()=>{const f=new FormData();f.set("examId","exam-test");f.set("examDate","2026-07-01");f.set("intent","review-report");f.set("biparietalDiameterMm","72");f.set("ductusVenosusAssessed","false");return f;};
describe("save and review test report",()=>{
 beforeEach(()=>{
  vi.stubEnv("EVOLUSG_OPEN_TEST_REGISTRATION","true");
  mocks.requireSession.mockResolvedValue({user:{id:"test-owner"}});
  mocks.updateExamDraft.mockResolvedValue(syntheticReportExam());
  mocks.redirect.mockImplementation((path:string)=>{throw Error("REDIRECT "+path);});
 });
 afterEach(()=>{vi.unstubAllEnvs();vi.clearAllMocks()});
 it("only navigates to review after the owner saves the updated exam",async()=>{
  await expect(saveExamDraftAction({ok:false},form())).rejects.toThrow("REDIRECT /app/exames/exam-test/laudo");
  expect(mocks.updateExamDraft).toHaveBeenCalledWith("test-owner",expect.objectContaining({examId:"exam-test",biparietalDiameterMm:72}));
  expect(mocks.updateExamDraft.mock.invocationCallOrder[0]).toBeLessThan(mocks.redirect.mock.invocationCallOrder[0]);
 });
 it("does not navigate after denied save or when test mode is off",async()=>{
  mocks.updateExamDraft.mockRejectedValueOnce(new ClinicalAccessError());
  expect((await saveExamDraftAction({ok:false},form())).ok).toBe(false);
  expect(mocks.redirect).not.toHaveBeenCalled();
  vi.stubEnv("EVOLUSG_OPEN_TEST_REGISTRATION","false");
  expect((await saveExamDraftAction({ok:false},form())).ok).toBe(true);
  expect(mocks.redirect).not.toHaveBeenCalled();
 });
});
