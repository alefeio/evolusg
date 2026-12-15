import { createDemoProfessionalProfile } from "@/lib/professional/fixtures";
import type {
  DemoProfileScenario,
  ProfessionalProfile,
} from "@/lib/professional/types";

/**
 * Helpers de preview do ProfessionalProfile.
 *
 * Sem consumidor de store persistente nesta fundação: a pré-visualização
 * autenticada resolve apenas fixtures por cenário. Persistência PostgreSQL
 * do ProfessionalProfile é tarefa futura independente (sem migrations aqui).
 */

/**
 * Perfil usado na pré-visualização demonstrativa.
 * Cenários de QA não leem pacientes; usam fixtures isoladas por userId lógico.
 */
export function resolveDemoProfileForPreview(
  userId: string,
  scenario: DemoProfileScenario,
): ProfessionalProfile {
  return createDemoProfessionalProfile(userId, scenario);
}
