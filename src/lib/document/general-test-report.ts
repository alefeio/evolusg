import { z } from "zod";
import { civilDayIndex } from "@/lib/clinical/growth/civil-date";
import { displayCivilDate } from "@/lib/clinical/episode-display";
import type { DemoDocumentContent } from "@/lib/professional/fixtures";
import { normalizeProfessionalProfile } from "@/lib/professional/normalize";

const note = z.string().trim().max(2000);
export const generalExamSchema = z.object({
 examType:z.string().trim().min(2).max(120),
 examDate:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(v=>civilDayIndex(v)!=null),
 indication:note,technique:note,findings:note.min(1),conclusion:note.min(1),
}).strict();
export type GeneralExam = z.infer<typeof generalExamSchema>;
export const emptyGeneralExam:GeneralExam={examType:"",examDate:"",indication:"",technique:"",findings:"",conclusion:""};

export type GeneralPatient={id:string;ownerUserId:string;fullName:string;birthDate:Date|null};

export function generalReportContent(patient:Pick<GeneralPatient,"fullName"|"birthDate">,data:GeneralExam):DemoDocumentContent{
 return {
  documentTitle:`${data.examType.trim()||"Ultrassonografia não gestacional"} — laudo de teste`,
  patientLabel:patient.fullName,
  patientMeta:`Nascimento: ${displayCivilDate(patient.birthDate)} · Exame: ${data.examDate&&civilDayIndex(data.examDate)!=null?displayCivilDate(new Date(data.examDate+"T00:00:00Z")):"Não informada"}`,
  sections:[
   {title:"1. Indicação clínica",paragraphs:[data.indication.trim()||"Não informada"]},
   {title:"2. Técnica",paragraphs:[data.technique.trim()||"Não informada"]},
   {title:"3. Achados descritos pelo médico",paragraphs:[data.findings.trim()||"Não informado"]},
   {title:"4. Conclusão médica",paragraphs:[data.conclusion.trim()||"Não informada","Texto de homologação. Não há interpretação automática, assinatura médica nem validade clínica."]},
  ],
 };
}
export function buildGeneralTestReport(patient:GeneralPatient,ownerUserId:string,data:GeneralExam){
 if(patient.ownerUserId!==ownerUserId)throw new Error("REPORT_SCOPE_INVALID");
 const parsed=generalExamSchema.parse(data);
 return {content:generalReportContent(patient,parsed),profile:normalizeProfessionalProfile(ownerUserId,{professionalName:"EvolUSG · laudo de teste"})};
}
