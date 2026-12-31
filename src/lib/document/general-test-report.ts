import { z } from "zod";
import { civilDayIndex, elapsedCivilDays } from "@/lib/clinical/growth/civil-date";
import { correctedGestationalAge } from "@/lib/clinical/growth/corrected-gestational-age";
import { displayCivilDate } from "@/lib/clinical/episode-display";
import type { DemoDocumentContent } from "@/lib/professional/fixtures";
import { normalizeProfessionalProfile } from "@/lib/professional/normalize";
import { emptyObservations, observationEntries, observationGroups, type ObservationDefinition, type ObservationKey } from "./obstetric-observations";

const note=z.string().trim().max(2000);
const optionalObservation=(field:ObservationDefinition)=>z.string().trim().max(40).refine(value=>{
 if(value==="")return true;
 if(field.kind==="choice")return Object.hasOwn(field.choices??{},value);
 const number=Number(value);
 return /^\d+(?:\.\d+)?$/.test(value)&&Number.isFinite(number)&&number>=(field.min??0)&&number<=(field.max??10000)&&(!field.integer||Number.isInteger(number));
},"Confira o valor informado.").default("");
const observationShape=Object.fromEntries(observationEntries.map(([key,field])=>[key,optionalObservation(field)])) as Record<ObservationKey,ReturnType<typeof optionalObservation>>;
const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/,"Informe uma data válida.").refine(v=>civilDayIndex(v)!=null,"Informe uma data válida.");
const optionalDate=z.string().refine(v=>v===""||civilDayIndex(v)!=null,"Informe uma data válida.").default("");
const optionalAge=(maximum:number)=>z.string().refine(v=>v===""||(/^\d+$/.test(v)&&Number(v)<=maximum),"Informe um número inteiro válido.").default("");
export const generalExamSchema=z.object({
 examType:z.string().trim().min(2).max(120),examDate:date,
 indication:note,technique:note,findings:note,conclusion:note.min(1,"Informe a conclusão do médico."),
 gaReference:z.enum(["NONE","CURRENT_EXAM","FIRST_ULTRASOUND"]).default("NONE"),
 currentGaWeeks:optionalAge(60),currentGaDays:optionalAge(6),
 datingUltrasoundDate:optionalDate,datingUltrasoundGaWeeks:optionalAge(40),datingUltrasoundGaDays:optionalAge(6),
 ...observationShape,
}).strict().superRefine((data,ctx)=>{
 if(!data.findings&&!observationEntries.some(([key])=>data[key]))ctx.addIssue({code:"custom",path:["findings"],message:"Registre ao menos um achado, nas medidas ou no texto livre."});
 if(data.amnioticValue&&!data.amnioticMethod)ctx.addIssue({code:"custom",path:["amnioticMethod"],message:"Selecione o método do líquido amniótico para registrar seu valor."});
 if(data.gaReference==="CURRENT_EXAM"){
  for(const key of ["currentGaWeeks","currentGaDays"] as const)if(data[key]==="")ctx.addIssue({code:"custom",path:[key],message:"Informe o valor explícito do exame atual."});
 }
 if(data.gaReference==="FIRST_ULTRASOUND"){
  for(const key of ["datingUltrasoundDate","datingUltrasoundGaWeeks","datingUltrasoundGaDays"] as const)if(data[key]==="")ctx.addIssue({code:"custom",path:[key],message:"Informe a data e a idade gestacional completa da primeira USG."});
  const elapsed=elapsedCivilDays(data.datingUltrasoundDate,data.examDate);
  if(elapsed!=null&&elapsed<0)ctx.addIssue({code:"custom",path:["datingUltrasoundDate"],message:"A primeira USG não pode ser posterior à data do exame atual."});
 }
}).transform(data=>({
 ...data,
 currentGaWeeks:data.gaReference==="CURRENT_EXAM"?data.currentGaWeeks:"",
 currentGaDays:data.gaReference==="CURRENT_EXAM"?data.currentGaDays:"",
 datingUltrasoundDate:data.gaReference==="FIRST_ULTRASOUND"?data.datingUltrasoundDate:"",
 datingUltrasoundGaWeeks:data.gaReference==="FIRST_ULTRASOUND"?data.datingUltrasoundGaWeeks:"",
 datingUltrasoundGaDays:data.gaReference==="FIRST_ULTRASOUND"?data.datingUltrasoundGaDays:"",
}));
export type GeneralExam=z.output<typeof generalExamSchema>;
export type GeneralExamInput=z.input<typeof generalExamSchema>;
export const emptyGeneralExam:GeneralExam={examType:"Ultrassonografia obstétrica",examDate:"",indication:"",technique:"",findings:"",conclusion:"",gaReference:"NONE",currentGaWeeks:"",currentGaDays:"",datingUltrasoundDate:"",datingUltrasoundGaWeeks:"",datingUltrasoundGaDays:"",...emptyObservations};

