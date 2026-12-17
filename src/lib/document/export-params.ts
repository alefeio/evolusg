import { z } from "zod";
import {
  createDemoDocumentContentByScenario,
  parseDemoContentScenario,
  type DemoContentScenario,
} from "@/lib/document/content-fixtures";
import {
  createDemoProfessionalProfile,
  parseDemoScenario,
} from "@/lib/professional/fixtures";
import type { DemoProfileScenario } from "@/lib/professional/types";

/**
 * Schema estrito: rejeita propriedades desconhecidas.
 * Defaults preservados para profileScenario/contentScenario.
 */
export const exportRequestSchema = z
  .object({
    profileScenario: z
      .enum(["complete", "incomplete", "no-rqe", "no-logo", "long-name"])
      .default("complete"),
    contentScenario: z
      .enum([
        "default",
        "short",
        "medium",
        "long",
        "long-paragraph",
        "near-limit",
        "accents",
      ])
      .default("default"),
  })
  .strict();

export type ExportRequest = z.infer<typeof exportRequestSchema>;

export function resolveExportFixtures(
  userId: string,
  input: ExportRequest,
): {
  profileScenario: DemoProfileScenario;
  contentScenario: DemoContentScenario;
  profile: ReturnType<typeof createDemoProfessionalProfile>;
  content: ReturnType<typeof createDemoDocumentContentByScenario>;
} {
  const profileScenario = parseDemoScenario(input.profileScenario);
  const contentScenario = parseDemoContentScenario(input.contentScenario);
  return {
    profileScenario,
    contentScenario,
    profile: createDemoProfessionalProfile(userId, profileScenario),
    content: createDemoDocumentContentByScenario(contentScenario),
  };
}

export const EXPORT_FILENAMES = {
  pdf: "evolusg-modelo-demonstrativo.pdf",
  docx: "evolusg-modelo-demonstrativo.docx",
} as const;
