import { createDemoDocumentContentByScenario } from "@/lib/document/content-fixtures";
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

/** Conteúdo padrão TECH-01; paginação dinâmica em `@/lib/document/pagination`. */
export function createDemoDocumentContent(): DemoDocumentContent {
  return createDemoDocumentContentByScenario("default");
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
