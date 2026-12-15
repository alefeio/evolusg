import { normalizeProfessionalProfile } from "@/lib/professional/normalize";
import type {
  DemoProfileScenario,
  ProfessionalProfile,
} from "@/lib/professional/types";

/** Marca geométrica fictícia em /public — não é identidade de profissional real. */
export const DEMO_LOGO_PATH = "/fixtures/demo-professional-mark.svg";

export function createDemoProfessionalProfile(
  userId: string,
  scenario: DemoProfileScenario = "complete",
): ProfessionalProfile {
  const base = {
    professionalName: "Dra. Ana Exemplo",
    crm: "123456",
    crmUf: "SP",
    rqe: "7890",
    specialtyLabel: "Ultrassonografia",
    clinicName: "Clínica Demonstrativa",
    clinicAddressLine: "Av. Exemplo, 100 — São Paulo, SP",
    phone: "(11) 4000-0000",
    logoUrl: DEMO_LOGO_PATH,
  };

  switch (scenario) {
    case "incomplete":
      return normalizeProfessionalProfile(userId, {
        professionalName: "Profissional Demonstrativo",
      });
    case "no-rqe":
      return normalizeProfessionalProfile(userId, {
        ...base,
        rqe: undefined,
      });
    case "no-logo":
      return normalizeProfessionalProfile(userId, {
        ...base,
        logoUrl: undefined,
      });
    case "long-name":
      return normalizeProfessionalProfile(userId, {
        ...base,
        professionalName:
          "Dra. Maria Fernanda Albuquerque de Souza Pereira dos Santos Exemplo",
        clinicName: "Instituto Demonstrativo de Diagnóstico por Imagem Avançado",
      });
    case "complete":
    default:
      return normalizeProfessionalProfile(userId, base);
  }
}

export type DemoDocumentContent = {
  documentTitle: string;
  patientLabel: string;
  patientMeta: string;
  sections: Array<{ title: string; paragraphs: string[] }>;
};

/**
 * Conteúdo multipágina curto o suficiente para caber no split fixo A4
 * (2 seções na p.1, restante na p.2) sem overflow visual da fixture.
 * Paginação dinâmica por medição continua fora de escopo (TECH-01.1).
 */
export function createDemoDocumentContent(): DemoDocumentContent {
  return {
    documentTitle: "Ultrassonografia obstétrica com Doppler — modelo",
    patientLabel: "Paciente demonstrativa",
    patientMeta: "Data de nascimento fictícia · Prontuário DEMO-0001",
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
          "Mais um parágrafo para garantir segunda página estável no preview e nos testes de layout.",
          "Fechamento da página demonstrativa sem qualquer validade assistencial.",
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

export function parseDemoScenario(raw: string | undefined): DemoProfileScenario {
  switch (raw) {
    case "incomplete":
    case "no-rqe":
    case "no-logo":
    case "long-name":
    case "complete":
      return raw;
    default:
      return "complete";
  }
}
