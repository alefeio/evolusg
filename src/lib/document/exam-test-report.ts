import { createHash } from "node:crypto";
import type { getExamDraft } from "@/lib/clinical/exam-service";
import type { DemoDocumentContent } from "@/lib/professional/fixtures";
import { displayCivilDate, displayDatingAge } from "@/lib/clinical/episode-display";
import { utcCivilDate } from "@/lib/clinical/growth/civil-date";
import { deriveBiometryGrowth } from "@/lib/clinical/growth/derive-biometry-growth";
import { cerebroplacentalRatio, meanUterineArteryPi } from "@/lib/clinical/arithmetic";
import { ductusBlockIncluded } from "@/lib/clinical/ductus-assessment";
import { normalizeProfessionalProfile } from "@/lib/professional/normalize";

export type OwnedReportExam=Awaited<ReturnType<typeof getExamDraft>>;
const missing="Não informado";
const number=(value:number|null|undefined,unit="",digits=3)=>value==null||!Number.isFinite(value)?missing:`${new Intl.NumberFormat("pt-BR",{maximumFractionDigits:digits}).format(value)}${unit?" "+unit:""}`;
const text=(value:string|null|undefined)=>value?.trim()||missing;
const presence=(value:boolean|null)=>value===true?"Presente (registro do médico)":missing;
const label=(value:string|null,choices:Record<string,string>)=>value==null?missing:choices[value]??missing;
const date=(value:Date|null)=>value?utcCivilDate(value):null;
const line=(title:string,value:string)=>`${title}: ${value}.`;

