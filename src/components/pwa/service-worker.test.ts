import { describe,expect,it,vi } from "vitest";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { join } from "node:path";

const ORIGIN="https://evolusg.example";
type FetchRequest={method:string;url:string;mode:string;destination:string};
type TestEvent={request:FetchRequest;respondWith:(response:Promise<Response>)=>void};
const source=readFileSync(join(process.cwd(),"public/sw.js"),"utf8");
function setup(fetch=vi.fn(async()=>new Response("private placeholder",{headers:{"cache-control":"private, no-store"}}))){
 const listeners=new Map<string,(event:TestEvent)=>void>();
 const self={location:{origin:ORIGIN},addEventListener:(name:string,handler:(event:TestEvent)=>void)=>listeners.set(name,handler)};
 // Deliberately no CacheStorage, IndexedDB, BackgroundSync, claim, skipWaiting.
 runInNewContext(source,{self,URL,Response,fetch});
 function dispatch(path:string,opts:Partial<FetchRequest>={}){
  const request={method:"GET",url:new URL(path,ORIGIN).href,mode:"navigate",destination:"document",...opts};
  let response:Promise<Response>|undefined;
  listeners.get("fetch")?.({request,respondWith(result){response=result;}});
  return {request,response};
 }
 return {listeners,fetch,dispatch};
}

describe("PWA network-only privacy",()=>{
 it("uses fresh network for protected document navigation and never installs a cache or forced reload",async()=>{
  const {listeners,fetch,dispatch}=setup();
  expect([...listeners.keys()]).toEqual(["fetch"]);
  const {request,response}=dispatch("/app/pacientes/synthetic-patient");
  expect((await response)?.status).toBe(200);
  expect(fetch).toHaveBeenCalledWith(request,{cache:"no-store"});
 });
 it("returns only a generic no-store offline screen, without the requested patient's identity",async()=>{
  const {dispatch}=setup(vi.fn(async()=>{throw new Error("offline")}));
  const {response}=dispatch("/app/pacientes/synthetic-patient-name-id");
  const result=await response;
  expect(result?.status).toBe(503);expect(result?.headers.get("cache-control")).toContain("no-store");
  const html=await result?.text();expect(html).toContain("Sem conexão");expect(html).not.toContain("synthetic-patient-name-id");
  expect(html).not.toMatch(/session|token|laudo [a-f0-9]{6,}/i);
 });
 it("does not intercept auth, any API/AI/downloads, uploads, Next data, forms or cross-origin traffic",()=>{
  const {dispatch,fetch}=setup();
  const cases:[string,Partial<FetchRequest>][]=[
   ["/entrar",{}],["/cadastro",{}],["/redefinir-senha",{}],["/reset-password/token",{}],
   ["/api/auth/session",{}],["/api/voice",{method:"POST"}],["/api/exames/fake/laudo/pdf",{}],
   ["/api/pacientes/fake/laudo-sem-contexto/docx",{method:"POST"}],["/_next/static/chunk.js",{mode:"cors",destination:"script"}],
   ["/app/pacientes/novo",{method:"POST"}],["/app/pacientes/fake",{mode:"cors",destination:""}],
   ["https://other.example/app",{}],
  ];
  for(const [path,options] of cases)expect(dispatch(path,options).response).toBeUndefined();
  expect(fetch).not.toHaveBeenCalled();
 });
});
