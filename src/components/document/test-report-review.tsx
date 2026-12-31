"use client";
import { useState } from "react";
import { Alert,Button,Card } from "@/components/ui";
import { DocumentPreview } from "./document-preview";
import type { DemoDocumentContent } from "@/lib/professional/fixtures";
import type { ProfessionalProfile } from "@/lib/professional/types";
import { MAX_TEST_CONCLUSION,withTestConclusion } from "@/lib/document/test-report-conclusion";
export function TestReportReview({examId,profile,content,revision}:{examId:string;profile:ProfessionalProfile;content:DemoDocumentContent;revision:string}){
 const [conclusion,setConclusion]=useState("");
 const [pending,setPending]=useState<"pdf"|"docx"|null>(null);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 async function download(format:"pdf"|"docx"){
  if(pending)return;
  setPending(format);setError("");setNotice("");
  try{
   const res=await fetch(`/api/exames/${encodeURIComponent(examId)}/laudo/${format}`,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({synthetic:true,revision,conclusion})});
   if(!res.ok){const data=await res.json().catch(()=>null);throw new Error(data?.error||"Não foi possível exportar.");}
   const url=URL.createObjectURL(await res.blob());
   const link=document.createElement("a");link.href=url;link.download=`evolusg-laudo-de-teste.${format}`;document.body.appendChild(link);link.click();link.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1500);
   setNotice("Arquivo de teste gerado. Confira o conteúdo baixado.");
  }catch(e){setError(e instanceof Error?e.message:"Não foi possível exportar.");}
  finally{setPending(null);}
 }
 return <div className="space-y-4">
  <Alert tone="warning">Use apenas informações inventadas. O documento não é um laudo clínico emitido, não tem assinatura médica e não deve ser entregue a pacientes.</Alert>
  <Card>
   <div className="space-y-3">
    <label htmlFor="testConclusion" className="block text-sm font-semibold">Observação de conclusão de teste (opcional)</label>
    <textarea id="testConclusion" className="w-full rounded-lg border border-border p-3 text-sm" value={conclusion} onChange={e=>setConclusion(e.target.value)} disabled={pending!==null} maxLength={MAX_TEST_CONCLUSION} rows={3} placeholder="Escreva uma conclusão fictícia para conferir como será exibida no documento."/>
    <p className="text-xs text-text-secondary">Apenas no arquivo e na prévia; não é salva no exame. A IA não cria diagnósticos.</p>
    <div className="flex flex-wrap gap-2"><Button type="button" pending={pending==="pdf"} disabled={pending!==null} onClick={()=>void download("pdf")}>Baixar PDF de teste</Button><Button type="button" variant="secondary" pending={pending==="docx"} disabled={pending!==null} onClick={()=>void download("docx")}>Baixar Word de teste</Button></div>
    {error?<Alert tone="error">{error}</Alert>:null}{notice?<Alert tone="success">{notice}</Alert>:null}
   </div>
  </Card>
  <DocumentPreview profile={profile} content={withTestConclusion(content,conclusion)}/>
 </div>;
}
