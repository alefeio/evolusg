import { NextResponse } from "next/server";
import { z } from "zod";
import { getSession } from "@/lib/auth/session";
import { isOpenTestRegistration } from "@/lib/pilot-registration";
import { assertExportOrigin, beginExportRequest, endExportRequest, readRequestBodyLimited } from "@/lib/document/export-security";
import { extractFields, transcribeAudio } from "@/lib/voice/gateway";
import { scopes } from "@/lib/voice/fields";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const requestSchema=z.discriminatedUnion("mode",[
 z.object({mode:z.literal("text"),scope:z.enum(scopes),synthetic:z.literal(true),text:z.string().trim().min(1).max(6000)}).strict(),
 z.object({mode:z.literal("audio"),scope:z.enum(scopes),synthetic:z.literal(true),audio:z.string().min(4).max(1_400_000).regex(/^[A-Za-z0-9+/]+={0,2}$/),mediaType:z.enum(["audio/webm","audio/mp4","audio/mpeg","audio/wav","audio/ogg","audio/x-m4a"])}).strict()
]);
function reply(data:unknown,status=200){return NextResponse.json(data,{status,headers:{"cache-control":"no-store, private"}});}
export async function POST(request:Request){
 const session=await getSession();if(!session)return reply({error:"Faça login para usar o assistente."},401);
 if(!isOpenTestRegistration()||process.env.EVOLUSG_VOICE_ENABLED!=="true")return reply({error:"Assistente temporariamente indisponível."},403);
 if(!assertExportOrigin(request))return reply({error:"Origem inválida."},403);
 const body=await readRequestBodyLimited(request,1_450_000);if(!body.ok)return reply({error:"Áudio ou texto maior que o limite."},413);
 let parsed;try{parsed=requestSchema.safeParse(JSON.parse(body.text));}catch{return reply({error:"Entrada inválida."},400);}
 if(!parsed.success)return reply({error:"Entrada inválida. Confirme o uso de dados fictícios."},400);
 const key="voice:"+session.user.id;
 if(!beginExportRequest(key).ok)return reply({error:"Aguarde um momento antes de repetir."},429);
 try{
  if(parsed.data.mode==="audio")return reply({transcript:await transcribeAudio(parsed.data.audio,parsed.data.mediaType)});
  return reply(await extractFields(parsed.data.scope,parsed.data.text));
 }catch(error){const message=error instanceof Error?error.message:"";const code=/^(GATEWAY_NOT_CONFIGURED|(?:TRANSCRIPTION|EXTRACTION)_HTTP_\d{3}|INVALID_MODEL_OUTPUT|TRANSCRIPTION_EMPTY)$/.test(message)?message:"VOICE_PROCESSING_FAILED";console.warn("voice_assistant",code);return reply({error:"Não foi possível processar com a IA. Tente novamente ou preencha manualmente."},503);}
 finally{endExportRequest(key);}
}
