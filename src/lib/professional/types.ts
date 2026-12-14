/**
 * ProfessionalProfile — identidade médica distinta de User (ADR-008).
 * Nesta fundação V1 não há tabela Prisma: o modelo conceitual é tipado
 * e abastecido por fixtures na pré-visualização (sem migration hospedada).
 * Persistência PostgreSQL do ProfessionalProfile é tarefa futura independente.
 */
export type ProfessionalProfile = {
  userId: string;
  /** Nome no documento; não é obrigatório espelhar User.name. */
  professionalName: string;
  crm?: string;
  crmUf?: string;
  rqe?: string;
  specialtyLabel?: string;
  clinicName?: string;
  clinicAddressLine?: string;
  phone?: string;
  /** URL pública ou path local de logomarca não clínica. */
  logoUrl?: string;
  updatedAt: string;
};

export type ProfessionalProfileInput = Omit<ProfessionalProfile, "userId" | "updatedAt"> & {
  professionalName?: string;
};

export type DemoProfileScenario =
  | "complete"
  | "incomplete"
  | "no-rqe"
  | "no-logo"
  | "long-name";

export const DEMO_BANNER = "MODELO DEMONSTRATIVO — SEM VALIDADE CLÍNICA";
