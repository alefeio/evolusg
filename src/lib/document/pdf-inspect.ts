import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

export type PdfPageInspection = {
  pageNumber: number;
  text: string;
  widthPt: number;
  heightPt: number;
};

export type PdfInspection = {
  pageCount: number;
  pages: PdfPageInspection[];
  fullText: string;
};

/** A4 em pontos PDF (1 pt = 1/72 in): 210mm × 297mm. */
export const A4_POINTS = {
  width: 595.28,
  height: 841.89,
  tolerance: 2,
} as const;

async function loadPdfJs() {
  // pdfjs-dist é devDependency — usado só em testes/inspeção local.
  const require = createRequire(import.meta.url);
  const entry = require.resolve("pdfjs-dist/legacy/build/pdf.mjs");
  return import(pathToFileURL(entry).href);
}

/**
 * Extrai texto e dimensões de cada página física via pdfjs-dist (dev).
 * Não altera o pipeline de renderização de produção.
 */
export async function inspectPdf(bytes: Uint8Array): Promise<PdfInspection> {
  const pdfjs = await loadPdfJs();
  const loadingTask = pdfjs.getDocument({
    data: bytes.slice(0),
    useSystemFonts: true,
    disableWorker: true,
  });
  const doc = await loadingTask.promise;
  const pages: PdfPageInspection[] = [];

  for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber += 1) {
    const page = await doc.getPage(pageNumber);
    const viewport = page.getViewport({ scale: 1 });
    const content = await page.getTextContent();
    const text = content.items
      .map((item: { str?: string }) => ("str" in item ? item.str || "" : ""))
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    pages.push({
      pageNumber,
      text,
      widthPt: viewport.width,
      heightPt: viewport.height,
    });
  }

  await doc.destroy();

  return {
    pageCount: pages.length,
    pages,
    fullText: pages.map((page) => page.text).join("\n"),
  };
}

export function assertA4Page(page: PdfPageInspection): boolean {
  return (
    Math.abs(page.widthPt - A4_POINTS.width) <= A4_POINTS.tolerance &&
    Math.abs(page.heightPt - A4_POINTS.height) <= A4_POINTS.tolerance
  );
}
