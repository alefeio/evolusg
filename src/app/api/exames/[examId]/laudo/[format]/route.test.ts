import { beforeEach,afterEach,describe,expect,it,vi } from "vitest";
import { syntheticReportExam } from "@/lib/document/exam-test-report.fixture";
import { buildTestReport } from "@/lib/document/exam-test-report";
import { resetExportSecurityState } from "@/lib/document/export-security";
const mocks=vi.hoisted(()=>({session:vi.fn(),exam:vi.fn(),pdf:vi.fn(),docx:vi.fn()}));
vi.mock("@/lib/auth/session",()=>({getSession:mocks.session}));
vi.mock("@/lib/clinical/exam-service",()=>({getExamDraft:mocks.exam}));
vi.mock("@/lib/document/export-pdf",()=>({renderDemoPdf:mocks.pdf,isPdfBuffer:()=>true}));
vi.mock("@/lib/document/export-docx",()=>({renderDemoDocx:mocks.docx,isDocxBuffer:()=>true}));
import { POST } from "./route";
const origin="http://localhost:3000";
const ctx=(format="pdf")=>({params:Promise.resolve({examId:"exam-test",format})});
const valid=()=>({synthetic:true,revision:buildTestReport(syntheticReportExam(),"test-owner").revision,conclusion:"Conclusão fictícia."});
const req=(body:unknown=valid(),requestOrigin=origin)=>new Request(origin+"/api/exames/exam-test/laudo/pdf",{method:"POST",headers:{"content-type":"application/json",origin:requestOrigin},body:JSON.stringify(body)});
describe("exportação do laudo vinculado",()=>{
 beforeEach(()=>{
  vi.stubEnv("EVOLUSG_OPEN_TEST_REGISTRATION","true");vi.stubEnv("BETTER_AUTH_URL",origin);
  mocks.session.mockResolvedValue({user:{id:"test-owner"}});mocks.exam.mockResolvedValue(syntheticReportExam());
  mocks.pdf.mockResolvedValue(new Uint8Array([1,2]));mocks.docx.mockResolvedValue(new Uint8Array([3,4]));resetExportSecurityState();
 });
 afterEach(()=>{vi.unstubAllEnvs();vi.clearAllMocks()});
 it("rejects anonymous, non-test flags, cross-origin and unconfirmed input",async()=>{
  mocks.session.mockResolvedValueOnce(null);expect((await POST(req(),ctx())).status).toBe(401);
  vi.stubEnv("EVOLUSG_OPEN_TEST_REGISTRATION","false");expect((await POST(req(),ctx())).status).toBe(403);
  vi.stubEnv("EVOLUSG_OPEN_TEST_REGISTRATION","true");
  expect((await POST(req(valid(),"https://external.test"),ctx())).status).toBe(403);
  expect((await POST(req({...valid(),synthetic:false}),ctx())).status).toBe(400);
  expect(mocks.exam).not.toHaveBeenCalled();
 });
 it("blocks another user's record even if a repository unexpectedly returns it",async()=>{
  mocks.exam.mockResolvedValueOnce({...syntheticReportExam(),ownerUserId:"other-owner"});
  expect((await POST(req(),ctx())).status).toBe(404);expect(mocks.pdf).not.toHaveBeenCalled();
 });
 it("rejects stale preview and does not render",async()=>{
  expect((await POST(req({...valid(),revision:"a".repeat(64)}),ctx())).status).toBe(409);expect(mocks.pdf).not.toHaveBeenCalled();
 });
 it("renderers use the authenticated owner's saved values and the exact manual test conclusion",async()=>{
  const response=await POST(req(),ctx());
  expect(response.status).toBe(200);expect(response.headers.get("cache-control")).toContain("no-store");
  expect(mocks.exam).toHaveBeenCalledWith("exam-test","test-owner");
  const report=mocks.pdf.mock.calls[0][0];
  expect(report.content.patientLabel).toBe("Paciente de teste 42");
  expect(report.content.sections.at(-1).paragraphs[0]).toBe("Conclusão fictícia.");
  expect((await POST(req(),ctx("docx"))).status).toBe(200);
  expect(mocks.docx).toHaveBeenCalledTimes(1);
 });
});
