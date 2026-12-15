import { describe, expect, it } from "vitest";
import { createDemoDocumentContentByScenario } from "@/lib/document/content-fixtures";
import { isDocxBuffer, renderDemoDocx } from "@/lib/document/export-docx";
import { isPdfBuffer, renderDemoPdf } from "@/lib/document/export-pdf";
import { paginateDocument } from "@/lib/document/pagination";
import { readZipEntryText } from "@/lib/document/zip-inspect";
import { createDemoProfessionalProfile } from "@/lib/professional/fixtures";
import { DEMO_BANNER } from "@/lib/professional/types";

function pdfPageCount(bytes: Uint8Array): number {
  const text = Buffer.from(bytes).toString("latin1");
  const match = /\/Type\s*\/Pages\b[\s\S]*?\/Count\s+(\d+)/.exec(text);
  return match ? Number(match[1]) : 0;
}

describe("document export renderers", () => {
  const profile = createDemoProfessionalProfile("user-demo", "complete");

  it("generates a valid PDF with matching page count and accents in DOCX", async () => {
    const content = createDemoDocumentContentByScenario("accents");
    const expectedPages = paginateDocument(content, profile).pageCount;
    const bytes = await renderDemoPdf({ profile, content });
    expect(isPdfBuffer(bytes)).toBe(true);
    expect(bytes.byteLength).toBeGreaterThan(1_000);
    expect(Buffer.from(bytes).toString("latin1").startsWith("%PDF")).toBe(true);
    expect(pdfPageCount(bytes)).toBe(expectedPages);

    const docx = await renderDemoDocx({ profile, content });
    const xml = readZipEntryText(docx, "word/document.xml");
    const headerXml = readZipEntryText(docx, "word/header1.xml");
    expect(headerXml).toContain(DEMO_BANNER);
    expect(xml).toContain("ação");
    expect(xml).toContain("coração");
  }, 60_000);

  it("generates a valid DOCX preserving header structure and identity", async () => {
    const content = createDemoDocumentContentByScenario("short");
    const bytes = await renderDemoDocx({ profile, content });
    expect(isDocxBuffer(bytes)).toBe(true);
    expect(bytes.byteLength).toBeGreaterThan(1_000);

    const documentXml = readZipEntryText(bytes, "word/document.xml");
    const headerXml = readZipEntryText(bytes, "word/header1.xml");
    const footerXml = readZipEntryText(bytes, "word/footer1.xml");

    expect(documentXml).toContain(content.documentTitle);
    expect(documentXml).toContain(profile.professionalName);
    expect(documentXml).toContain("CRM 123456");
    expect(headerXml).toContain(DEMO_BANNER);
    expect(footerXml).toContain(DEMO_BANNER);
  }, 60_000);

  it("exports long multipage PDFs matching pagination page count", async () => {
    const content = createDemoDocumentContentByScenario("long");
    const expectedPages = paginateDocument(content, profile).pageCount;
    expect(expectedPages).toBeGreaterThanOrEqual(3);
    const bytes = await renderDemoPdf({ profile, content });
    expect(isPdfBuffer(bytes)).toBe(true);
    expect(pdfPageCount(bytes)).toBe(expectedPages);

    const docx = await renderDemoDocx({ profile, content });
    const xml = readZipEntryText(docx, "word/document.xml");
    const headerXml = readZipEntryText(docx, "word/header1.xml");
    expect(xml).toContain("Seção demonstrativa 1");
    expect(xml).toContain("Seção demonstrativa 14");
    expect(headerXml).toContain(DEMO_BANNER);
  }, 90_000);

  it.each([
    "complete",
    "incomplete",
    "no-rqe",
    "no-logo",
    "long-name",
  ] as const)(
    "keeps TECH-01 profile scenario %s exportable to PDF and DOCX",
    async (scenario) => {
      const scenarioProfile = createDemoProfessionalProfile("user-demo", scenario);
      const content = createDemoDocumentContentByScenario("default");
      const pdf = await renderDemoPdf({ profile: scenarioProfile, content });
      const docx = await renderDemoDocx({ profile: scenarioProfile, content });
      expect(isPdfBuffer(pdf)).toBe(true);
      expect(isDocxBuffer(docx)).toBe(true);
      expect(pdfPageCount(pdf)).toBeGreaterThanOrEqual(1);
      const xml = readZipEntryText(docx, "word/document.xml");
      const headerXml = readZipEntryText(docx, "word/header1.xml");
      expect(xml).toContain(scenarioProfile.professionalName);
      expect(headerXml).toContain(DEMO_BANNER);
    },
    90_000,
  );
});
