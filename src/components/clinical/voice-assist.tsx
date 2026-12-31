"use client";
import { useEffect, useId, useRef, useState } from "react";
import { Button, Alert } from "@/components/ui";
import { fields, type Scope, type Suggestion } from "@/lib/voice/fields";
import { flushSync } from "react-dom";
import { AUDIO_STOP_THRESHOLD, MAX_AUDIO_BYTES, MAX_DICTATION_TEXT } from "@/lib/voice/limits";

const examples:Record<Scope,string>={
 patient:"Paciente Fictícia de Teste, nascimento 15 de março de 1995.",
 episode:"DUM 1 de janeiro de 2026. Gestações 2, parto 1, aborto 0. Primeira USG 1 de março de 2026, 8 semanas e 2 dias.",
 examDate:"Data do exame 20 de março de 2026.",
 generalExam:"Exame: Ultrassonografia abdominal. Data do exame 20 de março de 2026. Indicação: avaliação fictícia. Técnica: descrição fictícia da técnica. Achados: descrição fictícia do médico. Conclusão: exemplo inventado para homologação.",
 report:"Conclusão: exemplo fictício ditado pelo médico para conferir o documento.",
 exam:"DBP 70 milímetros, CC 260 milímetros, CA 240 milímetros, fêmur 52 milímetros. BCF 140 bpm. Placenta anterior, grau 1."
};

