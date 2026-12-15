import { describe, expect, it } from "vitest";
import {
  createDemoDocumentContent,
  createDemoProfessionalProfile,
  parseDemoScenario,
} from "@/lib/professional/fixtures";
import {
  hasMinimumDocumentIdentity,
  initialsFromName,
  normalizeProfessionalProfile,
} from "@/lib/professional/normalize";
import { createMemoryProfessionalProfileStore } from "@/lib/professional/store";
import { DEMO_BANNER } from "@/lib/professional/types";

describe("ProfessionalProfile foundation", () => {
  it("normalizes optional fields without inventing specialty or RQE", () => {
    const profile = normalizeProfessionalProfile("user-a", {
      professionalName: "  Dra. Exemplo  ",
      crm: " 123 ",
      crmUf: "sp",
      specialtyLabel: "  ",
      rqe: undefined,
    });

    expect(profile.professionalName).toBe("Dra. Exemplo");
    expect(profile.crm).toBe("123");
    expect(profile.crmUf).toBe("SP");
    expect(profile.specialtyLabel).toBeUndefined();
    expect(profile.rqe).toBeUndefined();
    expect(hasMinimumDocumentIdentity(profile)).toBe(true);
  });

  it("covers complete, incomplete, no-rqe, no-logo and long-name fixtures", () => {
    const complete = createDemoProfessionalProfile("u1", "complete");
    expect(complete.logoUrl).toBeTruthy();
    expect(complete.rqe).toBeTruthy();

    const incomplete = createDemoProfessionalProfile("u1", "incomplete");
    expect(incomplete.crm).toBeUndefined();
    expect(incomplete.logoUrl).toBeUndefined();
    expect(hasMinimumDocumentIdentity(incomplete)).toBe(true);

    const noRqe = createDemoProfessionalProfile("u1", "no-rqe");
    expect(noRqe.rqe).toBeUndefined();
    expect(noRqe.crm).toBeTruthy();

    const noLogo = createDemoProfessionalProfile("u1", "no-logo");
    expect(noLogo.logoUrl).toBeUndefined();
    expect(initialsFromName(noLogo.professionalName).length).toBeGreaterThan(0);

    const longName = createDemoProfessionalProfile("u1", "long-name");
    expect(longName.professionalName.length).toBeGreaterThan(40);
  });

  it("isolates profiles between users in the test-only memory store", async () => {
    // Store em memória: contrato de isolamento User≠Profile para testes.
    // Não é persistência de produto; preview usa fixtures.
    const store = createMemoryProfessionalProfileStore();
    await store.upsert("owner-a", {
      professionalName: "Profissional A",
      crm: "111",
    });
    await store.upsert("owner-b", {
      professionalName: "Profissional B",
      crm: "222",
    });

    const a = await store.get("owner-a");
    const b = await store.get("owner-b");
    expect(a?.crm).toBe("111");
    expect(b?.crm).toBe("222");
    expect(a?.userId).toBe("owner-a");
    expect(b?.userId).toBe("owner-b");
  });

  it("keeps the demonstrative banner and multi-section demo content", () => {
    expect(DEMO_BANNER).toContain("SEM VALIDADE CLÍNICA");
    const content = createDemoDocumentContent();
    expect(content.sections.length).toBeGreaterThanOrEqual(3);
    expect(parseDemoScenario("no-logo")).toBe("no-logo");
    expect(parseDemoScenario("weird")).toBe("complete");
  });
});
