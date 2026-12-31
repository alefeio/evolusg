import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { getExamDraft } from "@/lib/clinical/exam-service";
import { isOpenTestRegistration } from "@/lib/pilot-registration";
import { buildTestReport } from "@/lib/document/exam-test-report";
import { MAX_TEST_CONCLUSION,withTestConclusion } from "@/lib/document/test-report-conclusion";
import { assertExportOrigin,beginExportRequest,endExportRequest,readRequestBodyLimited } from "@/lib/document/export-security";
import { renderDemoPdf,isPdfBuffer } from "@/lib/document/export-pdf";
import { renderDemoDocx,isDocxBuffer } from "@/lib/document/export-docx";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const headers={"cache-control":"no-store, private","pragma":"no-cache"};
const schema=z.object({synthetic:z.literal(true),revision:z.string().regex(/^[a-f0-9]{64}$/),conclusion:z.string().max(MAX_TEST_CONCLUSION).default("")}).strict();
const fail=(error:string,status:number)=>NextResponse.json({error},{status,headers});
export async function POST(request:Request,{params}:{params:Promise<{examId:string;format:string}>}){
 const session=await getSession();
 if(!session)return fail("Faça login para acessar o laudo.",401);
 if(!isOpenTestRegistration())return fail("Laudo de teste indisponível.",403);
 if(!assertExportOrigin(request))return fail("Origem inválida.",403);
 const {examId,format}=await params;
 if(format!=="pdf"&&format!=="docx")return fail("Formato inválido.",400);
 const body=await readRequestBodyLimited(request,16_384);
 if(!body.ok)return fail("Dados de exportação inválidos.",413);
 let parsed;try{parsed=schema.safeParse(JSON.parse(body.text));}catch{return fail("Dados inválidos.",400);}
 if(!parsed.success)return fail("Dados inválidos; utilize somente informações fictícias.",400);
 const key="test-report:"+session.user.id;
 if(!beginExportRequest(key).ok)return fail("Aguarde um momento antes de repetir.",429);
 try{
  let report;try{report=buildTestReport(await getExamDraft(examId,session.user.id),session.user.id);}catch{return fail("Exame não encontrado.",404);}
  if(report.revision!==parsed.data.revision)return fail("O exame foi alterado. Atualize a página para revisar os dados antes de exportar.",409);
  const content=withTestConclusion(report.content,parsed.data.conclusion);
  const bytes=format==="pdf"?await renderDemoPdf({profile:report.profile,content}):await renderDemoDocx({profile:report.profile,content});
  if(!(format==="pdf"?isPdfBuffer(bytes):isDocxBuffer(bytes)))return fail("Não foi possível gerar o documento.",500);
  return new NextResponse(Buffer.from(bytes),{status:200,headers:{...headers,"content-type":format==="pdf"?"application/pdf":"application/vnd.openxmlformats-officedocument.wordprocessingml.document","content-disposition":`attachment; filename="evolusg-laudo-de-teste.${format}"`}});
 }catch{return fail("Não foi possível gerar o documento.",500);}
 finally{endExportRequest(key);}
}
export async function GET(){return fail("Método não permitido.",405);}
