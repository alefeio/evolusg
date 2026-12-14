import { normalizeProfessionalProfile } from "@/lib/professional/normalize";
import type {
  ProfessionalProfile,
  ProfessionalProfileInput,
} from "@/lib/professional/types";

export type ProfessionalProfileStore = {
  get(userId: string): Promise<ProfessionalProfile | null>;
  upsert(userId: string, input: ProfessionalProfileInput): Promise<ProfessionalProfile>;
  clear?(userId: string): Promise<void>;
};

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

/**
 * Persistência opcional apenas em desenvolvimento local (arquivo gitignored).
 * Nunca usado para escrever em bancos hospedados.
 */
export async function createLocalFileProfessionalProfileStore(
  filePath: string,
): Promise<ProfessionalProfileStore> {
  const fs = await import("node:fs/promises");
  const path = await import("node:path");

  async function readAll(): Promise<Record<string, ProfessionalProfile>> {
    try {
      const raw = await fs.readFile(filePath, "utf8");
      return JSON.parse(raw) as Record<string, ProfessionalProfile>;
    } catch {
      return {};
    }
  }

  async function writeAll(data: Record<string, ProfessionalProfile>) {
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, JSON.stringify(data, null, 2), "utf8");
  }

  return {
    async get(userId) {
      const all = await readAll();
      return all[userId] ?? null;
    },
    async upsert(userId, input) {
      const all = await readAll();
      const next = normalizeProfessionalProfile(userId, input);
      all[userId] = next;
      await writeAll(all);
      return next;
    },
    async clear(userId) {
      const all = await readAll();
      delete all[userId];
      await writeAll(all);
    },
  };
}
