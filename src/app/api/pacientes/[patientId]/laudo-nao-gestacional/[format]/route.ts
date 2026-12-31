import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { getPatientForOwner } from "@/lib/clinical/patient-service";
import { isOpenTestRegistration } from "@/lib/pilot-registration";
import { buildGeneralTestReport,generalExamSchema } from "@/lib/document/general-test-report";
import { assertExportOrigin,beginExportRequest,endExportRequest,readRequestBodyLimited } from "@/lib/document/export-security";
import { renderDemoPdf,isPdfBuffer } from "@/lib/document/export-pdf";
import { renderDemoDocx,isDocxBuffer } from "@/lib/document/export-docx";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const headers={"cache-control":"no-store, private","pragma":"no-cache"};
const schema=z.object({synthetic:z.literal(true),reviewed:z.literal(true),exam:generalExamSchema}).strict();
const fail=(error:string,status:number)=>NextResponse.json({error},{status,headers});
export async function POST(request:Request,{params}:{params:Promise<{patientId:string;format:string}>}){
 const session=await getSession();
 if(!session)return fail("Faça login.",401);
 if(!isOpenTestRegistration())return fail("Laudo de teste indisponível.",403);
 if(!assertExportOrigin(request))return fail("Origem inválida.",403);
 const {patientId,format}=await params;
 if(format!=="pdf"&&format!=="docx")return fail("Formato inválido.",400);
 const body=await readRequestBodyLimited(request,64_000);if(!body.ok)return fail("Dados maiores que o limite.",413);
 let parsed;try{parsed=schema.safeParse(JSON.parse(body.text));}catch{return fail("Dados inválidos.",400);}
 if(!parsed.success)return fail("Confira os dados fictícios, data, referência de idade gestacional, achados, conclusão e revisão.",400);
 const key="test-report:"+session.user.id;
 if(!beginExportRequest(key).ok)return fail("Aguarde um momento antes de repetir.",429);
 try{
  let patient;try{patient=await getPatientForOwner(patientId,session.user.id);}catch{return fail("Paciente não encontrada.",404);}
  if(!patient||patient.id!==patientId||patient.ownerUserId!==session.user.id)return fail("Paciente não encontrada.",404);
  const report=buildGeneralTestReport(patient,session.user.id,parsed.data.exam);
  const bytes=format==="pdf"?await renderDemoPdf(report):await renderDemoDocx(report);
  if(!(format==="pdf"?isPdfBuffer(bytes):isDocxBuffer(bytes)))return fail("Não foi possível gerar o documento.",500);
  return new NextResponse(Buffer.from(bytes),{status:200,headers:{...headers,"content-type":format==="pdf"?"application/pdf":"application/vnd.openxmlformats-officedocument.wordprocessingml.document","content-disposition":`attachment; filename="evolusg-laudo-sem-contexto-de-teste.${format}"`}});
 }catch{return fail("Não foi possível gerar o documento.",500);}
 finally{endExportRequest(key);}
}
export async function GET(){return fail("Método não permitido.",405);}
