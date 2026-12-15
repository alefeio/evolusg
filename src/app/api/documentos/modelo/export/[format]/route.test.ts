import { beforeEach, describe, expect, it, vi } from "vitest";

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
      const bytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]); // %PDF-1.4
      return bytes;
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
      const bytes = new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x00, 0x00]);
      return bytes;
    }),
  };
});

describe("POST /api/documentos/modelo/export/[format]", () => {
  beforeEach(() => {
    getSession.mockReset();
  });

  it("rejects unauthenticated requests", async () => {
    getSession.mockResolvedValue(null);
    const { POST } = await import("./route");
    const response = await POST(
      new Request("http://localhost/api/documentos/modelo/export/pdf", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({}),
      }),
      { params: Promise.resolve({ format: "pdf" }) },
    );
    expect(response.status).toBe(401);
  });

  it("rejects invalid format", async () => {
    getSession.mockResolvedValue({ user: { id: "user-demo" } });
    const { POST } = await import("./route");
    const response = await POST(
      new Request("http://localhost/api/documentos/modelo/export/exe", {
        method: "POST",
        headers: { "content-type": "application/json" },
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
      new Request("http://localhost/api/documentos/modelo/export/pdf", {
        method: "POST",
        headers: { "content-type": "application/json" },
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

  it("returns PDF with private cache headers when authenticated", async () => {
    getSession.mockResolvedValue({ user: { id: "user-demo" } });
    const { POST } = await import("./route");
    const response = await POST(
      new Request("http://localhost/api/documentos/modelo/export/pdf", {
        method: "POST",
        headers: { "content-type": "application/json" },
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
    expect(response.headers.get("content-disposition")).toContain(
      "evolusg-modelo-demonstrativo.pdf",
    );
    const buf = new Uint8Array(await response.arrayBuffer());
    expect(String.fromCharCode(buf[0]!, buf[1]!, buf[2]!, buf[3]!)).toBe("%PDF");
  });

  it("returns DOCX when authenticated", async () => {
    getSession.mockResolvedValue({ user: { id: "user-demo" } });
    const { POST } = await import("./route");
    const response = await POST(
      new Request("http://localhost/api/documentos/modelo/export/docx", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ contentScenario: "medium" }),
      }),
      { params: Promise.resolve({ format: "docx" }) },
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain(
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    );
    const buf = new Uint8Array(await response.arrayBuffer());
    expect(buf[0]).toBe(0x50);
    expect(buf[1]).toBe(0x4b);
  });
});
