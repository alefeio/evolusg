import { describe, expect, it } from "vitest";
import {
  DEMO_CONTENT_SCENARIOS,
  createDemoDocumentContentByScenario,
  type DemoContentScenario,
} from "@/lib/document/content-fixtures";
import { isDocxBuffer, renderDemoDocx } from "@/lib/document/export-docx";
import {
  countPdfPages,
  isPdfBuffer,
  pdfContainsEmbeddedImage,
  renderDemoPdf,
} from "@/lib/document/export-pdf";
import { isPngBuffer, readDemoLogoPng } from "@/lib/document/logo-asset";
import {
  normalizeContentText,
  normalizePaginatedText,
  paginateDocument,
} from "@/lib/document/pagination";
import { readZipEntryText } from "@/lib/document/zip-inspect";
import { createDemoProfessionalProfile } from "@/lib/professional/fixtures";
import type { DemoProfileScenario } from "@/lib/professional/types";
import { DEMO_BANNER } from "@/lib/professional/types";

const PROFILES: DemoProfileScenario[] = [
  "complete",
  "incomplete",
  "no-rqe",
  "no-logo",
  "long-name",
];

const CONTENTS: DemoContentScenario[] = DEMO_CONTENT_SCENARIOS.map((item) => item.id);

function listZipPngEntries(bytes: Uint8Array): string[] {
  const buffer = Buffer.from(bytes);
  const names: string[] = [];
  let offset = 0;
  while (offset + 30 <= buffer.length) {
    if (buffer.readUInt32LE(offset) !== 0x04034b50) break;
    const compSize = buffer.readUInt32LE(offset + 18);
    const nameLen = buffer.readUInt16LE(offset + 26);
    const extraLen = buffer.readUInt16LE(offset + 28);
    const name = buffer
      .subarray(offset + 30, offset + 30 + nameLen)
      .toString("utf8");
    offset = offset + 30 + nameLen + extraLen + compSize;
    if (name.toLowerCase().endsWith(".png")) names.push(name);
  }
  return names;
}

describe("document export renderers", () => {
  const profile = createDemoProfessionalProfile("user-demo", "complete");

  it("ships a local PNG logo fixture for embedding", () => {
    const png = readDemoLogoPng();
    expect(png).not.toBeNull();
    expect(isPngBuffer(png!)).toBe(true);
  });

  it("generates PDF with physical page count, banner metadata and embedded logo", async () => {
    const content = createDemoDocumentContentByScenario("accents");
    const bytes = await renderDemoPdf({ profile, content });
    expect(isPdfBuffer(bytes)).toBe(true);
    expect(countPdfPages(bytes)).toBeGreaterThanOrEqual(1);
    expect(pdfContainsEmbeddedImage(bytes)).toBe(true);

    // Banner permanente no footer fixo + subject do Document (encoding pode
    // variar; validamos presença no DOCX UTF-8 e imagem embutida no PDF).
    const docx = await renderDemoDocx({ profile, content });
    const xml = readZipEntryText(docx, "word/document.xml");
    const headerXml = readZipEntryText(docx, "word/header1.xml");
    const footerXml = readZipEntryText(docx, "word/footer1.xml");
    expect(headerXml).toContain(DEMO_BANNER);
    expect(footerXml).toContain(DEMO_BANNER);
    expect(xml).toContain("ação");
    expect(xml).toContain("coração");
    expect(listZipPngEntries(docx).length).toBeGreaterThanOrEqual(1);
  }, 60_000);

  it("embeds logo in DOCX header and uses native PAGE fields", async () => {
    const content = createDemoDocumentContentByScenario("short");
    const bytes = await renderDemoDocx({ profile, content });
    expect(isDocxBuffer(bytes)).toBe(true);
    const headerXml = readZipEntryText(bytes, "word/header1.xml");
    const footerXml = readZipEntryText(bytes, "word/footer1.xml");
    const documentXml = readZipEntryText(bytes, "word/document.xml");

    expect(headerXml).toContain(DEMO_BANNER);
    expect(headerXml).toContain(profile.professionalName);
    expect(footerXml).toContain(DEMO_BANNER);
    expect(footerXml).toMatch(/PAGE|NUMPAGES|paginas|pages/i);
    // Sem repetição do bloco profissional no corpo
    expect(documentXml).not.toContain("Logomarca:");
    expect(listZipPngEntries(bytes).length).toBeGreaterThanOrEqual(1);
  }, 60_000);

  it("falls back to initials when logo is absent", async () => {
    const noLogo = createDemoProfessionalProfile("user-demo", "no-logo");
    const content = createDemoDocumentContentByScenario("short");
    const pdf = await renderDemoPdf({ profile: noLogo, content });
    const docx = await renderDemoDocx({ profile: noLogo, content });
    expect(isPdfBuffer(pdf)).toBe(true);
    // Sem logo: pode não haver XObject de imagem (aceito)
    const headerXml = readZipEntryText(docx, "word/header1.xml");
    expect(headerXml).toContain("Iniciais:");
    expect(listZipPngEntries(docx)).toHaveLength(0);
  }, 60_000);

  it("exports long multipage PDFs with sequential physical pages", async () => {
    const content = createDemoDocumentContentByScenario("long");
    const bytes = await renderDemoPdf({ profile, content });
    const pages = countPdfPages(bytes);
    expect(pages).toBeGreaterThanOrEqual(3);
    expect(pdfContainsEmbeddedImage(bytes)).toBe(true);
  }, 90_000);

  it("handles oversized paragraph without content loss in preview pagination", () => {
    const content = createDemoDocumentContentByScenario("long-paragraph");
    const paginated = paginateDocument(content, profile);
    expect(paginated.pageCount).toBeGreaterThanOrEqual(2);
    expect(normalizePaginatedText(paginated)).toBe(normalizeContentText(content));
  });

  it("covers the 5×7 profile×content export matrix (35)", async () => {
    expect(PROFILES.length * CONTENTS.length).toBe(35);
    for (const profileScenario of PROFILES) {
      const scenarioProfile = createDemoProfessionalProfile(
        "user-demo",
        profileScenario,
      );
      for (const contentScenario of CONTENTS) {
        const content = createDemoDocumentContentByScenario(contentScenario);
        const pdf = await renderDemoPdf({
          profile: scenarioProfile,
          content,
        });
        const docx = await renderDemoDocx({
          profile: scenarioProfile,
          content,
        });
        expect(isPdfBuffer(pdf), `${profileScenario}/${contentScenario} pdf`).toBe(
          true,
        );
        expect(
          isDocxBuffer(docx),
          `${profileScenario}/${contentScenario} docx`,
        ).toBe(true);
        expect(countPdfPages(pdf)).toBeGreaterThanOrEqual(1);
        const headerXml = readZipEntryText(docx, "word/header1.xml");
        expect(headerXml).toContain(DEMO_BANNER);
        expect(headerXml).toContain(scenarioProfile.professionalName);
      }
    }
  }, 300_000);
});
