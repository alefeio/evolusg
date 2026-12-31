import { describe,expect,it } from "vitest";
import { buildTestReport } from "./exam-test-report";
import { syntheticReportExam } from "./exam-test-report.fixture";
import { withTestConclusion } from "./test-report-conclusion";
import { renderDemoPdf } from "./export-pdf";
import { renderDemoDocx } from "./export-docx";
import { assertA4Page,inspectPdf } from "./pdf-inspect";
import { readZipEntryText } from "./zip-inspect";
import { DEMO_BANNER } from "@/lib/professional/types";

describe("laudo de teste derivado do exame salvo",()=>{
 it("preserves facts, omits excluded ductus, never infers absence or normality or discloses patient notes",()=>{
  const {content,profile,revision}=buildTestReport(syntheticReportExam(),"test-owner");
  const body=content.sections.flatMap(s=>s.paragraphs).join("\n");
  expect(content.patientLabel).toBe("Paciente de teste 42");
  expect(content.patientMeta).toContain("01/07/2026");
  expect(body).toContain("G/P/A: 2/1/0.");
  expect(body).toContain("DBP: 70 mm.");
  expect(body).toContain("IP médio das uterinas: 1,1.");
  expect(body).toContain("Deglutição: Não informado.");
  expect(body).toContain("Convexo multifrequencial; Endocavitário");
  expect(body).toContain("Grau: 0.");
  expect(body).not.toContain("ducto venoso");
  expect(body).not.toContain("privado fora do laudo");
  expect(body).not.toContain("dentro da normalidade");
  expect(profile.crm).toBeUndefined();
  expect(revision).toMatch(/^[a-f0-9]{64}$/);
 });
 it("rejects cross-owner and mismatched related records and changes revision when the data change",()=>{
  const exam=syntheticReportExam();
  expect(()=>buildTestReport(exam,"other-owner")).toThrow();
  expect(()=>buildTestReport({...exam,pregnancyEpisode:{...exam.pregnancyEpisode,patientId:"unrelated"}},"test-owner")).toThrow();
  const old=buildTestReport(exam,"test-owner");
  const next=buildTestReport({...exam,fetuses:[{...exam.fetuses[0],heartRateBpm:142}]},"test-owner");
  expect(old.revision).not.toBe(next.revision);
  expect(buildTestReport(exam,"test-owner").revision).toBe(old.revision);
 });
 it("exports the same actual synthetic report with human-entered test conclusion and permanent warnings",async()=>{
  const {content,profile}=buildTestReport(syntheticReportExam(),"test-owner");
  const review=withTestConclusion(content,"Conclusão fictícia inserida para teste.");
  const pdf=await renderDemoPdf({profile,content:review});
  const docx=await renderDemoDocx({profile,content:review});
  const inspected=await inspectPdf(pdf);
  expect(inspected.pages.every(assertA4Page)).toBe(true);
  expect(inspected.fullText).toContain("Paciente de teste 42");
  expect(inspected.fullText).toContain("DBP: 70 mm.");
  expect(inspected.fullText).toContain("Conclusão fictícia inserida para teste.");
  expect(inspected.pages.every(p=>p.text.includes(DEMO_BANNER))).toBe(true);
  const xml=readZipEntryText(docx,"word/document.xml");
  expect(xml).toContain("Paciente de teste 42");
  expect(xml).toContain("DBP: 70 mm.");
  expect(xml).toContain("Conclusão fictícia inserida para teste.");
  expect(readZipEntryText(docx,"word/header1.xml")).toContain(DEMO_BANNER);
 },60_000);
});
