import { describe,expect,it } from "vitest";
import { buildGeneralTestReport,generalExamSchema } from "./general-test-report";
import { renderDemoPdf } from "./export-pdf";
import { renderDemoDocx } from "./export-docx";
import { assertA4Page,inspectPdf } from "./pdf-inspect";
import { readZipEntryText } from "./zip-inspect";
import { DEMO_BANNER } from "@/lib/professional/types";
import { validateSuggestions } from "@/lib/voice/fields";
const patient={id:"patient-test",ownerUserId:"owner-test",fullName:"Paciente Fictícia Não Gestacional",birthDate:null};
const exam={examType:"Ultrassonografia abdominal",examDate:"2026-12-31",indication:"Indicação fictícia",technique:"Técnica de teste",findings:"Achados fictícios registrados pelo médico",conclusion:"Conclusão fictícia ditada"};
describe("laudo não gestacional de teste",()=>{
 it("accepts a patient without pregnancy and requires date, exam type, findings and conclusion",()=>{
  const report=buildGeneralTestReport(patient,"owner-test",exam);
  expect(report.content.documentTitle).toContain("Ultrassonografia abdominal");
  expect(report.content.patientMeta).toContain("31/12/2026");
  expect(JSON.stringify(report.content)).not.toMatch(/DUM|gestação|feto|placenta/i);
  expect(()=>buildGeneralTestReport(patient,"other",exam)).toThrow();
  expect(generalExamSchema.safeParse({...exam,examDate:"2026-02-30"}).success).toBe(false);
  expect(generalExamSchema.safeParse({...exam,conclusion:" "}).success).toBe(false);
  expect(generalExamSchema.safeParse({...exam,gestation:"invented"}).success).toBe(false);
 });
 it("allows only verbatim physician narrative in the report and general exam",()=>{
  const transcript="Achados: descrição fictícia. Conclusão: conclusão fictícia.";
  const raw={suggestions:[{field:"findings",value:"descrição fictícia",evidence:"Achados: descrição fictícia"},{field:"conclusion",value:"normal",evidence:"Conclusão: conclusão fictícia"}],warnings:[]};
  expect(validateSuggestions("generalExam",transcript,raw).suggestions.map(s=>s.field)).toEqual(["findings"]);
  expect(validateSuggestions("report",transcript,{suggestions:[{field:"conclusion",value:"conclusão fictícia",evidence:"Conclusão: conclusão fictícia"}],warnings:[]}).suggestions[0].value).toBe("conclusão fictícia");
 });
 it("renders real PDF and Word with test watermark and only the recorded findings and conclusion",async()=>{
  const report=buildGeneralTestReport(patient,"owner-test",exam);
  const pdf=await inspectPdf(await renderDemoPdf(report));
  expect(pdf.pages.every(p=>assertA4Page(p)&&p.text.includes(DEMO_BANNER))).toBe(true);
  expect(pdf.fullText).toContain(exam.findings);expect(pdf.fullText).toContain(exam.conclusion);
  const docx=await renderDemoDocx(report);
  expect(readZipEntryText(docx,"word/document.xml")).toContain(exam.conclusion);
  expect(readZipEntryText(docx,"word/header1.xml")).toContain(DEMO_BANNER);
 },60000);
});
