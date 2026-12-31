import { redirect } from "next/navigation";
import { requireSession } from "@/lib/auth/session";
export const dynamic="force-dynamic";
export default async function LegacyExamPage({params}:{params:Promise<{patientId:string}>}){
 await requireSession();
 const {patientId}=await params;
 redirect(`/app/pacientes/${encodeURIComponent(patientId)}/exame-sem-contexto`);
}
