import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { renderDemoDocx, isDocxBuffer } from "@/lib/document/export-docx";
import {
  EXPORT_FILENAMES,
  exportRequestSchema,
  resolveExportFixtures,
} from "@/lib/document/export-params";
import { isPdfBuffer, renderDemoPdf } from "@/lib/document/export-pdf";
import {
  assertExportOrigin,
  beginExportRequest,
  endExportRequest,
  readRequestBodyLimited,
} from "@/lib/document/export-security";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ format: string }>;
};

function jsonError(error: string, status: number) {
  return NextResponse.json(
    { error },
    {
      status,
      headers: {
        "cache-control": "no-store, no-cache, must-revalidate, private",
        pragma: "no-cache",
      },
    },
  );
}

export async function POST(request: Request, context: RouteContext) {
  const session = await getSession();
  if (!session) {
    return jsonError("UNAUTHORIZED", 401);
  }

  if (!assertExportOrigin(request)) {
    return jsonError("INVALID_ORIGIN", 403);
  }

  const { format: rawFormat } = await context.params;
  const format = rawFormat?.toLowerCase();
  if (format !== "pdf" && format !== "docx") {
    return jsonError("INVALID_FORMAT", 400);
  }

  const body = await readRequestBodyLimited(request);
  if (!body.ok) {
    return jsonError(body.error, body.error === "PAYLOAD_TOO_LARGE" ? 413 : 400);
  }

  let json: unknown = {};
  try {
    json = body.text ? JSON.parse(body.text) : {};
  } catch {
    return jsonError("INVALID_JSON", 400);
  }

  const parsed = exportRequestSchema.safeParse(json);
  if (!parsed.success) {
    return jsonError("INVALID_PARAMS", 400);
  }

  const gate = beginExportRequest(session.user.id);
  if (!gate.ok) {
    return jsonError(gate.error, 429);
  }

  try {
    const fixtures = resolveExportFixtures(session.user.id, parsed.data);

    if (format === "pdf") {
      const bytes = await renderDemoPdf({
        profile: fixtures.profile,
        content: fixtures.content,
      });
      if (!isPdfBuffer(bytes)) {
        return jsonError("PDF_RENDER_FAILED", 500);
      }
      return new NextResponse(Buffer.from(bytes), {
        status: 200,
        headers: {
          "content-type": "application/pdf",
          "content-disposition": `attachment; filename="${EXPORT_FILENAMES.pdf}"`,
          "cache-control": "no-store, no-cache, must-revalidate, private",
          pragma: "no-cache",
        },
      });
    }

    const bytes = await renderDemoDocx({
      profile: fixtures.profile,
      content: fixtures.content,
    });
    if (!isDocxBuffer(bytes)) {
      return jsonError("DOCX_RENDER_FAILED", 500);
    }
    return new NextResponse(Buffer.from(bytes), {
      status: 200,
      headers: {
        "content-type":
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "content-disposition": `attachment; filename="${EXPORT_FILENAMES.docx}"`,
        "cache-control": "no-store, no-cache, must-revalidate, private",
        pragma: "no-cache",
      },
    });
  } catch {
    return jsonError("EXPORT_FAILED", 500);
  } finally {
    endExportRequest(session.user.id);
  }
}

export async function GET() {
  return jsonError("METHOD_NOT_ALLOWED", 405);
}
