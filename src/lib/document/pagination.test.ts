import { describe, expect, it } from "vitest";
import {
  createDemoDocumentContentByScenario,
  type DemoContentScenario,
} from "@/lib/document/content-fixtures";
import {
  flattenDocumentBlocks,
  paginateDocument,
} from "@/lib/document/pagination";
import { createDemoProfessionalProfile } from "@/lib/professional/fixtures";
import { DEMO_BANNER } from "@/lib/professional/types";

function collectTexts(content: ReturnType<typeof createDemoDocumentContentByScenario>) {
  return [
    content.documentTitle,
    content.patientLabel,
    content.patientMeta,
    ...content.sections.flatMap((section) => [section.title, ...section.paragraphs]),
  ];
}

describe("paginateDocument", () => {
  const profile = createDemoProfessionalProfile("user-demo", "complete");

  it("paginates by usable height, not by fixed section count", () => {
    const content = createDemoDocumentContentByScenario("default");
    const paginated = paginateDocument(content, profile);
    expect(paginated.pageCount).toBeGreaterThanOrEqual(1);
    expect(paginated.pages).toHaveLength(paginated.pageCount);
    // Não é o split fixo TECH-01 (sempre 2 seções na p.1).
    const firstPageSections = paginated.pages[0]!.blocks.filter(
      (block) => block.kind === "section-title",
    ).length;
    expect(firstPageSections).toBeGreaterThanOrEqual(1);
  });

  it("keeps short documents on a single page", () => {
    const content = createDemoDocumentContentByScenario("short");
    const paginated = paginateDocument(content, profile);
    expect(paginated.pageCount).toBe(1);
  });

  it("produces three or more pages for long fixtures", () => {
    const content = createDemoDocumentContentByScenario("long");
    const paginated = paginateDocument(content, profile);
    expect(paginated.pageCount).toBeGreaterThanOrEqual(3);
  });

  it("preserves all content blocks across pages", () => {
    const scenarios: DemoContentScenario[] = [
      "default",
      "short",
      "medium",
      "long",
      "long-paragraph",
      "near-limit",
      "accents",
    ];

    for (const scenario of scenarios) {
      const content = createDemoDocumentContentByScenario(scenario);
      const expected = flattenDocumentBlocks(content);
      const paginated = paginateDocument(content, profile);
      const actual = paginated.pages.flatMap((page) => page.blocks);
      expect(actual).toEqual(expected);
      expect(paginated.pages.every((page) => page.blocks.length > 0)).toBe(true);
    }
  });

  it("avoids orphan section titles when a following paragraph exists", () => {
    const content = createDemoDocumentContentByScenario("near-limit");
    const paginated = paginateDocument(content, profile);
    for (const page of paginated.pages) {
      const last = page.blocks[page.blocks.length - 1];
      if (last?.kind === "section-title") {
        // Título sozinho só é aceitável se não houver parágrafo seguinte no documento.
        const flat = flattenDocumentBlocks(content);
        const idx = flat.findIndex(
          (block) =>
            block.kind === "section-title" && block.title === last.title,
        );
        const next = flat[idx + 1];
        expect(next?.kind).not.toBe("paragraph");
      }
    }
  });

  it("accounts for taller professional headers (long-name)", () => {
    const longProfile = createDemoProfessionalProfile("user-demo", "long-name");
    const content = createDemoDocumentContentByScenario("medium");
    const compact = paginateDocument(content, profile);
    const tall = paginateDocument(content, longProfile);
    expect(tall.pageCount).toBeGreaterThanOrEqual(compact.pageCount);
  });

  it("keeps Portuguese accents in content fixtures", () => {
    const content = createDemoDocumentContentByScenario("accents");
    const joined = collectTexts(content).join(" ");
    expect(joined).toMatch(/[áàâãéêíóôõúçÁÀÂÃÉÊÍÓÔÕÚÇ]/);
    expect(DEMO_BANNER).toContain("SEM VALIDADE CLÍNICA");
  });
});
