import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth/session";
import { renderDemoDocx, isDocxBuffer } from "@/lib/document/export-docx";
import {
  EXPORT_FILENAMES,
  exportRequestSchema,
  resolveExportFixtures,
} from "@/lib/document/export-params";
import { isPdfBuffer, renderDemoPdf } from "@/lib/document/export-pdf";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 4_096;

type RouteContext = {
  params: Promise<{ format: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
  }

  const { format: rawFormat } = await context.params;
  const format = rawFormat?.toLowerCase();
  if (format !== "pdf" && format !== "docx") {
    return NextResponse.json({ error: "INVALID_FORMAT" }, { status: 400 });
  }

  const contentLength = Number(request.headers.get("content-length") || "0");
  if (contentLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: "PAYLOAD_TOO_LARGE" }, { status: 413 });
  }

  let json: unknown = {};
  try {
    const text = await request.text();
    if (text.length > MAX_BODY_BYTES) {
      return NextResponse.json({ error: "PAYLOAD_TOO_LARGE" }, { status: 413 });
    }
    json = text ? JSON.parse(text) : {};
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = exportRequestSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "INVALID_PARAMS" }, { status: 400 });
  }

  const fixtures = resolveExportFixtures(session.user.id, parsed.data);

  try {
    if (format === "pdf") {
      const bytes = await renderDemoPdf({
        profile: fixtures.profile,
        content: fixtures.content,
      });
      if (!isPdfBuffer(bytes)) {
        return NextResponse.json({ error: "PDF_RENDER_FAILED" }, { status: 500 });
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
      return NextResponse.json({ error: "DOCX_RENDER_FAILED" }, { status: 500 });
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
    return NextResponse.json({ error: "EXPORT_FAILED" }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({ error: "METHOD_NOT_ALLOWED" }, { status: 405 });
}
