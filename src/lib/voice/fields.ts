import { z } from "zod";
import { civilDayIndex } from "@/lib/clinical/growth/civil-date";
import { explicitEpisodeSuggestions } from "./episode-explicit";
import { observationEntries } from "@/lib/document/obstetric-observations";

export const scopes = ["patient", "episode", "examDate", "exam", "generalExam", "report"] as const;
export type Scope = (typeof scopes)[number];
type Field = { label: string; kind: "text" | "date" | "number" | "choice" | "checkbox"; choices?: Record<string,string>; min?: number; max?: number; integer?: boolean; maxLength?: number };
const date = (label:string): Field => ({ label, kind:"date" });
const str = (label:string,maxLength=2000): Field => ({ label, kind:"text",maxLength });
const num = (label:string,min=0,max=10000,integer=false): Field => ({ label,kind:"number",min,max,integer });
const choice = (label:string,choices:Record<string,string>): Field => ({ label,kind:"choice",choices });
const yes = (label:string):Field => ({label,kind:"checkbox",choices:{"true":"Presente (marcar somente se explicitamente afirmado)"}});
const explicitObstetricFields:Record<string,Field>=Object.fromEntries(observationEntries.map(([key,field])=>[
 key,field.kind==="number"?num(field.label+(field.unit?" ("+field.unit+")":""),field.min??0,field.max??10000,field.integer??false)
  :Object.hasOwn(field.choices??{},"true")?yes(field.label+" presente"):choice(field.label,field.choices??{})
]));
export const fields: Record<Scope,Record<string, Field>> = {
 patient:{fullName:str("Nome da paciente fictícia",120),birthDate:date("Data de nascimento"),notes:str("Observações explícitas")},
 episode:{lmp:date("DUM"),gravidity:num("Gestações (G)",0,40,true),parity:num("Partos (P)",0,40,true),abortions:num("Abortos (A)",0,40,true),datingUltrasoundDate:date("Data da primeira ultrassonografia"),datingUltrasoundGaWeeks:num("IG da primeira USG em semanas",0,40,true),datingUltrasoundGaDays:num("IG da primeira USG em dias",0,6,true)},
 examDate:{examDate:date("Data do exame")},
 generalExam:{examDate:date("Data do exame"),examType:str("Nome do exame",120),indication:str("Indicação explicitamente ditada"),technique:str("Técnica expressamente ditada"),findings:str("Descrição dos achados ditados"),conclusion:str("Conclusão explicitamente ditada pelo médico"),currentGaWeeks:num("IG explicitamente informada no exame atual (semanas)",0,60,true),currentGaDays:num("IG explicitamente informada no exame atual (dias)",0,6,true),datingUltrasoundDate:date("Data da primeira ultrassonografia"),datingUltrasoundGaWeeks:num("IG explicitamente informada na primeira USG (semanas)",0,40,true),datingUltrasoundGaDays:num("IG explicitamente informada na primeira USG (dias)",0,6,true),...explicitObstetricFields},
 report:{conclusion:str("Conclusão explicitamente ditada pelo médico")},
 exam:{
  examDate:date("Data do exame"),comorbidities:str("Comorbidades expressamente ditadas"),continuousMedications:str("Medicações expressamente ditadas"),
  lie:choice("Situação fetal",{LONGITUDINAL:"Longitudinal",TRANSVERSE:"Transversa"}),
  presentation:choice("Apresentação",{CEPHALIC:"Cefálica",PELVIC:"Pélvica",CORMIC:"Córmica"}),
  spineSide:choice("Dorso",{RIGHT:"Direita",LEFT:"Esquerda",VARIABLE:"Variável"}),
  cephalicPoleSide:choice("Polo cefálico",{RIGHT:"Direita",LEFT:"Esquerda"}),
  heartRateBpm:num("BCF (bpm)",1,300,true),bodyMovementsPresent:yes("Movimentos fetais presentes"),swallowingPresent:yes("Deglutição presente"),
  uterineArteryRightPi:num("IP uterina direita"),uterineArteryLeftPi:num("IP uterina esquerda"),uterineArteryRightNotch:yes("Incisura direita presente"),uterineArteryLeftNotch:yes("Incisura esquerda presente"),
  umbilicalArteryPi:num("IP umbilical"),middleCerebralArteryPi:num("IP ACM (artéria cerebral média)"),ductusVenosusPi:num("IP ducto venoso"),
  biparietalDiameterMm:num("DBP (mm)"),headCircumferenceMm:num("CC / circunferência cefálica (mm)"),abdominalCircumferenceMm:num("CA / circunferência abdominal (mm)"),femurLengthMm:num("CF / fêmur (mm)"),
  placentaLocation:choice("Localização da placenta",{ANTERIOR:"Anterior",POSTERIOR:"Posterior",FUNDAL:"Fúndica",LATERAL:"Lateral"}),
  placentaGrade:choice("Grau da placenta",{GRADE_0:"0",I:"I",II:"II",III:"III"}),
  amnioticMethod:choice("Método de líquido amniótico",{MBV:"MBV",ILA:"ILA"}),amnioticValue:num("Valor do método de líquido explicitamente informado"),
  transducersUsed:choice("Transdutor utilizado",{CONVEX_MULTIFREQUENCY:"Convexo multifrequencial",ENDOCAVITARY:"Endocavitário"}),
 }
};
export const suggestionSchema = z.object({field:z.string().max(80),value:z.string().min(1).max(2000),evidence:z.string().min(1).max(2000)}).strict();
export type Suggestion = z.infer<typeof suggestionSchema>;
export const resultSchema = z.object({suggestions:z.array(suggestionSchema).max(35),warnings:z.array(z.string().max(200)).max(10)}).strict();
export function displayValue(scope:Scope,s:Suggestion) {return fields[scope][s.field]?.choices?.[s.value] ?? s.value;}
export function validateSuggestions(scope:Scope, transcript:string, raw:unknown) {
 const parsed=resultSchema.safeParse(raw);
 if(!parsed.success)throw new Error("INVALID_MODEL_OUTPUT");
 const accepted:Suggestion[]=[];const warnings=parsed.data.warnings.length ? ["A IA identificou informação ambígua ou fora do escopo. Confira o texto e os campos manualmente."] : [];const seen=new Set<string>();
 // Explicitly spoken episode quantities are more reliable than a model's
 // rewritten evidence (e.g. "2 gestações" instead of "duas gestações").
 // These still pass every existing type/evidence validation below.
 const explicit=scope==="episode"?explicitEpisodeSuggestions(transcript):[];
 const explicitFields=new Set(explicit.map(s=>s.field));
 const candidates=[...explicit,...parsed.data.suggestions.filter(s=>!explicitFields.has(s.field))];
 for(const s of candidates){
  const f=fields[scope][s.field];
  const key=s.field==="transducersUsed"?s.field+":"+s.value:s.field;
  const val=s.value.trim();
  let valid=Boolean(Object.hasOwn(fields[scope],s.field)&&f&&transcript.includes(s.evidence)&&!seen.has(key));
  if(f?.kind==="date")valid=valid&&civilDayIndex(val)!=null;
  if(f?.kind==="number"){const n=Number(val);valid=valid&&/^-?\d+(?:\.\d+)?$/.test(val)&&Number.isFinite(n)&&n>=(f.min??0)&&n<=(f.max??10000)&&(!f.integer||Number.isInteger(n));}
  if(f?.kind==="choice"||f?.kind==="checkbox")valid=valid&&Object.hasOwn(f.choices??{},val);
  if(f?.kind==="checkbox")valid=valid&&!/\b(?:não|nao|ausente|ausentes|sem|negativo|negativa)\b/i.test(s.evidence);
  if(f?.kind==="text")valid=valid&&val.length<=(f.maxLength??2000)&&val.length>0;
  // Clinical narrative: verbatim excerpt only. Never let the model write or infer a diagnosis.
  if((scope==="generalExam"||scope==="report")&&f?.kind==="text")valid=valid&&transcript.includes(val)&&s.evidence.includes(val);
  if(scope==="generalExam"&&f?.kind==="number"){
   // Do not accept a model-proposed measurement without a matching literal number.
   // Spelled-out/ambiguous numbers remain available for manual entry.
   const ageUnit=s.field.endsWith("Weeks")?"semanas?":s.field.endsWith("Days")?"dias?":null;
   const ageMatches=ageUnit?[...s.evidence.matchAll(new RegExp("(?:^|[^0-9])([0-9]+)\\s+"+ageUnit+"\\b","gi"))].map(m=>Number(m[1])):[];
   const nums=ageUnit?ageMatches:(s.evidence.match(/-?\d+(?:[.,]\d+)?/g)||[]).map(v=>Number(v.replace(",",".")));
   valid=valid&&nums.length===1&&nums[0]===Number(val);
   if(ageUnit){
    const isFirst=s.field.startsWith("datingUltrasound");
    const reference=/primeir[ao]\s+(?:ultrassonografia|ultrassom|usg)|1[ªºao]\.?\s*(?:ultrassonografia|ultrassom|usg)/i;
    const current=/exame atual|(?:neste|nesse) exame|idade gestacional atual|\bhoje\b/i;
    valid=valid&&(isFirst?reference.test(s.evidence)&&!current.test(s.evidence):current.test(s.evidence)&&!reference.test(s.evidence));
   }
  }
  if(scope==="generalExam"&&(f?.kind==="choice"||f?.kind==="checkbox")){
   const normalize=(v:string)=>v.normalize("NFD").replace(/\p{M}/gu,"").toLocaleLowerCase("pt-BR");
   const label=f.kind==="checkbox"?"presente":f.choices?.[val]??"";
   valid=valid&&Boolean(label)&&normalize(s.evidence).includes(normalize(label));
  }
  if(scope==="generalExam"&&s.field==="datingUltrasoundDate")valid=valid&&/primeir[ao]\s+(?:ultrassonografia|ultrassom|usg)|1[ªºao]\.?\s*(?:ultrassonografia|ultrassom|usg)/i.test(s.evidence);
  if(valid){accepted.push({...s,value:val});seen.add(key);}else{warnings.push("Uma sugestão inválida, duplicada ou sem evidência explícita foi descartada.");}
 }
 return {suggestions:accepted,warnings:[...new Set(warnings)].slice(0,10)};
}
