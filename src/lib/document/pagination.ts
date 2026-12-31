import { A4 } from "@/components/document/document-styles";
import type { DemoDocumentContent } from "@/lib/professional/fixtures";
import type { ProfessionalProfile } from "@/lib/professional/types";

/** Blocos atômicos usados na paginação de preview (sem regras clínicas). */
export type DocumentBlock =
  | { kind: "patient"; patientLabel: string; patientMeta: string }
  | {
      kind: "section-title";
      title: string;
      sectionKey: string;
      continued?: boolean;
    }
  | {
      kind: "paragraph";
      text: string;
      sectionKey: string;
      sectionTitle: string;
    };

export type DocumentPageModel = {
  pageNumber: number;
  blocks: DocumentBlock[];
};

export type PaginatedDocument = {
  documentTitle: string;
  pages: DocumentPageModel[];
  pageCount: number;
};

const CONTENT_WIDTH_MM = A4.widthMm - A4.marginMm * 2;

/** Estimativas tipográficas alinhadas ao layout A4 homologado (pt → mm ≈ ×0.3528). */
export const LAYOUT_ESTIMATES_MM = {
  headerBase: 42,
  headerExtraLine: 4.2,
  footer: 14,
  patientBlock: 22,
  sectionTitle: 10,
  continuationTitle: 9,
  paragraphLine: 4.6,
  paragraphGap: 2.2,
  sectionGap: 3.5,
  bodyTopGap: 4,
  /** Reserva mínima útil antes de forçar nova página (≈ 2 linhas). */
  minUsefulRemain: 10,
} as const;

export function estimateHeaderHeightMm(profile: ProfessionalProfile): number {
  let lines = 2; // nome + título do documento
  if (profile.specialtyLabel) lines += 1;
  if (profile.crm || profile.crmUf) lines += 1;
  if (profile.rqe) lines += 1;
  if (profile.clinicName) lines += 1;
  if (profile.clinicAddressLine) lines += 1;
  if (profile.phone) lines += 1;
  if (profile.professionalName.length > 48) lines += 1;
  if ((profile.clinicName?.length ?? 0) > 42) lines += 1;
  return (
    LAYOUT_ESTIMATES_MM.headerBase +
    Math.max(0, lines - 4) * LAYOUT_ESTIMATES_MM.headerExtraLine
  );
}

/**
 * Unidades de largura relativas (~em) para português + caracteres largos/estreitos.
 * Mais conservador que “chars.length / cpl” uniforme.
 */
