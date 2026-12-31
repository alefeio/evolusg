"use client";
import { useEffect, useId, useRef, useState } from "react";
import { Button, Alert } from "@/components/ui";
import { displayValue, fields, type Scope, type Suggestion } from "@/lib/voice/fields";
import { flushSync } from "react-dom";

const examples:Record<Scope,string>={
 patient:"Paciente Fictícia de Teste, nascimento 15 de março de 1995.",
 episode:"DUM 1 de janeiro de 2026. Gestações 2, parto 1, aborto 0. Primeira USG 1 de março de 2026, 8 semanas e 2 dias.",
 examDate:"Data do exame 20 de março de 2026.",
 exam:"DBP 70 milímetros, CC 260 milímetros, CA 240 milímetros, fêmur 52 milímetros. BCF 140 bpm. Placenta anterior, grau 1."
};

export function VoiceAssist({scope,applyControlled}:{scope:Scope;applyControlled?:(s:Suggestion)=>boolean}) {
 const root=useRef<HTMLDivElement>(null);
 const [text,setText]=useState("");
 const [suggestions,setSuggestions]=useState<Suggestion[]>([]);
 const [chosen,setChosen]=useState<number[]>([]);
 const [warnings,setWarnings]=useState<string[]>([]);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const [pending,setPending]=useState(false);
 const [synthetic,setSynthetic]=useState(false);
 const [recording,setRecording]=useState(false);
 const [open,setOpen]=useState(false);
 const recorder=useRef<MediaRecorder|null>(null);
 const stream=useRef<MediaStream|null>(null);
 const timer=useRef<number|null>(null);
 const id=useId();
 const alive=useRef(true);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;if(timer.current)window.clearTimeout(timer.current); if(recorder.current?.state==="recording") recorder.current.stop();stream.current?.getTracks().forEach(t=>t.stop());};},[]);
 function clearReview(){setSuggestions([]);setChosen([]);setWarnings([]);setNotice("");}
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
  if(!blob.size||blob.size>1_000_000){setError("Grave um áudio de até 30 segundos e 1 MB.");return;}
  const mediaType=blob.type.split(";")[0];
  if(!["audio/webm","audio/mp4","audio/mpeg","audio/wav","audio/ogg","audio/x-m4a"].includes(mediaType)){setError("Formato não suportado. Use o microfone ou áudio MP3, WAV, WebM, OGG ou M4A.");return;}
  const encoded=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(",")[1]);reader.onerror=reject;reader.readAsDataURL(blob)});
  const data=await call({mode:"audio",audio:encoded,mediaType});
  if(data?.transcript){setText(data.transcript);setNotice("Áudio transcrito. Confira os números e unidades no texto antes de interpretar.");}
 }
 async function start(){
  if(!synthetic){setError("Confirme que usará somente dados fictícios.");return;}
  if(!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder==="undefined"){setError("Microfone indisponível. Use texto ou envie um áudio curto.");return;}
  try{
   setError("");clearReview();setPending(true);
   const s=await navigator.mediaDevices.getUserMedia({audio:true});stream.current=s;
   const mime=["audio/webm;codecs=opus","audio/mp4","audio/ogg;codecs=opus"].find(x=>MediaRecorder.isTypeSupported(x));
   const mr=new MediaRecorder(s,mime?{mimeType:mime,audioBitsPerSecond:32000}:{audioBitsPerSecond:32000});
   recorder.current=mr;
   const chunks:Blob[]=[];mr.ondataavailable=(e)=>{if(e.data.size)chunks.push(e.data);};
   mr.onstop=()=>{if(timer.current)window.clearTimeout(timer.current);s.getTracks().forEach(t=>t.stop());stream.current=null;setRecording(false);if(alive.current)void transcribe(new Blob(chunks,{type:mr.mimeType.split(";")[0]})).catch(()=>setError("Não foi possível ler o áudio."));};
   mr.onerror=()=>{if(timer.current)window.clearTimeout(timer.current);s.getTracks().forEach(t=>t.stop());setRecording(false);setError("Erro no microfone. Use texto ou envie um áudio.");};
   mr.start();setRecording(true);timer.current=window.setTimeout(()=>{if(mr.state==="recording")mr.stop()},30000);
  }catch{stream.current?.getTracks().forEach(t=>t.stop());setError("Não consegui acessar o microfone. Confira a permissão do navegador.");}finally{setPending(false);}
 }
 function apply(){
  const form=root.current?.closest("form");if(!form)return;
  const selected=suggestions.filter((_,i)=>chosen.includes(i));
  const order=(s:Suggestion)=>["lie","amnioticMethod","ductusVenosusPi"].includes(s.field)?0:1;
  const failed:string[]=[];
  let applied=0;
  // Controlled state is updated first, revealing conditional inputs before writing.
  for(const s of [...selected].sort((a,b)=>order(a)-order(b))){
   if(!fields[scope][s.field])continue;
   let handled=false;
   if(applyControlled)flushSync(()=>{handled=applyControlled(s);});
   if(handled){applied++;continue;}
   const elements=Array.from(form.elements).filter((el):el is HTMLInputElement|HTMLSelectElement|HTMLTextAreaElement=>(el instanceof HTMLInputElement||el instanceof HTMLSelectElement||el instanceof HTMLTextAreaElement)&&el.name===s.field&&!(el instanceof HTMLInputElement&&el.type==="hidden"));
   const el=elements.find(e=>!(e instanceof HTMLInputElement&&e.type==="checkbox")||e.value===s.value);
   if(!el){failed.push(fields[scope][s.field].label);continue;}
   if(el instanceof HTMLInputElement&&el.type==="checkbox"){el.checked=true;}
   else if(el instanceof HTMLSelectElement){if(!Array.from(el.options).some(o=>o.value===s.value)){failed.push(fields[scope][s.field].label);continue;}el.value=s.value;}
   else{el.value=s.value;}
   el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}));el.classList.add("ring-2","ring-amber-400");
   applied++;
  }
  setNotice(applied+" campo(s) preenchido(s). Confira no formulário e salve manualmente."+ (failed.length?" Campos não aplicados: "+failed.join(", "):""));
  setSuggestions([]);setChosen([]);setText("");
 }
 return <div ref={root} className="rounded-xl border border-brand-blue-600/30 bg-surface-soft p-4 sm:p-5 space-y-4">
  <button type="button" onClick={()=>setOpen(v=>!v)} disabled={recording||pending} aria-expanded={open} className="w-full text-left flex items-center justify-between gap-3">
   <span><span className="text-sm font-semibold text-brand-navy-800 block">Assistente de exame por voz e texto</span><span className="text-xs text-text-secondary">Dite informações e revise os campos sugeridos.</span></span><span aria-hidden className="text-xl">{open?"−":"🎙"}</span>
  </button>
  {open?<div className="space-y-3">
   <Alert tone="warning">Somente teste fictício. O áudio e o texto ditado serão processados pelo serviço de IA; não informe dados de pacientes reais. Nada é salvo automaticamente.</Alert>
   <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={synthetic} onChange={e=>{setSynthetic(e.target.checked);clearReview();}} disabled={recording||pending}/> Confirmo que os dados são fictícios.</label>
   <div className="flex flex-wrap items-center gap-2">
    <Button variant={recording?"danger":"secondary"} type="button" disabled={pending||!synthetic} onClick={()=>recording?recorder.current?.stop():void start()}>{recording?"■ Parar gravação":"🎙 Gravar áudio (até 30 s)"}</Button>
    <label className="text-sm font-semibold text-brand-navy-800">Enviar áudio <input aria-label="Enviar áudio curto" className="block text-xs max-w-full" type="file" accept="audio/*" disabled={!synthetic||pending||recording} onChange={e=>{const f=e.target.files?.[0];e.target.value="";if(f)void transcribe(f).catch(()=>setError("Não foi possível ler o arquivo."));}} /></label>
   </div>
   <label htmlFor={id} className="block text-sm font-semibold">Ditado ou texto transcrito</label>
   <textarea id={id} value={text} onChange={e=>{setText(e.target.value);clearReview();}} rows={4} maxLength={6000} disabled={pending||recording} placeholder={examples[scope]} className="min-h-24 w-full rounded-lg border border-border bg-surface p-3 text-sm" />
   <div className="flex flex-wrap gap-2"><Button type="button" pending={pending} disabled={!synthetic||!text.trim()||recording} onClick={async()=>{const d=await call({mode:"text",text});if(d){setSuggestions(d.suggestions||[]);setChosen((d.suggestions||[]).map((_:Suggestion,i:number)=>i));setWarnings(d.warnings||[]);if(!d.suggestions?.length)setNotice("Nenhum campo reconhecido. Dite o nome do campo e o valor.");}}}>Interpretar e sugerir campos</Button><Button variant="secondary" type="button" disabled={pending||recording} onClick={()=>{setText(examples[scope]);clearReview();}}>Usar exemplo fictício</Button></div>
   {error?<Alert>{error}</Alert>:null}{notice?<Alert tone="info">{notice}</Alert>:null}
   {warnings.length?<div className="text-sm text-text-secondary">{warnings.map((w,i)=><p key={i}>• {w}</p>)}</div>:null}
   {suggestions.length>0?<div className="space-y-2 rounded-lg bg-surface p-3 border border-border"><h3 className="font-semibold text-sm">Revise antes de aplicar</h3><p className="text-xs text-text-secondary">Desmarque valores imprecisos. As sugestões selecionadas substituem os campos correspondentes.</p>{suggestions.map((s,i)=><label key={i} className="flex gap-2 border-b border-border py-2 text-sm"><input type="checkbox" checked={chosen.includes(i)} onChange={e=>setChosen(old=>e.target.checked?[...old,i]:old.filter(x=>x!==i))}/><span><strong>{fields[scope][s.field]?.label}: {displayValue(scope,s)}</strong><span className="block text-xs text-text-secondary">Trecho: “{s.evidence}”</span></span></label>)}<Button type="button" disabled={!chosen.length} onClick={apply}>Aplicar {chosen.length} selecionado(s) ao formulário</Button></div>:null}
  </div>:null}
 </div>;
}
