import type { DemoDocumentContent } from "@/lib/professional/fixtures";

export type DemoContentScenario =
  | "default"
  | "short"
  | "medium"
  | "long"
  | "long-paragraph"
  | "near-limit"
  | "accents";

const BASE_TITLE = "Ultrassonografia obstétrica com Doppler — modelo";

function baseMeta(): Pick<DemoDocumentContent, "documentTitle" | "patientLabel" | "patientMeta"> {
  return {
    documentTitle: BASE_TITLE,
    patientLabel: "Paciente demonstrativa",
    patientMeta: "Data de nascimento fictícia · Prontuário DEMO-0001",
  };
}

const LONG_PARAGRAPH =
  "Parágrafo extenso exclusivamente tipográfico: à vista do leitor, a composição precisa acomodar acentuação (ação, coração, informação), cedilha (laço, cabeça) e pontuação — sem qualquer valor clínico. " +
  "Repetimos o fluxo de leitura para exercitar quebra de linha e ocupação da largura útil A4, mantendo placeholders genéricos de medida, índice e observação. ".repeat(
    4,
  );

export function createDemoDocumentContentByScenario(
  scenario: DemoContentScenario = "default",
): DemoDocumentContent {
  switch (scenario) {
    case "short":
      return {
        ...baseMeta(),
        sections: [
          {
            title: "Resumo demonstrativo",
            paragraphs: [
              "Documento curto de uma página. Conteúdo fictício sem interpretação clínica.",
            ],
          },
        ],
      };
    case "medium":
      return {
        ...baseMeta(),
        sections: [
          {
            title: "Identificação do exame",
            paragraphs: [
              "Bloco intermediário para tipografia e espaçamento.",
              "Nenhum achado clínico real é apresentado.",
            ],
          },
          {
            title: "Achados estruturados (demonstrativo)",
            paragraphs: [
              "Seção ilustrativa sem classificação fetal ou Doppler interpretativo.",
              "A consolidação automática futura usará dados estruturados, sem botão “Gerar laudo”.",
            ],
          },
          {
            title: "Observações de composição",
            paragraphs: [
              "Texto adicional para segunda página eventual, conforme paginação dinâmica.",
            ],
          },
        ],
      };
    case "long":
      return {
        ...baseMeta(),
        sections: Array.from({ length: 14 }, (_, index) => ({
          title: `Seção demonstrativa ${index + 1}`,
          paragraphs: [
            `Conteúdo fictício da seção ${index + 1}: reserva tipográfica multipágina (três ou mais páginas).`,
            "Não há interpretação médica, percentil, crescimento ou conclusão assistencial. Texto adicional de preenchimento tipográfico para ocupar a área útil A4 de forma previsível na homologação.",
            "Marcadores: áéíóú âêô ãõ ç — validação de caracteres da língua portuguesa sem qualquer valor clínico.",
            "Continuação demonstrativa da seção para estabilizar a paginação dinâmica em documentos longos.",
          ],
        })),
      };
    case "long-paragraph":
      return {
        ...baseMeta(),
        sections: [
          {
            title: "Parágrafo extenso",
            paragraphs: [LONG_PARAGRAPH.trim()],
          },
          {
            title: "Fechamento tipográfico",
            paragraphs: [
              "Seção seguinte após parágrafo longo. Sem validade clínica.",
            ],
          },
        ],
      };
    case "near-limit":
      return {
        ...baseMeta(),
        sections: [
          {
            title: "Bloco próximo ao limite",
            paragraphs: [
              "Primeiro bloco calibrado para ocupar boa parte da área útil.",
              "Texto adicional de preenchimento tipográfico sem significado clínico.".repeat(3),
              "Mais uma linha para aproximar o rodapé da página.",
              "Continuação controlada do preenchimento demonstrativo A4.".repeat(2),
            ],
          },
          {
            title: "Seção seguinte (anti-órfão)",
            paragraphs: [
              "Esta seção deve iniciar na página seguinte quando o espaço residual for insuficiente para título + parágrafo.",
            ],
          },
        ],
      };
    case "accents":
      return {
        ...baseMeta(),
        documentTitle: "Modelo demonstrativo — acentuação e cedilha",
        sections: [
          {
            title: "Validação ortográfica",
            paragraphs: [
              "Ação, coração, informação, situação, órgão, freqüência (forma antiga), frequência.",
              "Cabeça, laço, praça, açúcar, indicação, mãe, pão, não, também.",
            ],
          },
        ],
      };
    case "default":
    default:
      return {
        ...baseMeta(),
        sections: [
          {
            title: "Identificação do exame",
            paragraphs: [
              "Este bloco reserva espaço para dados estruturados do exame. Nenhum valor clínico real é apresentado.",
              "A consolidação automática futura preencherá esta área a partir dos campos do rascunho, sem botão “Gerar laudo”.",
            ],
          },
          {
            title: "Achados estruturados (demonstrativo)",
            paragraphs: [
              "Seção ilustrativa para tipografia, espaçamento e fluxo de leitura em A4.",
              "Conteúdo intencionalmente genérico: não interpreta crescimento, Doppler nem conclusões.",
            ],
          },
          {
            title: "Continuação tipográfica",
            paragraphs: [
              "Texto adicional para exercitar paginação. Em documentos longos, o rodapé e o cabeçalho se repetem por página na composição impressa.",
              "Lorem clínico fictício: medida, índice e observação permanecem placeholders até o motor textual ser autorizado.",
              "Mais um parágrafo para garantir continuidade estável no preview e nos testes de layout.",
              "Fechamento tipográfico da composição demonstrativa sem qualquer validade assistencial.",
            ],
          },
          {
            title: "Observações de composição",
            paragraphs: [
              "Margens, contraste e hierarquia tipográfica seguem o design system do evolUSG.",
              "A logomarca, quando ausente, cede lugar a um monograma tipográfico — sem inventar marca de terceiros.",
            ],
          },
        ],
      };
  }
}

export function parseDemoContentScenario(
  raw: string | undefined,
): DemoContentScenario {
  switch (raw) {
    case "short":
    case "medium":
    case "long":
    case "long-paragraph":
    case "near-limit":
    case "accents":
    case "default":
      return raw;
    default:
      return "default";
  }
}

export const DEMO_CONTENT_SCENARIOS: Array<{
  id: DemoContentScenario;
  label: string;
}> = [
  { id: "default", label: "Padrão (TECH-01)" },
  { id: "short", label: "Curto (1 pág.)" },
  { id: "medium", label: "Intermediário" },
  { id: "long", label: "Longo (3+ pág.)" },
  { id: "long-paragraph", label: "Parágrafo extenso" },
  { id: "near-limit", label: "Limite de página" },
  { id: "accents", label: "Acentuação" },
];
