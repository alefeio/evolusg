import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSession } from "@/lib/auth/session";
import { getPatientForOwner } from "@/lib/clinical/patient-service";
import { isOpenTestRegistration } from "@/lib/pilot-registration";
import { PageHeader } from "@/components/ui";
import { GeneralExamForm } from "@/components/clinical/general-exam-form";
import { normalizeProfessionalProfile } from "@/lib/professional/normalize";
export const dynamic="force-dynamic";
export default async function GeneralExamPage({params}:{params:Promise<{patientId:string}>}){
 const session=await requireSession();
 if(!isOpenTestRegistration())notFound();
 const {patientId}=await params;
 let patient;try{patient=await getPatientForOwner(patientId,session.user.id);}catch{notFound();}
 if(!patient)notFound();
 return <div className="space-y-6">
  <PageHeader title="Ultrassonografia não gestacional" description={`${patient.fullName} · Atendimento de teste sem vínculo obstétrico`}/>
  <Link href={`/app/pacientes/${patientId}`} className="text-sm font-semibold text-brand-blue-700">← Voltar para a paciente</Link>
  <GeneralExamForm patientId={patientId} patientName={patient.fullName} birthDate={patient.birthDate} profile={normalizeProfessionalProfile(session.user.id,{professionalName:"EvolUSG · laudo de teste"})}/>
 </div>;
}
