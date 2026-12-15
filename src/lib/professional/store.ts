import { normalizeProfessionalProfile } from "@/lib/professional/normalize";
import type {
  ProfessionalProfile,
  ProfessionalProfileInput,
} from "@/lib/professional/types";

/**
 * Contrato de store em memória — apenas para testes de isolamento User ≠ Profile.
 *
 * A rota `/app/documentos/modelo` usa fixtures; não há edição persistente de perfil
 * nesta fundação. Persistência definitiva em PostgreSQL é tarefa futura independente
 * (sem migrations neste ciclo). Não tratar este módulo como persistência de produto.
 */
export type ProfessionalProfileStore = {
  get(userId: string): Promise<ProfessionalProfile | null>;
  upsert(userId: string, input: ProfessionalProfileInput): Promise<ProfessionalProfile>;
  clear?(userId: string): Promise<void>;
};

/** Store em memória exclusivo para testes unitários. */
export function createMemoryProfessionalProfileStore(
  seed: ProfessionalProfile[] = [],
): ProfessionalProfileStore {
  const map = new Map<string, ProfessionalProfile>();
  for (const profile of seed) {
    map.set(profile.userId, profile);
  }

  return {
    async get(userId) {
      return map.get(userId) ?? null;
    },
    async upsert(userId, input) {
      const next = normalizeProfessionalProfile(userId, input);
      map.set(userId, next);
      return next;
    },
    async clear(userId) {
      map.delete(userId);
    },
  };
}