export function VoiceAssist({scope,applyControlled}:{scope:Scope;applyControlled?:(s:Suggestion)=>boolean}) {
 const root=useRef<HTMLDivElement>(null);
 const [text,setText]=useState("");
 const [warnings,setWarnings]=useState<string[]>([]);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const [pending,setPending]=useState(false);
 const [synthetic,setSynthetic]=useState(false);
 const [recording,setRecording]=useState(false);
 const [open,setOpen]=useState(false);
 const recorder=useRef<MediaRecorder|null>(null);
 const stream=useRef<MediaStream|null>(null);
 const id=useId();
 const alive=useRef(true);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;if(recorder.current?.state==="recording") recorder.current.stop();stream.current?.getTracks().forEach(t=>t.stop());};},[]);
 function clearReview(){setWarnings([]);setNotice("");}
 async function call(input:Record<string,unknown>){
  setPending(true);setError("");clearReview();
  try{
   const res=await fetch("/api/voice",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({scope,synthetic,...input})});
   const data=await res.json();if(!res.ok)throw new Error(data.error||"Falha no processamento.");
   return data;
  }catch(e){setError(e instanceof Error?e.message:"Não foi possível processar.");return null;}
  finally{setPending(false);}
 }
 async function transcribe(blob:Blob){
  if(!alive.current)return;
  if(!blob.size){setError("O áudio está vazio. Tente gravar novamente.");return;}
  if(blob.size>MAX_AUDIO_BYTES){setError("O arquivo excede 3 MB. Use um áudio comprimido ou divida-o em partes.");return;}
  const mediaType=blob.type.split(";")[0];
  if(!["audio/webm","audio/mp4","audio/mpeg","audio/wav","audio/ogg","audio/x-m4a"].includes(mediaType)){setError("Formato não suportado. Use o microfone ou áudio MP3, WAV, WebM, OGG ou M4A.");return;}
  setPending(true);setError("");
  const encoded=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(",")[1]);reader.onerror=reject;reader.readAsDataURL(blob)});
  const data=await call({mode:"audio",audio:encoded,mediaType});
  if(alive.current&&data?.transcript){setText(data.transcript);setNotice("Áudio transcrito. Confira o texto e clique em Preencher formulário.");return true;}
  return false;
 }
 async function start(){
  if(!synthetic){setError("Confirme que usará somente dados fictícios.");return;}
  if(!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder==="undefined"){setError("Microfone indisponível. Use texto ou envie um arquivo de áudio.");return;}
  try{
   setError("");clearReview();setPending(true);
   const s=await navigator.mediaDevices.getUserMedia({audio:true});
   if(!alive.current){s.getTracks().forEach(t=>t.stop());return;}
   stream.current=s;
   const mime=["audio/webm;codecs=opus","audio/mp4","audio/ogg;codecs=opus"].find(x=>MediaRecorder.isTypeSupported(x));
   const mr=new MediaRecorder(s,mime?{mimeType:mime,audioBitsPerSecond:32000}:{audioBitsPerSecond:32000});
   recorder.current=mr;
   const chunks:Blob[]=[];
   let bytes=0, reachedLimit=false, failed=false;
   mr.ondataavailable=(e)=>{
    if(e.data.size){chunks.push(e.data);bytes+=e.data.size;}
    // Do not stop based on elapsed time. Stop only near the upload-size ceiling
    // so that a long recording is not discarded after the physician finishes.
    if(bytes>=AUDIO_STOP_THRESHOLD&&mr.state==="recording"){reachedLimit=true;mr.stop();}
   };
   mr.onstop=()=>{
    s.getTracks().forEach(t=>t.stop());stream.current=null;recorder.current=null;
    if(!alive.current)return;
    setRecording(false);
    if(!failed)void transcribe(new Blob(chunks,{type:mr.mimeType.split(";")[0]}))
      .then((ok)=>{if(ok&&reachedLimit&&alive.current)setNotice(old=>old+" A gravação atingiu o limite de tamanho; você pode continuar com outro ditado.");})
      .catch(()=>{setPending(false);setError("Não foi possível ler o áudio.");});
   };
   mr.onerror=()=>{failed=true;s.getTracks().forEach(t=>t.stop());if(alive.current){setRecording(false);setPending(false);setError("Erro no microfone. Use texto ou envie um áudio.");}};
   mr.start(1000);setRecording(true);
  }catch{stream.current?.getTracks().forEach(t=>t.stop());setError("Não consegui acessar o microfone. Confira a permissão do navegador.");}finally{setPending(false);}
 }
 function apply(selected:Suggestion[]){
  if(!alive.current)return;
  const form=root.current?.closest("form");if(!form)return;
  const order=(s:Suggestion)=>["lie","amnioticMethod","ductusVenosusPi"].includes(s.field)?0:1;
  const failed:string[]=[];
  let applied=0;
  // Controlled state is updated first, revealing conditional inputs before writing.
  for(const s of [...selected].sort((a,b)=>order(a)-order(b))){
   if(!fields[scope][s.field])continue;
   let handled=false;
   if(applyControlled)flushSync(()=>{handled=applyControlled(s);});
   const elements=Array.from(form.elements).filter((el):el is HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement=>(el instanceof HTMLInputElement||el instanceof HTMLSelectElement||el instanceof HTMLTextAreaElement)&&el.name===s.field&&!(el instanceof HTMLInputElement&&el.type==="hidden"));
   const el=elements.find(e=>!(e instanceof HTMLInputElement&&e.type==="checkbox")||e.value===s.value);
   if(handled){el?.classList.add("ring-2","ring-amber-400");applied++;continue;}
   if(!el){failed.push(fields[scope][s.field].label);continue;}
   if(el instanceof HTMLInputElement&&el.type==="checkbox"){el.checked=true;}
   else if(el instanceof HTMLSelectElement){if(!Array.from(el.options).some(o=>o.value===s.value)){failed.push(fields[scope][s.field].label);continue;}el.value=s.value;}
   else{el.value=s.value;}
   el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}));el.classList.add("ring-2","ring-amber-400");
   applied++;
  }
  setNotice(applied+" campo(s) preenchido(s). Confira no formulário e salve manualmente."+ (failed.length?" Campos não aplicados: "+failed.join(", "):""));

 }
 return <div ref={root} className="rounded-xl border border-brand-blue-600/30 bg-surface-soft p-4 sm:p-5 space-y-4">
  <button type="button" onClick={()=>setOpen(v=>!v)} disabled={recording||pending} aria-expanded={open} className="w-full text-left flex items-center justify-between gap-3">
   <span><span className="text-sm font-semibold text-brand-navy-800 block">Assistente de exame por voz e texto</span><span className="text-xs text-text-secondary">Dite informações, confira o texto e preencha o formulário.</span></span><span aria-hidden className="text-xl">{open?"−":"🎙"}</span>
  </button>
  {open?<div className="space-y-3">
   <Alert tone="warning">Somente teste fictício. O áudio e o texto ditado serão processados pelo serviço de IA; não informe dados de pacientes reais. Nada é salvo automaticamente.</Alert>
   <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={synthetic} onChange={e=>{setSynthetic(e.target.checked);clearReview();}} disabled={recording||pending}/> Confirmo que os dados são fictícios.</label>
   <div className="flex flex-wrap items-center gap-2">
    <Button variant={recording?"danger":"secondary"} type="button" disabled={pending||!synthetic} onClick={()=>recording?recorder.current?.stop():void start()}>{recording?"■ Parar gravação":"🎙 Gravar áudio"}</Button>
    <label className="text-sm font-semibold text-brand-navy-800">Enviar áudio <input aria-label="Enviar arquivo de áudio" className="block text-xs max-w-full" type="file" accept="audio/*" disabled={!synthetic||pending||recording} onChange={e=>{const f=e.target.files?.[0];e.target.value="";if(f)void transcribe(f).catch(()=>{setPending(false);setError("Não foi possível ler o arquivo.");});}} /></label>
   </div>
   <p className="text-xs text-text-secondary">Sem limite fixo de segundos. A gravação termina quando você parar ou alcançar o limite técnico de 3 MB.</p>
   <label htmlFor={id} className="block text-sm font-semibold">Ditado ou texto transcrito</label>
   <textarea id={id} value={text} onChange={e=>{setText(e.target.value);clearReview();}} rows={4} maxLength={MAX_DICTATION_TEXT} disabled={pending||recording} placeholder={examples[scope]} className="min-h-24 w-full rounded-lg border border-border bg-surface p-3 text-sm" />
   <p className="text-xs text-text-secondary">Confira os números e unidades aqui. Os campos identificados serão preenchidos ou substituídos; nada será salvo automaticamente.</p>
   <div className="flex flex-wrap gap-2"><Button type="button" pending={pending} disabled={pending||!synthetic||!text.trim()||recording} onClick={async()=>{const d=await call({mode:"text",text});if(d&&alive.current){setWarnings(d.warnings||[]);if(d.suggestions?.length)apply(d.suggestions);else setNotice("Nenhum campo reconhecido. Dite o nome do campo e o valor.");}}}>Preencher formulário</Button><Button variant="secondary" type="button" disabled={pending||recording} onClick={()=>{setText(examples[scope]);clearReview();}}>Usar exemplo fictício</Button></div>
   {error?<Alert>{error}</Alert>:null}{notice?<Alert tone="info">{notice}</Alert>:null}
   {warnings.length?<div className="text-sm text-text-secondary">{warnings.map((w,i)=><p key={i}>• {w}</p>)}</div>:null}
  </div>:null}
 </div>;
}
