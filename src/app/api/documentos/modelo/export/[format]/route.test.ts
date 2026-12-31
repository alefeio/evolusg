import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  EXPORT_RATE_MAX_PER_WINDOW,
  resetExportSecurityState,
} from "@/lib/document/export-security";

const getSession = vi.fn();

vi.mock("@/lib/auth/session", () => ({
  getSession: () => getSession(),
}));

vi.mock("@/lib/document/export-pdf", async () => {
  const actual = await vi.importActual<typeof import("@/lib/document/export-pdf")>(
    "@/lib/document/export-pdf",
  );
  return {
    ...actual,
    renderDemoPdf: vi.fn(async () => {
      return new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]);
    }),
  };
});

vi.mock("@/lib/document/export-docx", async () => {
  const actual = await vi.importActual<typeof import("@/lib/document/export-docx")>(
    "@/lib/document/export-docx",
  );
  return {
    ...actual,
    renderDemoDocx: vi.fn(async () => {
      return new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x00, 0x00]);
    }),
  };
});

function authRequest(
  url: string,
  init?: RequestInit & { body?: string },
): Request {
  return new Request(url, {
    method: "POST",
    ...init,
    headers: {
      "content-type": "application/json",
      origin: "http://localhost:3000",
      ...(init?.headers || {}),
    },
  });
}

describe("POST /api/documentos/modelo/export/[format]", () => {
  beforeEach(() => {
    getSession.mockReset();
    resetExportSecurityState();
    process.env.BETTER_AUTH_URL = "http://localhost:3000";
  });

  afterEach(() => {
    resetExportSecurityState();
  });

  it(
    "rejects unauthenticated requests",
    async () => {
      getSession.mockResolvedValue(null);
      const { POST } = await import("./route");
      const response = await POST(
        authRequest("http://localhost/api/documentos/modelo/export/pdf", {
          body: JSON.stringify({}),
        }),
        { params: Promise.resolve({ format: "pdf" }) },
      );
      expect(response.status).toBe(401);
    },
    30_000,
  );

  it("rejects invalid origin", async () => {
    getSession.mockResolvedValue({ user: { id: "user-demo" } });
    const { POST } = await import("./route");
    const response = await POST(
      new Request("http://localhost/api/documentos/modelo/export/pdf", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "https://evil.example",
        },
        body: JSON.stringify({}),
      }),
      { params: Promise.resolve({ format: "pdf" }) },
    );
    expect(response.status).toBe(403);
  });

  it("rejects invalid format", async () => {
    getSession.mockResolvedValue({ user: { id: "user-demo" } });
    const { POST } = await import("./route");
    const response = await POST(
      authRequest("http://localhost/api/documentos/modelo/export/exe", {
        body: JSON.stringify({}),
      }),
      { params: Promise.resolve({ format: "exe" }) },
    );
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({ error: "INVALID_FORMAT" });
  });

  it("rejects invalid scenario params", async () => {
    getSession.mockResolvedValue({ user: { id: "user-demo" } });
    const { POST } = await import("./route");
    const response = await POST(
      authRequest("http://localhost/api/documentos/modelo/export/pdf", {
        body: JSON.stringify({
          profileScenario: "hacker",
          contentScenario: "<script>",
        }),
      }),
      { params: Promise.resolve({ format: "pdf" }) },
    );
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({ error: "INVALID_PARAMS" });
  });

  it("rejects unknown properties (strict schema)", async () => {
    getSession.mockResolvedValue({ user: { id: "user-demo" } });
    const { POST } = await import("./route");
    const response = await POST(
      authRequest("http://localhost/api/documentos/modelo/export/pdf", {
        body: JSON.stringify({
          profileScenario: "complete",
          contentScenario: "short",
          injectedHtml: "<b>x</b>",
        }),
      }),
      { params: Promise.resolve({ format: "pdf" }) },
    );
    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({ error: "INVALID_PARAMS" });
  });

  it("rejects oversized payloads", async () => {
    getSession.mockResolvedValue({ user: { id: "user-demo" } });
    const { POST } = await import("./route");
    const response = await POST(
      authRequest("http://localhost/api/documentos/modelo/export/pdf", {
        body: "x".repeat(5_000),
      }),
      { params: Promise.resolve({ format: "pdf" }) },
    );
    expect(response.status).toBe(413);
  });

  it("rate-limits excessive export requests", async () => {
    getSession.mockResolvedValue({ user: { id: "user-rate" } });
    const { POST } = await import("./route");
    for (let i = 0; i < EXPORT_RATE_MAX_PER_WINDOW; i += 1) {
      const response = await POST(
        authRequest("http://localhost/api/documentos/modelo/export/pdf", {
          body: JSON.stringify({ contentScenario: "short" }),
        }),
        { params: Promise.resolve({ format: "pdf" }) },
      );
      expect(response.status).toBe(200);
    }
    const blocked = await POST(
      authRequest("http://localhost/api/documentos/modelo/export/pdf", {
        body: JSON.stringify({ contentScenario: "short" }),
      }),
      { params: Promise.resolve({ format: "pdf" }) },
    );
    expect(blocked.status).toBe(429);
  });

  it("returns PDF with private cache headers when authenticated", async () => {
    getSession.mockResolvedValue({ user: { id: "user-demo" } });
    const { POST } = await import("./route");
    const response = await POST(
      authRequest("http://localhost/api/documentos/modelo/export/pdf", {
        body: JSON.stringify({
          profileScenario: "complete",
          contentScenario: "short",
        }),
      }),
      { params: Promise.resolve({ format: "pdf" }) },
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/pdf");
    expect(response.headers.get("cache-control")).toContain("no-store");
    const buf = new Uint8Array(await response.arrayBuffer());
    expect(String.fromCharCode(buf[0]!, buf[1]!, buf[2]!, buf[3]!)).toBe("%PDF");
  });

  it("returns DOCX when authenticated", async () => {
    getSession.mockResolvedValue({ user: { id: "user-demo" } });
    const { POST } = await import("./route");
    const response = await POST(
      authRequest("http://localhost/api/documentos/modelo/export/docx", {
        body: JSON.stringify({ contentScenario: "medium" }),
      }),
      { params: Promise.resolve({ format: "docx" }) },
    );
    expect(response.status).toBe(200);
    const buf = new Uint8Array(await response.arrayBuffer());
    expect(buf[0]).toBe(0x50);
    expect(buf[1]).toBe(0x4b);
  });
});