export function buildTestReport(exam:OwnedReportExam,ownerUserId:string){
 if(exam.ownerUserId!==ownerUserId||exam.patient.ownerUserId!==ownerUserId||
  exam.pregnancyEpisode.ownerUserId!==ownerUserId||exam.patient.id!==exam.patientId||
  exam.pregnancyEpisode.patientId!==exam.patientId||exam.pregnancyEpisode.id!==exam.pregnancyEpisodeId||
  exam.status!=="DRAFT"||exam.protocol!=="OBSTETRIC_DOPPLER"||exam.fetuses.length!==1||
  exam.fetuses[0].examId!==exam.id)throw new Error("REPORT_SCOPE_INVALID");
 const f=exam.fetuses[0],e=exam.pregnancyEpisode;
 const growth=deriveBiometryGrowth({
  biparietalDiameterMm:f.biparietalDiameterMm,headCircumferenceMm:f.headCircumferenceMm,
  abdominalCircumferenceMm:f.abdominalCircumferenceMm,femurLengthMm:f.femurLengthMm,
  datingUltrasoundDate:date(e.datingUltrasoundDate),datingUltrasoundGaWeeks:e.datingUltrasoundGaWeeks,
  datingUltrasoundGaDays:e.datingUltrasoundGaDays,examDate:date(exam.examDate),
 });
 const ga=growth.gestationalAge.status==="OK"?`${growth.gestationalAge.weeks} semanas e ${growth.gestationalAge.days} dias`:"Indisponível";
 const doppler=[
  line("IP uterina direita",number(exam.uterineArteryRightPi)),
  line("Incisura direita",presence(exam.uterineArteryRightNotch)),
  line("IP uterina esquerda",number(exam.uterineArteryLeftPi)),
  line("Incisura esquerda",presence(exam.uterineArteryLeftNotch)),
  line("IP médio das uterinas",number(meanUterineArteryPi(exam.uterineArteryRightPi,exam.uterineArteryLeftPi),"",2)),
  line("IP da artéria umbilical",number(f.umbilicalArteryPi)),
  line("IP da artéria cerebral média",number(f.middleCerebralArteryPi)),
  line("RCP (ACM/umbilical)",number(cerebroplacentalRatio(f.middleCerebralArteryPi,f.umbilicalArteryPi),"",2)),
 ];
 if(ductusBlockIncluded(f.ductusVenosusAssessed,f.ductusVenosusPi))doppler.push(line("IP do ducto venoso",number(f.ductusVenosusPi)));
 const position=[
  line("Situação",label(f.lie,{LONGITUDINAL:"Longitudinal",TRANSVERSE:"Transversa"})),
  line("Apresentação",label(f.presentation,{CEPHALIC:"Cefálica",PELVIC:"Pélvica",CORMIC:"Córmica"})),
 ];
 if(f.lie==="LONGITUDINAL")position.push(line("Dorso",label(f.spineSide,{RIGHT:"Direita",LEFT:"Esquerda",VARIABLE:"Variável"})));
 if(f.lie==="TRANSVERSE")position.push(line("Polo cefálico",label(f.cephalicPoleSide,{RIGHT:"Direita",LEFT:"Esquerda"})));
 const content:DemoDocumentContent={
  documentTitle:"Ultrassonografia obstétrica com Doppler — laudo de teste",
  patientLabel:exam.patient.fullName,
  patientMeta:`Nascimento: ${displayCivilDate(exam.patient.birthDate)} · Exame: ${displayCivilDate(exam.examDate)}`,
  sections:[
   {title:"1. Dados clínicos",paragraphs:[
    line("DUM (informativa)",displayCivilDate(e.lmp)),
    `G/P/A: ${e.gravidity??"—"}/${e.parity??"—"}/${e.abortions??"—"}.`,
    line("Primeira USG",displayCivilDate(e.datingUltrasoundDate)),
    line("IG na primeira USG",displayDatingAge(e.datingUltrasoundGaWeeks,e.datingUltrasoundGaDays)),
    line("Comorbidades",text(exam.comorbidities)),line("Medicações contínuas",text(exam.continuousMedications)),
   ]},
   {title:"2. Técnica do exame",paragraphs:[line("Transdutores",exam.transducersUsed.map(t=>label(t,{CONVEX_MULTIFREQUENCY:"Convexo multifrequencial",ENDOCAVITARY:"Endocavitário"})).join("; ")||missing)]},
   {title:"3. Vitalidade / posição fetal",paragraphs:[...position,
    line("BCF",number(f.heartRateBpm,"bpm")),
    line("Movimentos corporais",presence(f.bodyMovementsPresent)),
    line("Deglutição",presence(f.swallowingPresent)),
   ]},
   {title:"4. Doppler — valores quantitativos",paragraphs:doppler},
   {title:"5. Biometria e crescimento — resultados de teste",paragraphs:[
    line("DBP",number(f.biparietalDiameterMm,"mm")),line("CC",number(f.headCircumferenceMm,"mm")),
    line("CA",number(f.abdominalCircumferenceMm,"mm")),line("CF",number(f.femurLengthMm,"mm")),
    line("IG corrigida pela primeira USG",ga),
    line("Peso fetal estimado (PFE)",growth.efw.status==="OK"?number(growth.efw.displayWeightGrams,"g",0):"Indisponível"),
    line("Percentil do PFE",growth.efwPercentile.display),line("Percentil da CA",growth.acPercentile.display),
    ...(e.datingUltrasoundDate&&e.datingUltrasoundGaWeeks!==null&&e.datingUltrasoundGaDays===null&&growth.gestationalAge.status==="OK"?["Dias da primeira USG não informados; o motor de teste considerou zero dias."]:[]),
    ...(growth.gestationalAge.status==="INCONSISTENT_EXAM_DATE"?["Data do exame anterior à primeira ultrassonografia; idade e percentis indisponíveis."]:[]),
   ]},
   {title:"6. Placenta",paragraphs:[
    line("Localização",label(exam.placentaLocation,{ANTERIOR:"Anterior",POSTERIOR:"Posterior",FUNDAL:"Fúndica",LATERAL:"Lateral"})),
    line("Grau",label(exam.placentaGrade,{GRADE_0:"0",I:"I",II:"II",III:"III"})),
   ]},
   {title:"7. Líquido amniótico",paragraphs:[
    line("Método",label(exam.amnioticMethod,{MBV:"MBV",ILA:"ILA"})),
    line("Valor informado",exam.amnioticMethod?number(exam.amnioticValue):missing),
   ]},
   {title:"8. Observação de conclusão",paragraphs:["Nenhuma conclusão médica automática. Dados fictícios, sem validade clínica, sem assinatura."]},
  ],
 };
 const profile=normalizeProfessionalProfile(ownerUserId,{professionalName:"EvolUSG · laudo de teste"},exam.updatedAt.toISOString());
 const revision=createHash("sha256").update(JSON.stringify({examId:exam.id,updatedAt:exam.updatedAt.toISOString(),patientUpdatedAt:exam.patient.updatedAt.toISOString(),episodeUpdatedAt:e.updatedAt.toISOString(),content})).digest("hex");
 return {content,profile,revision};
}
