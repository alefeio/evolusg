import { createDemoProfessionalProfile } from "@/lib/professional/fixtures";
import {
  createLocalFileProfessionalProfileStore,
  createMemoryProfessionalProfileStore,
  type ProfessionalProfileStore,
} from "@/lib/professional/store";
import type {
  DemoProfileScenario,
  ProfessionalProfile,
  ProfessionalProfileInput,
} from "@/lib/professional/types";
import path from "node:path";

let singleton: ProfessionalProfileStore | null = null;

export async function getProfessionalProfileStore(): Promise<ProfessionalProfileStore> {
  if (singleton) {
    return singleton;
  }

  const capture = process.env.PROFESSIONAL_PROFILE_STORE?.trim();
  const databaseEnv = process.env.DATABASE_ENV?.trim().toLowerCase();
  const vercelEnv = process.env.VERCEL_ENV?.trim().toLowerCase();
  const hosted = vercelEnv === "preview" || vercelEnv === "production";

  if (capture === "memory" || process.env.VITEST) {
    singleton = createMemoryProfessionalProfileStore();
    return singleton;
  }

  // Persistência em arquivo somente fora de Preview/Production (piloto compartilhado).
  if (!hosted && databaseEnv === "development") {
    const file =
      process.env.PROFESSIONAL_PROFILE_FILE?.trim() ||
      path.join(process.cwd(), ".local-professional-profiles.json");
    singleton = await createLocalFileProfessionalProfileStore(file);
    return singleton;
  }

  singleton = createMemoryProfessionalProfileStore();
  return singleton;
}

/** Apenas para testes. */
export function resetProfessionalProfileStoreForTests(store?: ProfessionalProfileStore) {
  singleton = store ?? null;
}

export async function getOwnedProfessionalProfile(
  userId: string,
): Promise<ProfessionalProfile | null> {
  const store = await getProfessionalProfileStore();
  const profile = await store.get(userId);
  if (!profile || profile.userId !== userId) {
    return null;
  }
  return profile;
}

export async function saveOwnedProfessionalProfile(
  userId: string,
  input: ProfessionalProfileInput,
): Promise<ProfessionalProfile> {
  const store = await getProfessionalProfileStore();
  return store.upsert(userId, input);
}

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
