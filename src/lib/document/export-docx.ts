import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  HeadingLevel,
  ImageRun,
  Packer,
  PageNumber,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";
import { isDemoLogoPath, readDemoLogoPng } from "@/lib/document/logo-asset";
import type { DemoDocumentContent } from "@/lib/professional/fixtures";
import { initialsFromName } from "@/lib/professional/normalize";
import { DEMO_BANNER, type ProfessionalProfile } from "@/lib/professional/types";

function muted(text: string): Paragraph {
  return new Paragraph({
    spacing: { after: 40 },
    children: [new TextRun({ text, size: 16, color: "5F6F7F", font: "Arial" })],
  });
}

function buildIdentityParagraphs(profile: ProfessionalProfile): Paragraph[] {
  const identityRuns: Paragraph[] = [
    new Paragraph({
      spacing: { after: 40 },
      children: [
        new TextRun({
          text: profile.professionalName.trim() || "Profissional não informado",
          bold: true,
          size: 22,
          font: "Arial",
          color: "0F172A",
        }),
      ],
    }),
  ];

  if (profile.specialtyLabel) identityRuns.push(muted(profile.specialtyLabel));
  const crmLine = [profile.crm ? `CRM ${profile.crm}` : null, profile.crmUf]
    .filter(Boolean)
    .join(" / ");
  if (crmLine) identityRuns.push(muted(crmLine));
  if (profile.rqe) identityRuns.push(muted(`RQE ${profile.rqe}`));
  if (profile.clinicName) {
    identityRuns.push(
      new Paragraph({
        spacing: { before: 40, after: 20 },
        children: [
          new TextRun({
            text: profile.clinicName,
            bold: true,
            size: 16,
            font: "Arial",
          }),
        ],
      }),
    );
  }
  if (profile.clinicAddressLine) identityRuns.push(muted(profile.clinicAddressLine));
  if (profile.phone) identityRuns.push(muted(profile.phone));
  return identityRuns;
}

function buildHeaderChildren(
  profile: ProfessionalProfile,
): Array<Paragraph | Table> {
  const children: Array<Paragraph | Table> = [
    new Paragraph({
      spacing: { after: 60 },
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
  ];

  const logoPng = isDemoLogoPath(profile.logoUrl) ? readDemoLogoPng() : null;
  const identityRuns = buildIdentityParagraphs(profile);

  if (logoPng) {
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            children: [
              new TableCell({
                width: { size: 82, type: WidthType.PERCENTAGE },
                borders: {
                  top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
                  bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
                  left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
                  right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
                },
                children: identityRuns,
              }),
              new TableCell({
                width: { size: 18, type: WidthType.PERCENTAGE },
                borders: {
                  top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
                  bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
                  left: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
                  right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
                },
                children: [
                  new Paragraph({
                    alignment: AlignmentType.RIGHT,
                    children: [
                      new ImageRun({
                        type: "png",
                        data: logoPng,
                        transformation: { width: 48, height: 48 },
                        altText: {
                          title: "Logomarca demonstrativa",
                          description: "Marca fictícia TECH-01",
                          name: "demo-logo",
                        },
                      }),
                    ],
                  }),
                ],
              }),
            ],
          }),
        ],
      }),
    );
  } else {
    children.push(...identityRuns);
    children.push(
      new Paragraph({
        spacing: { before: 40, after: 40 },
        children: [
          new TextRun({
            text: `Iniciais: ${initialsFromName(profile.professionalName)}`,
            size: 16,
            color: "01387E",
            font: "Arial",
          }),
        ],
      }),
    );
  }

  children.push(
    new Paragraph({
      border: {
        bottom: { style: BorderStyle.SINGLE, size: 6, color: "D8E4EC", space: 6 },
      },
      spacing: { after: 80 },
      children: [],
    }),
  );

  return children;
}

/**
 * DOCX: fluxo natural do Word (sem quebras estimadas do PDF).
 * Identificação profissional + logo + banner no Header nativo.
 * Numeração via PAGE / NUMPAGES no Footer.
 */
export async function renderDemoDocx(input: {
  profile: ProfessionalProfile;
  content: DemoDocumentContent;
}): Promise<Uint8Array> {
  const { profile, content } = input;
  const children: Paragraph[] = [
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 160 },
      children: [
        new TextRun({
          text: content.documentTitle,
          bold: true,
          size: 24,
          color: "011B4B",
          font: "Arial",
        }),
      ],
    }),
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
          text: content.patientLabel,
          bold: true,
          size: 20,
          font: "Arial",
        }),
      ],
    }),
    muted(content.patientMeta),
  ];

  for (const section of content.sections) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 160, after: 80 },
        keepNext: true,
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
            new TextRun({
              text: paragraph,
              size: 20,
              font: "Arial",
              color: "0F172A",
            }),
          ],
        }),
      );
    }
  }

  const doc = new Document({
    creator: "evolUSG",
    description: DEMO_BANNER,
    title: "Modelo demonstrativo evolUSG",
    sections: [
      {
        properties: {
          page: {
            size: {
              width: 11906,
              height: 16838,
            },
            margin: {
              top: 1814,
              bottom: 1134,
              left: 907,
              right: 907,
              header: 567,
              footer: 567,
            },
          },
        },
        headers: {
          default: new Header({
            children: buildHeaderChildren(profile),
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                border: {
                  top: {
                    style: BorderStyle.SINGLE,
                    size: 6,
                    color: "D8E4EC",
                    space: 6,
                  },
                },
                spacing: { before: 60 },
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
              new Paragraph({
                alignment: AlignmentType.RIGHT,
                children: [
                  new TextRun({
                    text: "Página ",
                    size: 16,
                    font: "Arial",
                    color: "5F6F7F",
                  }),
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    size: 16,
                    font: "Arial",
                    color: "5F6F7F",
                  }),
                  new TextRun({
                    text: " de ",
                    size: 16,
                    font: "Arial",
                    color: "5F6F7F",
                  }),
                  new TextRun({
                    children: [PageNumber.TOTAL_PAGES],
                    size: 16,
                    font: "Arial",
                    color: "5F6F7F",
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
  return bytes.length > 4 && bytes[0] === 0x50 && bytes[1] === 0x4b;
}
