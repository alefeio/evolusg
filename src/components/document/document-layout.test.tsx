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
  it("renders A4 pages with permanent demonstrative banner and fixed pagination", () => {
    const profile = createDemoProfessionalProfile("user-demo", "complete");
    const content = createDemoDocumentContent();
    // Fixture multipágina: ≥3 seções → split fixo (2 na p.1, resto na p.2).
    expect(content.sections.length).toBeGreaterThanOrEqual(3);
    const html = renderToStaticMarkup(
      <DocumentLayout content={content} profile={profile} />,
    );

    expect(html).toContain(DEMO_BANNER);
    expect(html).toContain("Página 1 de 2");
    expect(html).toContain("Página 2 de 2");
    expect(html).toContain(`${A4.widthMm}mm`);
    expect(html).toContain(`${A4.heightMm}mm`);
    expect(html).toContain("Identificação do paciente");
    expect(html).toContain(content.sections[0].title);
    expect(html).toContain(content.sections[1].title);
    expect(html).toContain(content.sections[2].title);
    expect(html).toContain(profile.professionalName);
    // Fixture menciona a ausência do botão; não pode haver CTA de emissão.
    expect(html).not.toMatch(/<button\b[^>]*>[\s\S]*Gerar laudo/i);
  });

  it.each([
    "complete",
    "incomplete",
    "no-rqe",
    "no-logo",
    "long-name",
  ] as const)("keeps multipage A4 shell for profile scenario %s", (scenario) => {
    const profile = createDemoProfessionalProfile("user-demo", scenario);
    const content = createDemoDocumentContent();
    const html = renderToStaticMarkup(
      <DocumentLayout content={content} profile={profile} />,
    );

    expect(html).toContain("Página 1 de 2");
    expect(html).toContain("Página 2 de 2");
    expect(html).toContain(DEMO_BANNER);
    expect(html).toContain(profile.professionalName);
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
