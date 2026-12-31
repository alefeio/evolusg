"use client";
import Link from "next/link";
import { useState } from "react";
import { Alert,Button,Card,Field,Input } from "@/components/ui";
import { AttendanceGuide, type AttendanceStage } from "./attendance-guide";
import { VoiceAssist } from "./voice-assist";
import { DocumentPreview } from "@/components/document/document-preview";
import { emptyGeneralExam,generalExamSchema,generalReportContent,type GeneralExam } from "@/lib/document/general-test-report";
import type { ProfessionalProfile } from "@/lib/professional/types";
import type { Suggestion } from "@/lib/voice/fields";
const textFields = [
 ["indication","Indicação clínica (opcional)"],["technique","Técnica (opcional)"],["findings","Achados do exame"],["conclusion","Conclusão do médico"]
] as const;
export function GeneralExamForm({patientId,patientName,birthDate,profile}:{patientId:string;patientName:string;birthDate:Date|null;profile:ProfessionalProfile}){
 const [values,setValues]=useState<GeneralExam>(emptyGeneralExam);
 const [stage,setStage]=useState<AttendanceStage>("fill");
 const [pending,setPending]=useState<"pdf"|"docx"|null>(null);
 const [error,setError]=useState("");
 const [message,setMessage]=useState("");
 const [reviewed,setReviewed]=useState(false);
 function change(key:keyof GeneralExam,value:string){setValues(old=>({...old,[key]:value}));setReviewed(false);setMessage("");}
 function apply(s:Suggestion){if(!Object.hasOwn(emptyGeneralExam,s.field))return false;change(s.field as keyof GeneralExam,s.value);return true;}
 function review(){const check=generalExamSchema.safeParse(values);if(!check.success){setError("Preencha o nome, a data, os achados e a conclusão do exame.");return;}setValues(check.data);setError("");setStage("review");}
 async function download(format:"pdf"|"docx"){
  if(!reviewed||pending)return;setPending(format);setError("");setMessage("");
  try{
   const res=await fetch(`/api/pacientes/${encodeURIComponent(patientId)}/laudo-nao-gestacional/${format}`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({synthetic:true,reviewed:true,exam:values})});
   if(!res.ok){const d=await res.json().catch(()=>null);throw new Error(d?.error||"Não foi possível gerar.");}
   const url=URL.createObjectURL(await res.blob());const a=document.createElement("a");a.href=url;a.download=`evolusg-laudo-nao-gestacional-de-teste.${format}`;document.body.appendChild(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1500);setStage("done");setMessage("Arquivo de teste gerado. Confira o download.");
  }catch(e){setError(e instanceof Error?e.message:"Não foi possível gerar.");}finally{setPending(null);}
 }
 return <div className="space-y-5">
  <Alert tone="warning">Apenas dados fictícios. Este exame avulso de homologação não é salvo no histórico; baixe o laudo antes de sair. Não possui validade clínica.</Alert>
  <AttendanceGuide stage={stage}/>
  {stage==="fill"?<Card><form className="space-y-5" onSubmit={e=>{e.preventDefault();review();}}>
   <VoiceAssist scope="generalExam" applyControlled={apply}/>
   <Field label="Tipo ou nome do exame" htmlFor="examType" hint="Ex.: ultrassonografia abdominal, transvaginal ou tireoide. Não é necessário cadastro de gestação.">
    <Input name="examType" id="examType" value={values.examType} onChange={e=>change("examType",e.target.value)} maxLength={120} required/>
   </Field>
   <Field label="Data do exame" htmlFor="examDate"><Input name="examDate" id="examDate" type="date" value={values.examDate} onChange={e=>change("examDate",e.target.value)} required/></Field>
   {textFields.map(([key,label])=><Field key={key} label={label} htmlFor={key}><textarea name={key} id={key} value={values[key]} onChange={e=>change(key,e.target.value)} maxLength={2000} rows={3} required={key==="findings"||key==="conclusion"} className="w-full rounded-lg border border-border bg-surface p-3 text-sm"/></Field>)}
   {error?<Alert>{error}</Alert>:null}<Button type="submit">Revisar laudo de teste</Button>
  </form></Card>:<>
   <Card><div className="space-y-4">
    <h2 className="text-lg font-semibold">Revisão e geração do laudo</h2>
    <label className="flex gap-2 items-center text-sm"><input type="checkbox" checked={reviewed} disabled={pending!==null} onChange={e=>{setReviewed(e.target.checked);setStage(e.target.checked?"export":"review");}}/> Conferi o texto e confirmo que os dados são fictícios.</label>
    <div className="flex flex-wrap gap-2">
     <Button type="button" disabled={!reviewed||pending!==null} pending={pending==="pdf"} onClick={()=>void download("pdf")}>Gerar PDF de teste</Button>
     <Button variant="secondary" type="button" disabled={!reviewed||pending!==null} pending={pending==="docx"} onClick={()=>void download("docx")}>Gerar Word de teste</Button>
     <Button variant="secondary" type="button" disabled={pending!==null} onClick={()=>{setStage("fill");setReviewed(false);setMessage("");}}>Corrigir dados</Button>
    </div>
    {error?<Alert>{error}</Alert>:null}{message?<Alert tone="success">{message}</Alert>:null}
    {stage==="done"?<Link className="inline-flex rounded-lg bg-brand-blue-700 px-4 py-3 text-sm font-semibold text-white" href={`/app/pacientes/${patientId}`}>Encerrar teste e voltar à paciente</Link>:null}
   </div></Card>
   <DocumentPreview profile={profile} content={generalReportContent({fullName:patientName,birthDate},values)}/>
  </>}
 </div>;
}
