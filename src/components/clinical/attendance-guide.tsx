import { Card } from "@/components/ui";
export type AttendanceStage="fill"|"review"|"export"|"done";
const steps=[{id:"fill",label:"Preencher exame",detail:"Registre os dados, manualmente ou por voz."},{id:"review",label:"Revisar laudo",detail:"Confira os achados e dite ou escreva a conclusão."},{id:"export",label:"Gerar documento",detail:"Revise a prévia e gere o PDF ou Word de teste."},{id:"done",label:"Encerrar atendimento",detail:"Confirme o arquivo e volte à ficha da paciente."}] as const;
export function AttendanceGuide({stage,notice}:{stage:AttendanceStage;notice?:string}){
 const current=steps.findIndex(step=>step.id===stage);
 return <Card className="border-brand-blue-600/25 bg-surface-soft">
  <p className="text-xs uppercase tracking-widest font-semibold text-brand-blue-700">Assistente de atendimento</p>
  <h2 className="mt-1 text-lg font-semibold">{steps[current].label}</h2>
  <p className="mt-1 text-sm text-text-secondary">{notice||steps[current].detail}</p>
  <ol className="mt-4 grid gap-2 sm:grid-cols-4" aria-label="Etapas do atendimento">{steps.map((step,i)=><li key={step.id} aria-current={i===current?"step":undefined} className={`rounded-lg border p-2 text-xs font-medium ${i===current?"border-brand-blue-600 bg-surface text-brand-navy-800":"border-border text-text-secondary"}`}><span aria-hidden>{i<current?"✓":i+1}</span> {step.label}</li>)}</ol>
  <p className="mt-3 text-xs text-text-secondary">Orientação operacional do sistema. A IA transcreve e auxilia o preenchimento; os achados e a conclusão são sempre do médico.</p>
 </Card>;
}
