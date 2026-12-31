import { describe,expect,it } from "vitest";
import { buildGeneralTestReport,generalExamSchema,reportGestationalAge } from "./general-test-report";
import { renderDemoPdf } from "./export-pdf";
import { renderDemoDocx } from "./export-docx";
import { assertA4Page,inspectPdf } from "./pdf-inspect";
import { readZipEntryText } from "./zip-inspect";
import { DEMO_BANNER } from "@/lib/professional/types";
import { validateSuggestions } from "@/lib/voice/fields";
const patient={id:"patient-test",ownerUserId:"owner-test",fullName:"Paciente Fictícia sem contexto",birthDate:null};
const exam={examType:"Ultrassonografia obstétrica",examDate:"2026-12-31",indication:"Indicação fictícia",technique:"Técnica de teste",findings:"Achados fictícios registrados pelo médico",conclusion:"Conclusão fictícia ditada"};
describe("laudo obstétrico sem contexto gestacional de teste",()=>{
 it("accepts a patient without registered pregnancy history and requires date, exam type, findings and conclusion",()=>{
  const report=buildGeneralTestReport(patient,"owner-test",exam);
  expect(report.content.documentTitle).toContain("Ultrassonografia obstétrica");
  expect(report.content.patientMeta).toContain("31/12/2026");
  expect(report.content.documentTitle).toContain("sem contexto gestacional");
  expect(report.content.sections.map(s=>s.title).join(" ")).not.toMatch(/DUM|Histórico|Gestação|Biometria|Doppler|Placenta|Idade gestacional/);
  expect(()=>buildGeneralTestReport(patient,"other",exam)).toThrow();
  expect(generalExamSchema.safeParse({...exam,examDate:"2026-02-30"}).success).toBe(false);
  expect(generalExamSchema.safeParse({...exam,conclusion:" "}).success).toBe(false);
  expect(generalExamSchema.safeParse({...exam,gestation:"invented"}).success).toBe(false);
 });
 it("captures obstetric measurements without gestational history or inferred results",()=>{
  const report=buildGeneralTestReport(patient,"owner-test",{...exam,findings:"",heartRateBpm:"140",biparietalDiameterMm:"70",placentaLocation:"ANTERIOR",umbilicalArteryPi:"1.2"});
  const text=report.content.sections.flatMap(s=>s.paragraphs).join(" ");
  expect(text).toContain("BCF: 140 bpm");expect(text).toContain("DBP: 70 mm");
  expect(text).toContain("Localização da placenta: Anterior");expect(text).toContain("IP umbilical: 1,2");
  expect(text).not.toMatch(/PFE|percentil|IG calculada|ducto venoso|normalidade/i);
  expect(generalExamSchema.safeParse({...exam,findings:"",heartRateBpm:""}).success).toBe(false);
  expect(generalExamSchema.safeParse({...exam,amnioticValue:"5"}).success).toBe(false);
  expect(generalExamSchema.safeParse({...exam,heartRateBpm:"301"}).success).toBe(false);
 });
 it("shows only the explicit current-exam reference, not the stored anchor",()=>{
  const data=generalExamSchema.parse({...exam,gaReference:"CURRENT_EXAM",currentGaWeeks:"41",currentGaDays:"2",datingUltrasoundDate:"2026-01-01",datingUltrasoundGaWeeks:"5",datingUltrasoundGaDays:"3"});
  expect(reportGestationalAge(data)?.join(" ")).toContain("41 semanas e 2 dias");
  expect(reportGestationalAge(data)?.join(" ")).not.toContain("Primeira USG");
  expect(data.datingUltrasoundDate).toBe("");
  expect(generalExamSchema.safeParse({...exam,gaReference:"CURRENT_EXAM",currentGaWeeks:"28"}).success).toBe(false);
 });
 it("calculates only from a complete first-USG reference and valid current exam date",()=>{
  const explicit={...exam,gaReference:"FIRST_ULTRASOUND" as const,datingUltrasoundDate:"2026-12-18",datingUltrasoundGaWeeks:"5",datingUltrasoundGaDays:"3"};
  const data=generalExamSchema.parse(explicit);const ga=reportGestationalAge(data)?.join(" ");
  expect(ga).toContain("13 dias decorridos");expect(ga).toContain("7 semanas e 2 dias");
  expect(ga).toContain("18/12/2026");
  expect(generalExamSchema.safeParse({...explicit,datingUltrasoundGaDays:""}).success).toBe(false);
  expect(generalExamSchema.safeParse({...explicit,datingUltrasoundDate:"2027-01-01"}).success).toBe(false);
  expect(reportGestationalAge({...data,datingUltrasoundGaDays:""})).toBeNull();
  expect(reportGestationalAge({...data,examDate:"2026-02-30"})).toBeNull();
  expect(reportGestationalAge(generalExamSchema.parse(exam))).toBeNull();
 });
 it("accepts explicit observation and IG voice evidence but not invented values",()=>{
  const transcript="BCF 140 bpm. DBP 70 mm. IG no exame atual: 28 semanas e 2 dias.";
  const raw={suggestions:[
   {field:"heartRateBpm",value:"140",evidence:"BCF 140 bpm"},
   {field:"biparietalDiameterMm",value:"90",evidence:"DBP 70 mm"},
   {field:"currentGaWeeks",value:"28",evidence:"IG no exame atual: 28 semanas e 2 dias"},
   {field:"currentGaDays",value:"2",evidence:"IG no exame atual: 28 semanas e 2 dias"},
   {field:"datingUltrasoundGaWeeks",value:"28",evidence:"IG no exame atual: 28 semanas e 2 dias"},
  ],warnings:[]};
  expect(validateSuggestions("generalExam",transcript,raw).suggestions.map(s=>s.field)).toEqual(["heartRateBpm","currentGaWeeks","currentGaDays"]);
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
