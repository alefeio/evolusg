"use client";

import { useState } from "react";
import { Button } from "@/components/ui";
import type { DemoContentScenario } from "@/lib/document/content-fixtures";
import type { DemoProfileScenario } from "@/lib/professional/types";

type ExportFormat = "pdf" | "docx";

export function DocumentExportControls({
  profileScenario,
  contentScenario,
}: {
  profileScenario: DemoProfileScenario;
  contentScenario: DemoContentScenario;
}) {
  const [pending, setPending] = useState<ExportFormat | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function exportDocument(format: ExportFormat) {
    if (pending) {
      return;
    }
    setError(null);
    setPending(format);
    try {
      const response = await fetch(`/api/documentos/modelo/export/${format}`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: format === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        },
        body: JSON.stringify({ profileScenario, contentScenario }),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(payload?.error || `Falha ao exportar ${format.toUpperCase()}.`);
      }

      const blob = await response.blob();
      const disposition = response.headers.get("content-disposition") || "";
      const match = /filename="([^"]+)"/i.exec(disposition);
      const filename =
        match?.[1] ||
        (format === "pdf"
          ? "evolusg-modelo-demonstrativo.pdf"
          : "evolusg-modelo-demonstrativo.docx");

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = filename;
      anchor.rel = "noopener";
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Não foi possível exportar.");
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="space-y-3" data-testid="document-export-controls">
      <div>
        <h2 className="text-base font-semibold text-text-primary">Exportação demonstrativa</h2>
        <p className="mt-1 text-sm text-text-secondary">
          Gera PDF ou Word do modelo fictício. Sem validade clínica e sem botão “Gerar laudo”.
          A consolidação automática futura usará dados estruturados.
        </p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button
          disabled={pending !== null}
          onClick={() => void exportDocument("pdf")}
          type="button"
          variant="secondary"
        >
          {pending === "pdf" ? "Gerando PDF..." : "Exportar PDF demonstrativo"}
        </Button>
        <Button
          disabled={pending !== null}
          onClick={() => void exportDocument("docx")}
          type="button"
          variant="secondary"
        >
          {pending === "docx" ? "Gerando Word..." : "Exportar Word demonstrativo"}
        </Button>
      </div>
      {error ? (
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center" role="alert">
          <p className="text-sm text-danger">{error}</p>
          <div className="flex flex-wrap gap-2">
            <button
              className="text-sm font-semibold text-brand-navy-800 underline"
              disabled={pending !== null}
              onClick={() => void exportDocument("pdf")}
              type="button"
            >
              Tentar PDF novamente
            </button>
            <button
              className="text-sm font-semibold text-brand-navy-800 underline"
              disabled={pending !== null}
              onClick={() => void exportDocument("docx")}
              type="button"
            >
              Tentar Word novamente
            </button>
            <button
              className="text-sm font-semibold underline text-text-secondary"
              onClick={() => setError(null)}
              type="button"
            >
              Dispensar
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
