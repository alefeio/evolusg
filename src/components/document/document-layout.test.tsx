import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DocumentLayout } from "@/components/document/document-layout";
import { A4 } from "@/components/document/document-styles";
import {
  createDemoDocumentContent,
  createDemoProfessionalProfile,
} from "@/lib/professional/fixtures";
import { DEMO_BANNER } from "@/lib/professional/types";

describe("DocumentLayout", () => {
  it("renders A4 pages with permanent demonstrative banner and pagination", () => {
    const profile = createDemoProfessionalProfile("user-demo", "complete");
    const content = createDemoDocumentContent();
    const html = renderToStaticMarkup(
      <DocumentLayout content={content} profile={profile} />,
    );

    expect(html).toContain(DEMO_BANNER);
    expect(html).toContain("Página 1 de 2");
    expect(html).toContain("Página 2 de 2");
    expect(html).toContain(`${A4.widthMm}mm`);
    expect(html).toContain("Identificação do paciente");
    expect(html).toContain(profile.professionalName);
    expect(html).not.toContain("Gerar laudo");
  });

  it("keeps a graceful layout without logo or RQE", () => {
    const profile = createDemoProfessionalProfile("user-demo", "no-logo");
    const content = createDemoDocumentContent();
    const html = renderToStaticMarkup(
      <DocumentLayout content={content} profile={profile} />,
    );

    expect(html).toContain("DE");
    expect(html).not.toContain("/fixtures/demo-professional-mark.svg");
    expect(html).toContain(DEMO_BANNER);

    const noRqe = createDemoProfessionalProfile("user-demo", "no-rqe");
    const noRqeHtml = renderToStaticMarkup(
      <DocumentLayout content={content} profile={noRqe} />,
    );
    expect(noRqeHtml).not.toContain("RQE");
  });
});
