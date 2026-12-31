import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DocumentLayout } from "@/components/document/document-layout";
import { A4 } from "@/components/document/document-styles";
import { createDemoDocumentContentByScenario } from "@/lib/document/content-fixtures";
import { paginateDocument } from "@/lib/document/pagination";
import {
  createDemoDocumentContent,
  createDemoProfessionalProfile,
} from "@/lib/professional/fixtures";
import { DEMO_BANNER } from "@/lib/professional/types";

describe("DocumentLayout", () => {
  it("renders A4 pages with permanent demonstrative banner and dynamic pagination", () => {
    const profile = createDemoProfessionalProfile("user-demo", "complete");
    const content = createDemoDocumentContent();
    expect(content.sections.length).toBeGreaterThanOrEqual(3);
    const expected = paginateDocument(content, profile);
    const html = renderToStaticMarkup(
      <DocumentLayout content={content} profile={profile} />,
    );

    expect(html).toContain(DEMO_BANNER);
    expect(html).toContain(`Página 1 de ${expected.pageCount}`);
    if (expected.pageCount > 1) {
      expect(html).toContain(`Página ${expected.pageCount} de ${expected.pageCount}`);
    }
    expect(html).toContain(`${A4.widthMm}mm`);
    expect(html).toContain(`${A4.heightMm}mm`);
    expect(html).toContain("Identificação do paciente");
    expect(html).toContain(content.sections[0]!.title);
    expect(html).toContain(content.sections[1]!.title);
    expect(html).toContain(content.sections[2]!.title);
    expect(html).toContain(profile.professionalName);
    expect(html).not.toMatch(/<button\b[^>]*>[\s\S]*Gerar laudo/i);
  });

  it.each([
    "complete",
    "incomplete",
    "no-rqe",
    "no-logo",
    "long-name",
  ] as const)("keeps A4 shell for profile scenario %s", (scenario) => {
    const profile = createDemoProfessionalProfile("user-demo", scenario);
    const content = createDemoDocumentContent();
    const expected = paginateDocument(content, profile);
    const html = renderToStaticMarkup(
      <DocumentLayout content={content} profile={profile} />,
    );

    expect(html).toContain(`Página 1 de ${expected.pageCount}`);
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

  it("renders short content on a single page and long on three or more", () => {
    const profile = createDemoProfessionalProfile("user-demo", "complete");
    const shortHtml = renderToStaticMarkup(
      <DocumentLayout
        content={createDemoDocumentContentByScenario("short")}
        profile={profile}
      />,
    );
    expect(shortHtml).toContain("Página 1 de 1");

    const longContent = createDemoDocumentContentByScenario("long");
    const longPages = paginateDocument(longContent, profile);
    expect(longPages.pageCount).toBeGreaterThanOrEqual(3);
    const longHtml = renderToStaticMarkup(
      <DocumentLayout content={longContent} profile={profile} />,
    );
    expect(longHtml).toContain(`Página 1 de ${longPages.pageCount}`);
    expect(longHtml).toContain(
      `Página ${longPages.pageCount} de ${longPages.pageCount}`,
    );
  });
});
