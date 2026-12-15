import { afterEach, describe, expect, it } from "vitest";
import {
  EXPORT_MAX_BODY_BYTES,
  EXPORT_RATE_MAX_PER_WINDOW,
  assertExportOrigin,
  beginExportRequest,
  endExportRequest,
  readRequestBodyLimited,
  resetExportSecurityState,
} from "@/lib/document/export-security";

describe("export-security", () => {
  afterEach(() => {
    resetExportSecurityState();
    delete process.env.BETTER_AUTH_URL;
  });

  it("limits body size while reading the stream", async () => {
    const oversized = "x".repeat(EXPORT_MAX_BODY_BYTES + 10);
    const request = new Request("http://localhost/api", {
      method: "POST",
      body: oversized,
    });
    const result = await readRequestBodyLimited(request);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe("PAYLOAD_TOO_LARGE");
  });

  it("accepts bodies within the limit", async () => {
    const request = new Request("http://localhost/api", {
      method: "POST",
      body: JSON.stringify({ profileScenario: "complete" }),
    });
    const result = await readRequestBodyLimited(request);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.text).toContain("complete");
  });

  it("rate-limits repeated exports for the same user", () => {
    for (let i = 0; i < EXPORT_RATE_MAX_PER_WINDOW; i += 1) {
      const gate = beginExportRequest("user-a");
      expect(gate.ok).toBe(true);
      endExportRequest("user-a");
    }
    const blocked = beginExportRequest("user-a");
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) expect(blocked.error).toBe("RATE_LIMITED");
  });

  it("blocks concurrent exports for the same user", () => {
    expect(beginExportRequest("user-b").ok).toBe(true);
    const busy = beginExportRequest("user-b");
    expect(busy.ok).toBe(false);
    if (!busy.ok) expect(busy.error).toBe("EXPORT_BUSY");
    endExportRequest("user-b");
  });

  it("validates Origin against BETTER_AUTH_URL", () => {
    process.env.BETTER_AUTH_URL = "http://localhost:3000";
    const ok = new Request("http://localhost/api", {
      method: "POST",
      headers: { origin: "http://localhost:3000" },
    });
    const bad = new Request("http://localhost/api", {
      method: "POST",
      headers: { origin: "https://evil.example" },
    });
    expect(assertExportOrigin(ok)).toBe(true);
    expect(assertExportOrigin(bad)).toBe(false);
  });

  it("rejects requests without Origin or Referer", () => {
    process.env.BETTER_AUTH_URL = "http://localhost:3000";
    const bare = new Request("http://localhost/api", { method: "POST" });
    expect(assertExportOrigin(bare)).toBe(false);
  });
});
