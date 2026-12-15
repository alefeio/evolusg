import { A4 } from "@/components/document/document-styles";
import type { DemoDocumentContent } from "@/lib/professional/fixtures";
import type { ProfessionalProfile } from "@/lib/professional/types";

/** Blocos atômicos usados na paginação (sem regras clínicas). */
export type DocumentBlock =
  | { kind: "patient"; patientLabel: string; patientMeta: string }
  | { kind: "section-title"; title: string; sectionKey: string }
  | { kind: "paragraph"; text: string; sectionKey: string; sectionTitle: string };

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
  paragraphLine: 4.6,
  paragraphGap: 2.2,
  sectionGap: 3.5,
  bodyTopGap: 4,
} as const;

function estimateHeaderHeightMm(profile: ProfessionalProfile): number {
  let lines = 2; // nome + título do documento
  if (profile.specialtyLabel) lines += 1;
  if (profile.crm || profile.crmUf) lines += 1;
  if (profile.rqe) lines += 1;
  if (profile.clinicName) lines += 1;
  if (profile.clinicAddressLine) lines += 1;
  if (profile.phone) lines += 1;
  // Nome longo / clínica longa: margem extra de wrap.
  if (profile.professionalName.length > 48) lines += 1;
  if ((profile.clinicName?.length ?? 0) > 42) lines += 1;
  return LAYOUT_ESTIMATES_MM.headerBase + Math.max(0, lines - 4) * LAYOUT_ESTIMATES_MM.headerExtraLine;
}

function charsPerLine(fontSizePt: number): number {
  // ~0.5em médio para sans; calibração conservadora para português.
  const mmPerChar = fontSizePt * 0.3528 * 0.48;
  return Math.max(28, Math.floor(CONTENT_WIDTH_MM / mmPerChar));
}

export function estimateParagraphHeightMm(text: string): number {
  const cpl = charsPerLine(10);
  const lines = Math.max(1, Math.ceil(text.trim().length / cpl));
  return lines * LAYOUT_ESTIMATES_MM.paragraphLine + LAYOUT_ESTIMATES_MM.paragraphGap;
}

export function estimateBlockHeightMm(block: DocumentBlock): number {
  switch (block.kind) {
    case "patient":
      return LAYOUT_ESTIMATES_MM.patientBlock;
    case "section-title":
      return LAYOUT_ESTIMATES_MM.sectionTitle + LAYOUT_ESTIMATES_MM.sectionGap;
    case "paragraph":
      return estimateParagraphHeightMm(block.text);
  }
}

export function flattenDocumentBlocks(content: DemoDocumentContent): DocumentBlock[] {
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

function usableBodyHeightMm(profile: ProfessionalProfile): number {
  return (
    A4.heightMm -
    A4.marginMm * 2 -
    estimateHeaderHeightMm(profile) -
    LAYOUT_ESTIMATES_MM.footer -
    LAYOUT_ESTIMATES_MM.bodyTopGap
  );
}

/**
 * Paginação dinâmica por estimativa de altura (mm).
 * Não usa contagem fixa de seções. Evita título órfão no fim da página.
 */
export function paginateDocument(
  content: DemoDocumentContent,
  profile: ProfessionalProfile,
): PaginatedDocument {
  const blocks = flattenDocumentBlocks(content);
  const capacity = usableBodyHeightMm(profile);
  const pages: DocumentBlock[][] = [];
  let current: DocumentBlock[] = [];
  let used = 0;

  function pushPage() {
    if (current.length === 0) {
      return;
    }
    pages.push(current);
    current = [];
    used = 0;
  }

  for (let i = 0; i < blocks.length; i += 1) {
    const block = blocks[i]!;
    const height = estimateBlockHeightMm(block);

    // Título órfão: se o título cabe mas o próximo parágrafo não, leva o par junto.
    if (block.kind === "section-title") {
      const next = blocks[i + 1];
      const nextHeight =
        next && next.kind === "paragraph" ? estimateBlockHeightMm(next) : 0;
      const pairHeight = height + nextHeight;
      if (current.length > 0 && used + pairHeight > capacity && pairHeight <= capacity) {
        pushPage();
      }
    }

    if (current.length > 0 && used + height > capacity) {
      pushPage();
    }

    // Bloco isolado maior que a página: ainda assim emite (não omite conteúdo).
    current.push(block);
    used += height;
  }

  pushPage();

  // Evita página final vazia (não deve ocorrer, mas defensivo).
  const nonEmpty = pages.filter((page) => page.length > 0);
  const pageCount = Math.max(1, nonEmpty.length);

  return {
    documentTitle: content.documentTitle,
    pageCount,
    pages: (nonEmpty.length > 0 ? nonEmpty : [[]]).map((pageBlocks, index) => ({
      pageNumber: index + 1,
      blocks: pageBlocks,
    })),
  };
}

/** Agrupa blocos de uma página em seções renderizáveis. */
export function groupPageBlocks(blocks: DocumentBlock[]): {
  patient?: Extract<DocumentBlock, { kind: "patient" }>;
  sections: Array<{ title: string; paragraphs: string[] }>;
} {
  let patient: Extract<DocumentBlock, { kind: "patient" }> | undefined;
  const sections: Array<{ title: string; paragraphs: string[] }> = [];
  let current: { title: string; paragraphs: string[] } | null = null;

  for (const block of blocks) {
    if (block.kind === "patient") {
      patient = block;
      continue;
    }
    if (block.kind === "section-title") {
      current = { title: block.title, paragraphs: [] };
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
