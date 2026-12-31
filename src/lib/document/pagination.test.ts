import { describe, expect, it } from "vitest";
import {
  createDemoDocumentContentByScenario,
  type DemoContentScenario,
} from "@/lib/document/content-fixtures";
import {
  estimateParagraphHeightMm,
  flattenDocumentBlocks,
  normalizeContentText,
  normalizePaginatedText,
  paginateDocument,
  splitParagraphToFit,
  usableBodyHeightMm,
  wrapTextToEstimatedLines,
} from "@/lib/document/pagination";
import { createDemoProfessionalProfile } from "@/lib/professional/fixtures";
import { DEMO_BANNER } from "@/lib/professional/types";

describe("paginateDocument", () => {
  const profile = createDemoProfessionalProfile("user-demo", "complete");

  it("paginates by usable height, not by fixed section count", () => {
    const content = createDemoDocumentContentByScenario("default");
    const paginated = paginateDocument(content, profile);
    expect(paginated.pageCount).toBeGreaterThanOrEqual(1);
    expect(paginated.pages).toHaveLength(paginated.pageCount);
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

  it("splits oversized paragraphs across pages without losing text", () => {
    const content = createDemoDocumentContentByScenario("long-paragraph");
    const capacity = usableBodyHeightMm(profile);
    const sourceParagraph = content.sections[0]!.paragraphs[0]!;
    expect(estimateParagraphHeightMm(sourceParagraph)).toBeGreaterThan(capacity);

    const paginated = paginateDocument(content, profile);
    expect(paginated.pageCount).toBeGreaterThanOrEqual(2);

    const paragraphTexts = paginated.pages
      .flatMap((page) => page.blocks)
      .filter((block) => block.kind === "paragraph")
      .map((block) => (block.kind === "paragraph" ? block.text : ""));

    expect(paragraphTexts.join(" ").replace(/\s+/g, " ").trim()).toContain(
      wrapTextToEstimatedLines(sourceParagraph).slice(0, 3).join(" "),
    );
    expect(normalizePaginatedText(paginated)).toBe(normalizeContentText(content));
  });

  it("splitParagraphToFit never exceeds max height per chunk", () => {
    const content = createDemoDocumentContentByScenario("long-paragraph");
    const block = flattenDocumentBlocks(content).find(
      (item) => item.kind === "paragraph",
    )!;
    if (block.kind !== "paragraph") throw new Error("expected paragraph");
    const capacity = usableBodyHeightMm(profile);
    const chunks = splitParagraphToFit(block, capacity);
    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) {
      expect(estimateParagraphHeightMm(chunk.text)).toBeLessThanOrEqual(
        capacity + 0.01,
      );
    }
    expect(chunks.map((c) => c.text).join(" ").replace(/\s+/g, " ")).toBe(
      wrapTextToEstimatedLines(block.text).join(" "),
    );
  });

  it("preserves content integrity across all content scenarios", () => {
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
      const paginated = paginateDocument(content, profile);
      expect(normalizePaginatedText(paginated)).toBe(
        normalizeContentText(content),
      );
      expect(paginated.pages.every((page) => page.blocks.length > 0)).toBe(true);
    }
  });

  it("avoids orphan section titles when a following paragraph exists", () => {
    const content = createDemoDocumentContentByScenario("near-limit");
    const paginated = paginateDocument(content, profile);
    for (const page of paginated.pages) {
      const last = page.blocks[page.blocks.length - 1];
      if (last?.kind === "section-title" && !last.continued) {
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

  it("accounts for taller professional headers (long-name) on long content", () => {
    const longProfile = createDemoProfessionalProfile("user-demo", "long-name");
    const content = createDemoDocumentContentByScenario("long");
    const compact = paginateDocument(content, profile);
    const tall = paginateDocument(content, longProfile);
    expect(tall.pageCount).toBeGreaterThanOrEqual(compact.pageCount);
  });

  it("wraps mixed-width characters without dropping content", () => {
    const sample =
      "WWWWW mmmmm IIIII ação coração informação — laço cabeça praça.";
    const lines = wrapTextToEstimatedLines(sample);
    expect(lines.join(" ")).toContain("ação");
    expect(lines.join(" ")).toContain("WWWWW");
    expect(DEMO_BANNER).toContain("SEM VALIDADE CLÍNICA");
  });
});
