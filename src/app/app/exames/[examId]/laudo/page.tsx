import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSession } from "@/lib/auth/session";
import { getExamDraft } from "@/lib/clinical/exam-service";
import { isOpenTestRegistration } from "@/lib/pilot-registration";
import { buildTestReport } from "@/lib/document/exam-test-report";
import { TestReportReview } from "@/components/document/test-report-review";
import { PageHeader } from "@/components/ui";

export const dynamic="force-dynamic";
export default async function TestReportPage({params}:{params:Promise<{examId:string}>}){
 const session=await requireSession();
 if(!isOpenTestRegistration())notFound();
 const {examId}=await params;
 let report;
 let patientId:string;
 try{const exam=await getExamDraft(examId,session.user.id);patientId=exam.patientId;report=buildTestReport(exam,session.user.id);}
 catch{notFound();}
 return <div className="space-y-6">
  <PageHeader title="Revisar laudo de teste" description="Confira o documento a partir dos dados do exame salvo. O arquivo é exclusivamente para homologação com dados fictícios."/>
  <Link href={`/app/exames/${examId}`} className="text-sm font-semibold text-brand-blue-700">← Voltar e corrigir o exame</Link>
  <TestReportReview examId={examId} patientId={patientId} {...report}/>
 </div>;
}
