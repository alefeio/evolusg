import { describe, expect, it } from "vitest";
import { exportRequestSchema } from "@/lib/document/export-params";

describe("exportRequestSchema", () => {
  it("applies defaults for empty objects", () => {
    const parsed = exportRequestSchema.parse({});
    expect(parsed).toEqual({
      profileScenario: "complete",
      contentScenario: "default",
    });
  });

  it("accepts known scenarios", () => {
    const parsed = exportRequestSchema.parse({
      profileScenario: "long-name",
      contentScenario: "long-paragraph",
    });
    expect(parsed.profileScenario).toBe("long-name");
    expect(parsed.contentScenario).toBe("long-paragraph");
  });

  it("rejects unknown properties (strict)", () => {
    const result = exportRequestSchema.safeParse({
      profileScenario: "complete",
      contentScenario: "short",
      html: "<script>",
      extra: true,
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid enum values", () => {
    expect(
      exportRequestSchema.safeParse({ profileScenario: "hacker" }).success,
    ).toBe(false);
    expect(
      exportRequestSchema.safeParse({ contentScenario: "clinical" }).success,
    ).toBe(false);
  });
});
