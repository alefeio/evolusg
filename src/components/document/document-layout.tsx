import {
  DocumentBody,
  DocumentPatientBlock,
  DocumentSection,
} from "@/components/document/document-body";
import { DocumentPage } from "@/components/document/document-page";
import {
  groupPageBlocks,
  paginateDocument,
} from "@/lib/document/pagination";
import type { DemoDocumentContent } from "@/lib/professional/fixtures";
import type { ProfessionalProfile } from "@/lib/professional/types";

/**
 * Composição A4 do modelo demonstrativo.
 * Não conhece regras obstétricas, fórmulas ou interpretações.
 *
 * Paginação (TECH-02): dinâmica por estimativa de altura útil A4,
 * compartilhada com exportação PDF/DOCX. Não usa contagem fixa de seções.
 */
export function DocumentLayout({
  profile,
  content,
}: {
  profile: ProfessionalProfile;
  content: DemoDocumentContent;
}) {
  const paginated = paginateDocument(content, profile);

  return (
    <div className="document-layout flex flex-col gap-6" data-testid="document-layout">
      {paginated.pages.map((page) => {
        const grouped = groupPageBlocks(page.blocks);
        return (
          <DocumentPage
            documentTitle={paginated.documentTitle}
            key={page.pageNumber}
            pageCount={paginated.pageCount}
            pageNumber={page.pageNumber}
            profile={profile}
          >
            <DocumentBody>
              {grouped.patient ? (
                <DocumentPatientBlock
                  patientLabel={grouped.patient.patientLabel}
                  patientMeta={grouped.patient.patientMeta}
                />
              ) : null}
              {grouped.sections.map((section) => (
                <DocumentSection key={`${page.pageNumber}-${section.title}`} title={section.title}>
                  {section.paragraphs.map((paragraph, index) => (
                    <p key={`${section.title}-${index}`}>{paragraph}</p>
                  ))}
                </DocumentSection>
              ))}
            </DocumentBody>
          </DocumentPage>
        );
      })}
    </div>
  );
}
