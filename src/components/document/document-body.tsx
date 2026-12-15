import type { ReactNode } from "react";

export function DocumentBody({ children }: { children: ReactNode }) {
  return <div className="flex flex-1 flex-col gap-4 py-4 text-[10pt] leading-relaxed text-[#0F172A]">{children}</div>;
}

export function DocumentPatientBlock({
  patientLabel,
  patientMeta,
}: {
  patientLabel: string;
  patientMeta: string;
}) {
  return (
    <section className="rounded-sm border border-[#D8E4EC] bg-[#F6FAFD] px-3 py-2.5">
      <p className="text-[8.5pt] font-semibold uppercase tracking-[0.06em] text-[#5F6F7F]">
        Identificação do paciente
      </p>
      <p className="mt-1 text-[10.5pt] font-semibold text-[#0F172A]">{patientLabel}</p>
      <p className="text-[9pt] text-[#5F6F7F]">{patientMeta}</p>
    </section>
  );
}

export function DocumentSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-2">
      <h2 className="border-b border-[#EEF6FB] pb-1 text-[11pt] font-semibold text-[#01387E]">
        {title}
      </h2>
      <div className="space-y-2 text-[10pt] leading-relaxed text-[#0F172A]">{children}</div>
    </section>
  );
}
