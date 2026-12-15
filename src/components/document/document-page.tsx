import type { ReactNode } from "react";
import { DocumentFooter } from "@/components/document/document-footer";
import { DocumentHeader } from "@/components/document/document-header";
import { A4 } from "@/components/document/document-styles";
import type { ProfessionalProfile } from "@/lib/professional/types";
import { cn } from "@/components/ui";

export function DocumentPage({
  profile,
  documentTitle,
  pageNumber,
  pageCount,
  children,
  className,
}: {
  profile: ProfessionalProfile;
  documentTitle: string;
  pageNumber: number;
  pageCount: number;
  children: ReactNode;
  className?: string;
}) {
  return (
    <article
      className={cn(
        "document-page flex flex-col bg-white text-[#0F172A] shadow-[0_1px_2px_rgb(15_23_42_/0.04),0_8px_24px_rgb(1_27_75_/0.08)]",
        className,
      )}
      data-page={pageNumber}
      style={{
        width: `${A4.widthMm}mm`,
        minHeight: `${A4.heightMm}mm`,
        padding: `${A4.marginMm}mm`,
      }}
    >
      <DocumentHeader documentTitle={documentTitle} profile={profile} />
      <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      <DocumentFooter
        clinicName={profile.clinicName}
        pageCount={pageCount}
        pageNumber={pageNumber}
      />
    </article>
  );
}
