import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  Packer,
  PageNumber,
  Paragraph,
  TextRun,
  PageBreak,
} from "docx";
import {
  groupPageBlocks,
  paginateDocument,
} from "@/lib/document/pagination";
import type { DemoDocumentContent } from "@/lib/professional/fixtures";
import { DEMO_BANNER, type ProfessionalProfile } from "@/lib/professional/types";
import { initialsFromName } from "@/lib/professional/normalize";

function muted(text: string): Paragraph {
  return new Paragraph({
    spacing: { after: 40 },
    children: [new TextRun({ text, size: 18, color: "5F6F7F", font: "Arial" })],
  });
}

function buildProfileHeader(profile: ProfessionalProfile): Paragraph[] {
  const lines: Paragraph[] = [
    new Paragraph({
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: profile.professionalName.trim() || "Profissional não informado",
          bold: true,
          size: 26,
          font: "Arial",
          color: "0F172A",
        }),
      ],
    }),
  ];

  if (profile.specialtyLabel) {
    lines.push(muted(profile.specialtyLabel));
  }
  const crmLine = [profile.crm ? `CRM ${profile.crm}` : null, profile.crmUf]
    .filter(Boolean)
    .join(" / ");
  if (crmLine) {
    lines.push(muted(crmLine));
  }
  if (profile.rqe) {
    lines.push(muted(`RQE ${profile.rqe}`));
  }
  if (profile.clinicName) {
    lines.push(
      new Paragraph({
        spacing: { before: 60, after: 40 },
        children: [
          new TextRun({
            text: profile.clinicName,
            bold: true,
            size: 18,
            font: "Arial",
          }),
        ],
      }),
    );
  }
  if (profile.clinicAddressLine) {
    lines.push(muted(profile.clinicAddressLine));
  }
  if (profile.phone) {
    lines.push(muted(profile.phone));
  }

  const mark = profile.logoUrl ? "DEMO" : initialsFromName(profile.professionalName);
  lines.push(
    new Paragraph({
      spacing: { before: 80, after: 120 },
      border: {
        bottom: { style: BorderStyle.SINGLE, size: 6, color: "D8E4EC", space: 8 },
      },
      children: [
        new TextRun({
          text: `Logomarca: ${mark}`,
          size: 16,
          color: "01387E",
          font: "Arial",
        }),
      ],
    }),
  );

  return lines;
}

export async function renderDemoDocx(input: {
  profile: ProfessionalProfile;
  content: DemoDocumentContent;
}): Promise<Uint8Array> {
  const paginated = paginateDocument(input.content, input.profile);
  const children: Paragraph[] = [];

  paginated.pages.forEach((page, pageIndex) => {
    if (pageIndex > 0) {
      children.push(new Paragraph({ children: [new PageBreak()] }));
    }

    children.push(...buildProfileHeader(input.profile));
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_1,
        spacing: { after: 160 },
        children: [
          new TextRun({
            text: paginated.documentTitle,
            bold: true,
            size: 24,
            color: "011B4B",
            font: "Arial",
          }),
        ],
      }),
    );

    const grouped = groupPageBlocks(page.blocks);
    if (grouped.patient) {
      children.push(
        new Paragraph({
          spacing: { before: 80, after: 40 },
          children: [
            new TextRun({
              text: "IDENTIFICAÇÃO DO PACIENTE",
              bold: true,
              size: 16,
              color: "5F6F7F",
              font: "Arial",
            }),
          ],
        }),
        new Paragraph({
          children: [
            new TextRun({
              text: grouped.patient.patientLabel,
              bold: true,
              size: 20,
              font: "Arial",
            }),
          ],
        }),
        muted(grouped.patient.patientMeta),
      );
    }

    for (const section of grouped.sections) {
      children.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 160, after: 80 },
          border: {
            bottom: { style: BorderStyle.SINGLE, size: 4, color: "EEF6FB", space: 4 },
          },
          children: [
            new TextRun({
              text: section.title,
              bold: true,
              size: 22,
              color: "01387E",
              font: "Arial",
            }),
          ],
        }),
      );
      for (const paragraph of section.paragraphs) {
        children.push(
          new Paragraph({
            spacing: { after: 100 },
            children: [
              new TextRun({ text: paragraph, size: 20, font: "Arial", color: "0F172A" }),
            ],
          }),
        );
      }
    }
  });

  const doc = new Document({
    creator: "evolUSG",
    description: DEMO_BANNER,
    title: "Modelo demonstrativo evolUSG",
    sections: [
      {
        properties: {
          page: {
            size: {
              // A4 in twentieths of a point (1440 twips/inch; 210mm ≈ 11906, 297mm ≈ 16838)
              width: 11906,
              height: 16838,
            },
            margin: {
              top: 907, // ~16mm
              bottom: 907,
              left: 907,
              right: 907,
            },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                children: [
                  new TextRun({
                    text: DEMO_BANNER,
                    bold: true,
                    size: 16,
                    color: "B45309",
                    font: "Arial",
                  }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({ text: "Página ", size: 16, font: "Arial", color: "5F6F7F" }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    size: 16,
                    font: "Arial",
                    color: "5F6F7F",
                  }),
                  new TextRun({ text: " de ", size: 16, font: "Arial", color: "5F6F7F" }),
                  new TextRun({
                    children: [PageNumber.TOTAL_PAGES],
                    size: 16,
                    font: "Arial",
                    color: "5F6F7F",
                  }),
                ],
              }),
              new Paragraph({
                children: [
                  new TextRun({
                    text: DEMO_BANNER,
                    bold: true,
                    size: 14,
                    color: "B45309",
                    font: "Arial",
                  }),
                ],
              }),
            ],
          }),
        },
        children,
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  return new Uint8Array(buffer);
}

export function isDocxBuffer(bytes: Uint8Array): boolean {
  // ZIP local file header
  return bytes.length > 4 && bytes[0] === 0x50 && bytes[1] === 0x4b;
}
