import { beforeEach,afterEach,describe,expect,it,vi } from "vitest";
import { resetExportSecurityState } from "@/lib/document/export-security";
const mocks=vi.hoisted(()=>({session:vi.fn(),patient:vi.fn(),pdf:vi.fn(),docx:vi.fn()}));
vi.mock("@/lib/auth/session",()=>({getSession:mocks.session}));
vi.mock("@/lib/clinical/patient-service",()=>({getPatientForOwner:mocks.patient}));
vi.mock("@/lib/document/export-pdf",()=>({renderDemoPdf:mocks.pdf,isPdfBuffer:()=>true}));
vi.mock("@/lib/document/export-docx",()=>({renderDemoDocx:mocks.docx,isDocxBuffer:()=>true}));
import {POST} from "../../laudo-sem-contexto/[format]/route";
const origin="http://localhost:3000";
const patient={id:"patient-test",ownerUserId:"owner-test",fullName:"Paciente Fictícia",birthDate:null};
const exam={examType:"USG obstétrica",examDate:"2026-12-31",indication:"",technique:"",findings:"Achado fictício",conclusion:"Conclusão fictícia"};
const valid={synthetic:true,reviewed:true,exam};
const req=(body:unknown=valid,requestOrigin=origin)=>new Request(origin,{method:"POST",headers:{"content-type":"application/json",origin:requestOrigin},body:JSON.stringify(body)});
const ctx=(format="pdf")=>({params:Promise.resolve({patientId:"patient-test",format})});
describe("exportação obstétrica sem contexto gestacional",()=>{
 beforeEach(()=>{vi.stubEnv("EVOLUSG_OPEN_TEST_REGISTRATION","true");vi.stubEnv("BETTER_AUTH_URL",origin);mocks.session.mockResolvedValue({user:{id:"owner-test"}});mocks.patient.mockResolvedValue(patient);mocks.pdf.mockResolvedValue(new Uint8Array([1,2]));mocks.docx.mockResolvedValue(new Uint8Array([3,4]));resetExportSecurityState();});
 afterEach(()=>{vi.unstubAllEnvs();vi.clearAllMocks()});
 it("rejects anonymous, cross-origin, missing review and non-test requests",async()=>{
  mocks.session.mockResolvedValueOnce(null);expect((await POST(req(),ctx())).status).toBe(401);
  expect((await POST(req(valid,"https://bad.example"),ctx())).status).toBe(403);
  expect((await POST(req({...valid,reviewed:false}),ctx())).status).toBe(400);
  expect((await POST(req({...valid,synthetic:false}),ctx())).status).toBe(400);
  expect(mocks.patient).not.toHaveBeenCalled();
 });
 it("does not access another owner's patient",async()=>{
  mocks.patient.mockResolvedValueOnce({...patient,ownerUserId:"other"});expect((await POST(req(),ctx())).status).toBe(404);expect(mocks.pdf).not.toHaveBeenCalled();
 });
 it("uses trusted patient identity and clinician text for PDF and Word",async()=>{
  const pdf=await POST(req(),ctx());expect(pdf.status).toBe(200);expect(pdf.headers.get("cache-control")).toContain("no-store");expect(pdf.headers.get("content-disposition")).toContain("sem-contexto");
  expect(mocks.patient).toHaveBeenCalledWith("patient-test","owner-test");expect(mocks.pdf.mock.calls[0][0].content.patientLabel).toBe(patient.fullName);
  expect(mocks.pdf.mock.calls[0][0].content.sections.at(-1).paragraphs[0]).toBe(exam.conclusion);
  expect((await POST(req(),ctx("docx"))).status).toBe(200);
 });
});
