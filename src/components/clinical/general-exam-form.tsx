"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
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
 const [lastExported,setLastExported]=useState<string|null>(null);
 const [fieldErrors,setFieldErrors]=useState<Partial<Record<keyof GeneralExam,string>>>({});
 const hasUnexportedChanges=Object.values(values).some(value=>value.trim())&&JSON.stringify(values)!==lastExported;
 // This pilot intentionally stores no non-gestational draft. Warn before
 // browser navigation and ordinary in-app links can discard the entered text.
 // Never put examination text in browser storage.
 useEffect(()=>{
  if(!hasUnexportedChanges)return;
  function warnBeforeUnload(event:BeforeUnloadEvent){event.preventDefault();event.returnValue="";}
  function warnBeforeLink(event:MouseEvent){
   if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
   const link=event.target instanceof Element?event.target.closest("a[href]"):null;
   if(!(link instanceof HTMLAnchorElement)||link.hasAttribute("download")||(link.target&&link.target!=="_self"))return;
   const url=new URL(link.href,window.location.href);
   if(url.pathname===window.location.pathname&&url.search===window.location.search&&url.origin===window.location.origin)return;
   // Do not allow a router Link handler to discard the avulso when declined.
   if(!window.confirm("Este exame ainda não foi exportado e não é salvo no histórico. Deseja sair e perder o preenchimento?")){
    event.preventDefault();event.stopImmediatePropagation();
   }
  }
  window.addEventListener("beforeunload",warnBeforeUnload);
  document.addEventListener("click",warnBeforeLink,true);
  return ()=>{window.removeEventListener("beforeunload",warnBeforeUnload);document.removeEventListener("click",warnBeforeLink,true);};
 },[hasUnexportedChanges]);
 function change(key:keyof GeneralExam,value:string){setValues(old=>({...old,[key]:value}));setFieldErrors(old=>({...old,[key]:undefined}));setReviewed(false);setMessage("");}
 function apply(s:Suggestion){if(!Object.hasOwn(emptyGeneralExam,s.field))return false;change(s.field as keyof GeneralExam,s.value);return true;}
 function review(){
  const check=generalExamSchema.safeParse(values);
  if(!check.success){
   const issues=check.error.flatten().fieldErrors;
   const next:Partial<Record<keyof GeneralExam,string>>={};
   for(const key of Object.keys(emptyGeneralExam) as Array<keyof GeneralExam>){
    if(issues[key]?.length)next[key]=key==="examDate"?"Informe uma data válida.":key==="examType"?"Informe um nome com pelo menos dois caracteres.":"Revise o texto informado.";
   }
   setFieldErrors(next);setError("Confira os campos destacados antes de revisar.");return;
  }
  setValues(check.data);setFieldErrors({});setError("");setStage("review");
 }
 async function download(format:"pdf"|"docx"){
  if(!reviewed||pending)return;setPending(format);setError("");setMessage("");
  try{
   const res=await fetch(`/api/pacientes/${encodeURIComponent(patientId)}/laudo-nao-gestacional/${format}`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({synthetic:true,reviewed:true,exam:values})});
   if(!res.ok){const d=await res.json().catch(()=>null);throw new Error(d?.error||"Não foi possível gerar.");}
   const url=URL.createObjectURL(await res.blob());const a=document.createElement("a");a.href=url;a.download=`evolusg-laudo-nao-gestacional-de-teste.${format}`;document.body.appendChild(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1500);setLastExported(JSON.stringify(values));setStage("done");setMessage("Arquivo de teste gerado. Confira o download.");
  }catch(e){setError(e instanceof Error?e.message:"Não foi possível gerar.");}finally{setPending(null);}
 }
 return <div className="space-y-5">
  <Alert tone="warning">Apenas dados fictícios. Este exame avulso de homologação não é salvo no histórico; baixe o laudo antes de sair. Não possui validade clínica.</Alert>
  <AttendanceGuide stage={stage}/>
  {stage==="fill"?<Card><form className="space-y-5" onSubmit={e=>{e.preventDefault();review();}}>
   <VoiceAssist scope="generalExam" applyControlled={apply}/>
   <Field label="Tipo ou nome do exame" htmlFor="examType" error={fieldErrors.examType} hint="Ex.: ultrassonografia abdominal, transvaginal ou tireoide. Não é necessário cadastro de gestação.">
    <Input name="examType" id="examType" value={values.examType} onChange={e=>change("examType",e.target.value)} maxLength={120} invalid={Boolean(fieldErrors.examType)} required/>
   </Field>
   <Field label="Data do exame" htmlFor="examDate" error={fieldErrors.examDate}><Input invalid={Boolean(fieldErrors.examDate)} name="examDate" id="examDate" type="date" value={values.examDate} onChange={e=>change("examDate",e.target.value)} required/></Field>
   {textFields.map(([key,label])=><Field key={key} label={label} htmlFor={key} error={fieldErrors[key]}><textarea aria-invalid={Boolean(fieldErrors[key])} name={key} id={key} value={values[key]} onChange={e=>change(key,e.target.value)} maxLength={2000} rows={3} required={key==="findings"||key==="conclusion"} className="w-full rounded-lg border border-border bg-surface p-3 text-sm"/></Field>)}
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