export function estimateGraphemeWidthUnits(ch: string): number {
  if (ch === " " || ch === "\t") return 0.35;
  if (ch === "\n") return 0;
  if (/[ilIjtfr\.,;:'!\|\(\)\[\]]/.test(ch)) return 0.42;
  if (/[mwMW@%ÆŒ]/.test(ch)) return 1.2;
  if (/[áàâãäéèêëíìîïóòôõöúùûüçÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇ]/.test(ch)) return 0.82;
  if (ch.charCodeAt(0) > 127) return 0.95;
  return 0.78;
}

export function estimateTextWidthUnits(text: string): number {
  let total = 0;
  for (const ch of text) {
    total += estimateGraphemeWidthUnits(ch);
  }
  return total;
}

function unitsPerLine(fontSizePt: number): number {
  const mmPerUnit = fontSizePt * 0.3528 * 0.52;
  return Math.max(22, CONTENT_WIDTH_MM / mmPerUnit);
}

/** Quebra texto em linhas estimadas (sem truncar palavras quando possível). */
export function wrapTextToEstimatedLines(
  text: string,
  fontSizePt = 10,
): string[] {
  const budget = unitsPerLine(fontSizePt);
  const normalized = text.replace(/\s+/g, " ").trim();
  if (!normalized) return [""];

  const words = normalized.split(" ");
  const lines: string[] = [];
  let current = "";
  let used = 0;

  for (const word of words) {
    const wordUnits = estimateTextWidthUnits(word);
    const space = current ? estimateTextWidthUnits(" ") : 0;
    if (current && used + space + wordUnits > budget) {
      lines.push(current);
      current = word;
      used = wordUnits;
      // Palavra isolada maior que a linha: ainda assim emite (não omite).
      if (wordUnits > budget) {
        lines.push(current);
        current = "";
        used = 0;
      }
      continue;
    }
    current = current ? `${current} ${word}` : word;
    used += space + wordUnits;
  }
  if (current) lines.push(current);
  return lines.length > 0 ? lines : [""];
}

export function estimateParagraphHeightMm(text: string): number {
  const lines = wrapTextToEstimatedLines(text, 10);
  return (
    lines.length * LAYOUT_ESTIMATES_MM.paragraphLine +
    LAYOUT_ESTIMATES_MM.paragraphGap
  );
}

export function estimateBlockHeightMm(block: DocumentBlock): number {
  switch (block.kind) {
    case "patient":
      return LAYOUT_ESTIMATES_MM.patientBlock;
    case "section-title":
      return block.continued
        ? LAYOUT_ESTIMATES_MM.continuationTitle + LAYOUT_ESTIMATES_MM.sectionGap
        : LAYOUT_ESTIMATES_MM.sectionTitle + LAYOUT_ESTIMATES_MM.sectionGap;
    case "paragraph":
      return estimateParagraphHeightMm(block.text);
  }
}

export function flattenDocumentBlocks(
  content: DemoDocumentContent,
): DocumentBlock[] {
  const blocks: DocumentBlock[] = [
    {
      kind: "patient",
      patientLabel: content.patientLabel,
      patientMeta: content.patientMeta,
    },
  ];

  for (const section of content.sections) {
    const sectionKey = section.title;
    blocks.push({ kind: "section-title", title: section.title, sectionKey });
    for (const paragraph of section.paragraphs) {
      blocks.push({
        kind: "paragraph",
        text: paragraph,
        sectionKey,
        sectionTitle: section.title,
      });
    }
  }

  return blocks;
}

export function usableBodyHeightMm(profile: ProfessionalProfile): number {
  return (
    A4.heightMm -
    A4.marginMm * 2 -
    estimateHeaderHeightMm(profile) -
    LAYOUT_ESTIMATES_MM.footer -
    LAYOUT_ESTIMATES_MM.bodyTopGap
  );
}

function continuationTitle(sectionTitle: string, sectionKey: string): DocumentBlock {
  return {
    kind: "section-title",
    title: `${sectionTitle} (continuação)`,
    sectionKey,
    continued: true,
  };
}

/**
 * Divide um parágrafo em pedaços que cabem em `maxHeightMm`, preservando o texto integral.
 */
export function splitParagraphToFit(
  block: Extract<DocumentBlock, { kind: "paragraph" }>,
  maxHeightMm: number,
): Array<Extract<DocumentBlock, { kind: "paragraph" }>> {
  const lines = wrapTextToEstimatedLines(block.text, 10);
  const lineH = LAYOUT_ESTIMATES_MM.paragraphLine;
  const gap = LAYOUT_ESTIMATES_MM.paragraphGap;
  const maxLines = Math.max(1, Math.floor((maxHeightMm - gap) / lineH));

  const chunks: Array<Extract<DocumentBlock, { kind: "paragraph" }>> = [];
  for (let i = 0; i < lines.length; i += maxLines) {
    const slice = lines.slice(i, i + maxLines).join(" ");
    chunks.push({
      kind: "paragraph",
      text: slice,
      sectionKey: block.sectionKey,
      sectionTitle: block.sectionTitle,
    });
  }
  return chunks.length > 0 ? chunks : [{ ...block, text: block.text }];
}

/**
 * Paginação dinâmica por estimativa de altura (mm) — usada no preview HTML.
 * PDF usa fluxo nativo do @react-pdf (fonte de fidelidade de impressão).
 * DOCX usa fluxo natural do Word (sem quebras estimadas).
 *
 * Não usa contagem fixa de seções. Evita título órfão e parte parágrafos longos.
 */
export function paginateDocument(
  content: DemoDocumentContent,
  profile: ProfessionalProfile,
): PaginatedDocument {
  const source = flattenDocumentBlocks(content);
  const capacity = usableBodyHeightMm(profile);
  const pages: DocumentBlock[][] = [];
  let current: DocumentBlock[] = [];
  let used = 0;
  let openSectionKey: string | null = null;
  let openSectionTitle: string | null = null;
  let sectionTitleEmittedOnPage = false;

  function pushPage() {
    if (current.length === 0) return;
    pages.push(current);
    current = [];
    used = 0;
    sectionTitleEmittedOnPage = false;
  }

  function remaining() {
    return capacity - used;
  }

  function placeBlock(block: DocumentBlock) {
    const height = estimateBlockHeightMm(block);
    current.push(block);
    used += height;
    if (block.kind === "section-title" && !block.continued) {
      openSectionKey = block.sectionKey;
      openSectionTitle = block.title;
      sectionTitleEmittedOnPage = true;
    }
    if (block.kind === "section-title" && block.continued) {
      sectionTitleEmittedOnPage = true;
    }
    if (block.kind === "paragraph") {
      openSectionKey = block.sectionKey;
      openSectionTitle = block.sectionTitle;
    }
  }

  for (let i = 0; i < source.length; i += 1) {
    const block = source[i]!;

    if (block.kind === "section-title") {
      const next = source[i + 1];
      const titleH = estimateBlockHeightMm(block);
      const nextH =
        next && next.kind === "paragraph"
          ? Math.min(
              estimateBlockHeightMm(next),
              LAYOUT_ESTIMATES_MM.paragraphLine * 2 +
                LAYOUT_ESTIMATES_MM.paragraphGap,
            )
          : 0;
      const pairH = titleH + nextH;
      if (current.length > 0 && used + pairH > capacity && pairH <= capacity) {
        pushPage();
      }
      if (current.length > 0 && used + titleH > capacity) {
        pushPage();
      }
      placeBlock(block);
      continue;
    }

    if (block.kind === "patient") {
      const height = estimateBlockHeightMm(block);
      if (current.length > 0 && used + height > capacity) {
        pushPage();
      }
      placeBlock(block);
      continue;
    }

    // paragraph
    let remainingText = block.text;
    let firstChunk = true;

    while (remainingText.length > 0) {
      let room = remaining();
      if (
        current.length > 0 &&
        room < LAYOUT_ESTIMATES_MM.minUsefulRemain
      ) {
        pushPage();
        room = remaining();
      }

      // Continuação: título resumido quando a seção já começou em página anterior.
      if (
        !sectionTitleEmittedOnPage &&
        openSectionKey === block.sectionKey &&
        openSectionTitle &&
        !firstChunk
      ) {
        const cont = continuationTitle(openSectionTitle, openSectionKey);
        const contH = estimateBlockHeightMm(cont);
        if (used + contH > capacity && current.length > 0) {
          pushPage();
        }
        placeBlock(cont);
        room = remaining();
      } else if (
        !sectionTitleEmittedOnPage &&
        openSectionKey === block.sectionKey &&
        openSectionTitle &&
        pages.length > 0 &&
        firstChunk
      ) {
        // Parágrafo que virou de página sem título na página atual.
        const cont = continuationTitle(openSectionTitle, openSectionKey);
        if (used + estimateBlockHeightMm(cont) <= capacity || current.length === 0) {
          placeBlock(cont);
          room = remaining();
        }
      }

      const fullHeight = estimateParagraphHeightMm(remainingText);
      if (fullHeight <= room) {
        placeBlock({
          kind: "paragraph",
          text: remainingText,
          sectionKey: block.sectionKey,
          sectionTitle: block.sectionTitle,
        });
        remainingText = "";
        firstChunk = false;
        break;
      }

      // Não cabe inteiro: parte pelo número de linhas que cabem neste espaço.
      const lineH = LAYOUT_ESTIMATES_MM.paragraphLine;
      const gap = LAYOUT_ESTIMATES_MM.paragraphGap;
      const maxLines = Math.max(1, Math.floor((room - gap) / lineH));
      const lines = wrapTextToEstimatedLines(remainingText, 10);

      if (maxLines >= lines.length) {
        placeBlock({
          kind: "paragraph",
          text: remainingText,
          sectionKey: block.sectionKey,
          sectionTitle: block.sectionTitle,
        });
        remainingText = "";
      } else if (current.length > 0 && maxLines < 1) {
        pushPage();
        firstChunk = false;
        continue;
      } else {
        const take = Math.max(1, Math.min(maxLines, lines.length - 1 || 1));
        // Garante progresso: pelo menos 1 linha, e deixa resto para a próxima página.
        const headLines = lines.slice(0, take);
        const tailLines = lines.slice(take);
        placeBlock({
          kind: "paragraph",
          text: headLines.join(" "),
          sectionKey: block.sectionKey,
          sectionTitle: block.sectionTitle,
        });
        remainingText = tailLines.join(" ");
        if (remainingText.length > 0) {
          pushPage();
        }
      }
      firstChunk = false;
    }
  }

  pushPage();

  const nonEmpty = pages.filter((page) => page.length > 0);
  const pageCount = Math.max(1, nonEmpty.length);

  // Integridade: o texto concatenado dos parágrafos deve cobrir o texto-fonte
  // (normalizado), permitindo apenas junções por split de linha.
  return {
    documentTitle: content.documentTitle,
    pageCount,
    pages: (nonEmpty.length > 0 ? nonEmpty : [[]]).map((pageBlocks, index) => ({
      pageNumber: index + 1,
      blocks: pageBlocks,
    })),
  };
}

/** Texto normalizado para comparar integridade após splits. */
export function normalizeContentText(content: DemoDocumentContent): string {
  return [
    content.patientLabel,
    content.patientMeta,
    ...content.sections.flatMap((section) => [
      section.title,
      ...section.paragraphs,
    ]),
  ]
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizePaginatedText(paginated: PaginatedDocument): string {
  const parts: string[] = [];
  for (const page of paginated.pages) {
    for (const block of page.blocks) {
      if (block.kind === "patient") {
        parts.push(block.patientLabel, block.patientMeta);
      } else if (block.kind === "section-title" && !block.continued) {
        parts.push(block.title);
      } else if (block.kind === "paragraph") {
        parts.push(block.text);
      }
    }
  }
  return parts.join(" ").replace(/\s+/g, " ").trim();
}

/** Agrupa blocos de uma página em seções renderizáveis. */
export function groupPageBlocks(blocks: DocumentBlock[]): {
  patient?: Extract<DocumentBlock, { kind: "patient" }>;
  sections: Array<{ title: string; paragraphs: string[]; continued?: boolean }>;
} {
  let patient: Extract<DocumentBlock, { kind: "patient" }> | undefined;
  const sections: Array<{
    title: string;
    paragraphs: string[];
    continued?: boolean;
  }> = [];
  let current: {
    title: string;
    paragraphs: string[];
    continued?: boolean;
  } | null = null;

  for (const block of blocks) {
    if (block.kind === "patient") {
      patient = block;
      continue;
    }
    if (block.kind === "section-title") {
      current = {
        title: block.title,
        paragraphs: [],
        continued: block.continued,
      };
      sections.push(current);
      continue;
    }
    if (!current) {
      current = { title: block.sectionTitle, paragraphs: [] };
      sections.push(current);
    }
    current.paragraphs.push(block.text);
  }

  return { patient, sections };
}
