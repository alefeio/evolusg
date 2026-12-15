import {
  DocumentBody,
  DocumentPatientBlock,
  DocumentSection,
} from "@/components/document/document-body";
import { DocumentPage } from "@/components/document/document-page";
import type { DemoDocumentContent } from "@/lib/professional/fixtures";
import type { ProfessionalProfile } from "@/lib/professional/types";

/**
 * Composição A4 do modelo demonstrativo.
 * Não conhece regras obstétricas, fórmulas ou interpretações.
 *
 * Paginação (TECH-01.1): split FIXO para a demo multipágina —
 * primeiras duas seções na página 1; demais na página 2.
 * Paginação dinâmica por medição de overflow NÃO está implementada.
 * É requisito obrigatório ANTES da emissão definitiva de documentos.
 * Não construir motor genérico de paginação nesta fundação.
 */
export function DocumentLayout({
  profile,
  content,
}: {
  profile: ProfessionalProfile;
  content: DemoDocumentContent;
}) {
  // Split fixo da fixture multipágina (não mede altura real do conteúdo).
  const [first, second, ...rest] = content.sections;
  const pageCount = rest.length > 0 ? 2 : 1;

  return (
    <div className="document-layout flex flex-col gap-6" data-testid="document-layout">
      <DocumentPage
        documentTitle={content.documentTitle}
        pageCount={pageCount}
        pageNumber={1}
        profile={profile}
      >
        <DocumentBody>
          <DocumentPatientBlock
            patientLabel={content.patientLabel}
            patientMeta={content.patientMeta}
          />
          {first ? (
            <DocumentSection title={first.title}>
              {first.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </DocumentSection>
          ) : null}
          {second ? (
            <DocumentSection title={second.title}>
              {second.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </DocumentSection>
          ) : null}
        </DocumentBody>
      </DocumentPage>

      {pageCount > 1 ? (
        <DocumentPage
          documentTitle={content.documentTitle}
          pageCount={pageCount}
          pageNumber={2}
          profile={profile}
        >
          <DocumentBody>
            {rest.map((section) => (
              <DocumentSection key={section.title} title={section.title}>
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </DocumentSection>
            ))}
          </DocumentBody>
        </DocumentPage>
      ) : null}
    </div>
  );
}
