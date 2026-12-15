import { describe, expect, it } from "vitest";
import { createDemoDocumentContentByScenario } from "@/lib/document/content-fixtures";
import { renderDemoPdf } from "@/lib/document/export-pdf";
import {
  A4_POINTS,
  assertA4Page,
  inspectPdf,
} from "@/lib/document/pdf-inspect";
import { createDemoProfessionalProfile } from "@/lib/professional/fixtures";
import { DEMO_BANNER } from "@/lib/professional/types";

function normalize(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/** pdf.js pode reportar hifenização tipográfica ("Ex- emplo") — rejunta para assertiva. */
function flattenHyphenation(text: string): string {
  return normalize(text.replace(/-\s+/g, ""));
}

describe("PDF content integrity (pdfjs-dist)", () => {
  it("validates long document: A4, order, accents, header/banner/numbering", async () => {
    const profile = createDemoProfessionalProfile("user-demo", "complete");
    const content = createDemoDocumentContentByScenario("long");
    const bytes = await renderDemoPdf({ profile, content });
    const inspection = await inspectPdf(bytes);

    expect(inspection.pageCount).toBeGreaterThanOrEqual(3);
    expect(inspection.pages.every(assertA4Page)).toBe(true);

    for (const page of inspection.pages) {
      expect(flattenHyphenation(page.text)).toContain(profile.professionalName);
      expect(page.text).toContain(DEMO_BANNER);
      expect(page.text).toMatch(
        new RegExp(`Página\\s+${page.pageNumber}\\s+de\\s+${inspection.pageCount}`),
      );
      // Página não vazia: além do banner/cabeçalho há corpo tipográfico.
      expect(page.text.length).toBeGreaterThan(DEMO_BANNER.length + 20);
    }

    const full = normalize(inspection.fullText);
    expect(full).toContain("Seção demonstrativa 1");
    expect(full).toContain("Seção demonstrativa 14");
    expect(full.indexOf("Seção demonstrativa 1")).toBeLessThan(
      full.indexOf("Seção demonstrativa 14"),
    );
    expect(full).toMatch(/áéíóú|ãõ|ç/i);
  }, 120_000);

  it("validates oversized paragraph without dropping accented content", async () => {
    const profile = createDemoProfessionalProfile("user-demo", "complete");
    const content = createDemoDocumentContentByScenario("long-paragraph");
    const bytes = await renderDemoPdf({ profile, content });
    const inspection = await inspectPdf(bytes);

    expect(inspection.pageCount).toBeGreaterThanOrEqual(2);
    expect(inspection.pages.every(assertA4Page)).toBe(true);

    for (const page of inspection.pages) {
      expect(page.text).toContain(DEMO_BANNER);
      expect(flattenHyphenation(page.text)).toContain(profile.professionalName);
      expect(page.text).toMatch(/Página\s+\d+\s+de\s+\d+/);
    }

    const full = normalize(inspection.fullText);
    expect(full).toContain("áéíóú");
    expect(full).toContain("Fechamento tipográfico");
    expect(full).toContain("Parágrafo maior que uma página");
  }, 120_000);

  it("validates long-name profile header on every physical page", async () => {
    const profile = createDemoProfessionalProfile("user-demo", "long-name");
    const content = createDemoDocumentContentByScenario("long");
    const bytes = await renderDemoPdf({ profile, content });
    const inspection = await inspectPdf(bytes);

    expect(inspection.pageCount).toBeGreaterThanOrEqual(3);
    for (const page of inspection.pages) {
      expect(assertA4Page(page)).toBe(true);
      expect(Math.abs(page.widthPt - A4_POINTS.width)).toBeLessThanOrEqual(
        A4_POINTS.tolerance,
      );
      expect(flattenHyphenation(page.text)).toContain(profile.professionalName);
      expect(page.text).toContain(DEMO_BANNER);
      expect(page.text).toMatch(
        new RegExp(`Página\\s+${page.pageNumber}\\s+de\\s+${inspection.pageCount}`),
      );
    }
  }, 120_000);
});