export type GeneralPatient={id:string;ownerUserId:string;fullName:string;birthDate:Date|null};
function dateLabel(value:string){return value&&civilDayIndex(value)!=null?displayCivilDate(new Date(value+"T00:00:00Z")):"Não informada";}
function validAge(weeks:string,days:string,maxWeeks=40){return /^\d+$/.test(weeks)&&/^\d+$/.test(days)&&Number(weeks)<=maxWeeks&&Number(days)<=6;}
export function reportGestationalAge(data:Pick<GeneralExam,"gaReference"|"examDate"|"currentGaWeeks"|"currentGaDays"|"datingUltrasoundDate"|"datingUltrasoundGaWeeks"|"datingUltrasoundGaDays">){
 if(data.gaReference==="CURRENT_EXAM"){
  if(!validAge(data.currentGaWeeks,data.currentGaDays,60))return null;
  return ["Referência: idade gestacional informada pelo médico no exame atual.",`IG informada: ${Number(data.currentGaWeeks)} semanas e ${Number(data.currentGaDays)} dias.`];
 }
 if(data.gaReference==="FIRST_ULTRASOUND"){
  if(!validAge(data.datingUltrasoundGaWeeks,data.datingUltrasoundGaDays))return null; // never infer omitted days = 0
  const elapsed=elapsedCivilDays(data.datingUltrasoundDate,data.examDate);
  if(elapsed==null||elapsed<0)return null;
  const result=correctedGestationalAge({datingUltrasoundDate:data.datingUltrasoundDate,datingUltrasoundGaWeeks:Number(data.datingUltrasoundGaWeeks),datingUltrasoundGaDays:Number(data.datingUltrasoundGaDays),examDate:data.examDate});
  if(result.status!=="OK")return null;
  return ["Referência: primeira ultrassonografia de datação informada pelo médico.",`Primeira USG: ${dateLabel(data.datingUltrasoundDate)} · ${Number(data.datingUltrasoundGaWeeks)} semanas e ${Number(data.datingUltrasoundGaDays)} dias.`,`Exame atual: ${dateLabel(data.examDate)} · ${elapsed} dias decorridos.`,`IG calculada pela datação informada: ${result.weeks} semanas e ${result.days} dias.`];
 }
 return null;
}
export function generalReportContent(patient:Pick<GeneralPatient,"fullName"|"birthDate">,data:GeneralExam):DemoDocumentContent{
 const sections:DemoDocumentContent["sections"]=[];
 function push(title:string,paragraphs:string[]){sections.push({title:`${sections.length+1}. ${title}`,paragraphs});}
 push("Identificação do exame",["Ultrassonografia sem contexto gestacional cadastrado. Registro avulso: dados informados pelo médico."]);
 push("Indicação clínica",[data.indication.trim()||"Não informada"]);
 push("Técnica",[data.technique.trim()||"Não informada"]);
 const ga=reportGestationalAge(data);
 if(ga)push("Idade gestacional",ga);
 for(const group of observationGroups){
  const lines=observationEntries.filter(([key,field])=>field.group===group&&data[key]).map(([key,field])=>`${field.label}: ${field.kind==="choice"?field.choices?.[data[key]]:data[key].replace(".",",")+(field.unit?" "+field.unit:"")}`);
  if(lines.length)push(group,lines);
 }
 if(data.findings.trim())push("Achados descritos pelo médico",[data.findings.trim()]);
 push("Conclusão médica",[data.conclusion.trim(),"Texto de homologação. Não há interpretação automática, assinatura médica nem validade clínica."]);
 return {documentTitle:`${data.examType.trim()||"Ultrassonografia obstétrica"} — sem contexto gestacional · laudo de teste`,patientLabel:patient.fullName,patientMeta:`Nascimento: ${displayCivilDate(patient.birthDate)} · Exame: ${dateLabel(data.examDate)}`,sections};
}
export function buildGeneralTestReport(patient:GeneralPatient,ownerUserId:string,data:GeneralExamInput){
 if(patient.ownerUserId!==ownerUserId)throw new Error("REPORT_SCOPE_INVALID");
 const parsed=generalExamSchema.parse(data);
 return {content:generalReportContent(patient,parsed),profile:normalizeProfessionalProfile(ownerUserId,{professionalName:"EvolUSG · laudo de teste"})};
}
