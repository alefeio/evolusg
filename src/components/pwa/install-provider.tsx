"use client";

import { createContext, useContext, useEffect, useId, useState, useSyncExternalStore, type ReactNode } from "react";
import { Button, cn } from "@/components/ui";

interface InstallEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{outcome:"accepted"|"dismissed";platform:string}>;
}

type InstallContextValue = {
  promptEvent:InstallEvent|null;
  setPromptEvent:(event:InstallEvent|null)=>void;
  installed:boolean;
  updateAvailable:boolean;
};
const InstallContext=createContext<InstallContextValue|null>(null);
function displayStandalone() {
  return typeof window!=="undefined"&&(window.matchMedia("(display-mode: standalone)").matches||
    Boolean((navigator as Navigator&{standalone?:boolean}).standalone));
}
function subscribeStandalone(callback:()=>void){
  const media=window.matchMedia("(display-mode: standalone)");
  media.addEventListener("change",callback);
  return ()=>media.removeEventListener("change",callback);
}
function serverStandalone(){return false;}

export function PwaInstallProvider({children}:{children:ReactNode}){
  const [promptEvent,setPromptEvent]=useState<InstallEvent|null>(null);
  const [installedHere,setInstalledHere]=useState(false);
  const [updateAvailable,setUpdateAvailable]=useState(false);
  const standalone=useSyncExternalStore(subscribeStandalone,displayStandalone,serverStandalone);
  useEffect(()=>{
    let active=true;
    let cleanup:()=>void=()=>{};
    const before=(event:Event)=>{event.preventDefault();setPromptEvent(event as InstallEvent);};
    const installed=()=>{setInstalledHere(true);setPromptEvent(null);};
    window.addEventListener("beforeinstallprompt",before);
    window.addEventListener("appinstalled",installed);

    if(window.isSecureContext&&"serviceWorker" in navigator){
      navigator.serviceWorker.register("/sw.js",{scope:"/",updateViaCache:"none"}).then(registration=>{
        if(!active)return;
        const watchers=new Map<ServiceWorker,()=>void>();
        const notice=()=>{if(active&&registration.waiting&&navigator.serviceWorker.controller)setUpdateAvailable(true);};
        const watch=()=>{
          const worker=registration.installing;
          if(!worker||watchers.has(worker))return;
          const state=()=>{if(worker.state==="installed"&&navigator.serviceWorker.controller&&active)setUpdateAvailable(true);};
          worker.addEventListener("statechange",state);watchers.set(worker,state);
        };
        registration.addEventListener("updatefound",watch);watch();notice();
        // Check only for an update; do not tell the worker to skip waiting.
        void registration.update().catch(()=>undefined);
        cleanup=()=>{registration.removeEventListener("updatefound",watch);for(const [worker,handler] of watchers)worker.removeEventListener("statechange",handler);};
      }).catch(()=>undefined); // Browser installation fallback remains usable.
    }
    return ()=>{active=false;cleanup();window.removeEventListener("beforeinstallprompt",before);window.removeEventListener("appinstalled",installed);};
  },[]);
  return <InstallContext.Provider value={{promptEvent,setPromptEvent,installed:standalone||installedHere,updateAvailable}}>{children}</InstallContext.Provider>;
}

export function PwaInstallButton({dark=false,className}:{dark?:boolean;className?:string}){
  const context=useContext(InstallContext);
  const [help,setHelp]=useState(false);
  const [busy,setBusy]=useState(false);
  const [notice,setNotice]=useState("");
  const helpId=useId();
  if(!context||context.installed)return null;
  async function install(){
    if(!context||busy)return;
    const event=context.promptEvent;
    if(!event){setHelp(value=>!value);return;}
    setBusy(true);setNotice("");context.setPromptEvent(null);
    try{
      await event.prompt();
      const choice=await event.userChoice;
      if(choice.outcome==="accepted"){setNotice("Instalação solicitada. Procure o ícone EvolUSG no seu dispositivo.");setHelp(false);}
      else setHelp(true);
    }catch{setHelp(true);}
    finally{setBusy(false);}
  }
  return <div className={cn("space-y-2",className)}>
    <Button variant={dark?"ghost":"secondary"} className={cn("w-full justify-start gap-2",dark&&"text-white/80 hover:text-white")} type="button" pending={busy} aria-controls={helpId} aria-expanded={help} onClick={()=>void install()}>
      <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4"/></svg>
      Instalar EvolUSG
    </Button>
    {help?<div id={helpId} className={cn("rounded-lg border p-3 text-xs space-y-2 text-left",dark?"border-white/20 bg-white/10 text-white":"border-border bg-surface-soft text-text-primary")} role="region" aria-label="Como instalar o EvolUSG">
      <p className="font-semibold">Adicione o EvolUSG ao seu dispositivo.</p>
      <p><strong>Android (Chrome):</strong> menu ⋮ → Instalar app ou Adicionar à tela inicial.</p>
      <p><strong>Computador (Chrome/Edge):</strong> ícone de instalação na barra de endereço ou menu → Instalar aplicativo.</p>
      <p><strong>iPhone/iPad (Safari):</strong> Compartilhar → Adicionar à Tela de Início → Adicionar.</p>
      <p>Não precisa reinstalar para receber atualizações. O aplicativo precisa de conexão; os dados clínicos não ficam disponíveis offline.</p>
    </div>:null}
    {notice?<p role="status" className="text-xs">{notice}</p>:null}
  </div>;
}

export function PwaUpdateNotice(){
  const context=useContext(InstallContext);
  if(!context?.updateAvailable)return null;
  return <div role="status" className="mb-4 rounded-lg border border-border bg-surface-soft px-3 py-2 text-xs text-text-secondary">
    Atualização disponível. Salve seu atendimento e feche todas as janelas do EvolUSG quando terminar para abrir a nova versão. Não é necessário reinstalar.
  </div>;
}
