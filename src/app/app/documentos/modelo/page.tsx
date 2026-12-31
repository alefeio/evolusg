import Link from "next/link";
import { DocumentExportControls } from "@/components/document/document-export-controls";
import { DocumentPreview } from "@/components/document";
import { Button, Card, PageHeader, cn } from "@/components/ui";
import {
  DEMO_CONTENT_SCENARIOS,
  createDemoDocumentContentByScenario,
  parseDemoContentScenario,
} from "@/lib/document/content-fixtures";
import { parseDemoScenario } from "@/lib/professional/fixtures";
import { resolveDemoProfileForPreview } from "@/lib/professional/service";
import { requireSession } from "@/lib/auth/session";
import type { DemoProfileScenario } from "@/lib/professional/types";

const profileScenarios: Array<{ id: DemoProfileScenario; label: string }> = [
  { id: "complete", label: "Perfil completo" },
  { id: "incomplete", label: "Perfil mínimo" },
  { id: "no-rqe", label: "Sem RQE" },
  { id: "no-logo", label: "Sem logomarca" },
  { id: "long-name", label: "Nome longo" },
];

/**
 * Pré-visualização autenticada do modelo A4 (TECH-02).
 * Paginação dinâmica + exportação PDF/DOCX demonstrativa.
 * Fixtures apenas — sem emissão clínica e sem “Gerar laudo”.
 */
export default async function DocumentModelPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ cenario?: string; conteudo?: string }>;
}) {
  const session = await requireSession();
  const params = await searchParams;
  const scenario = parseDemoScenario(params.cenario);
  const contentScenario = parseDemoContentScenario(params.conteudo);
  const profile = resolveDemoProfileForPreview(session.user.id, scenario);
  const content = createDemoDocumentContentByScenario(contentScenario);

  return (
    <div className="space-y-8">
      <PageHeader
        description="Pré-visualização A4 com paginação estimada para navegação. O PDF exportado é a referência de fidelidade de impressão (paginação física). DOCX usa fluxo natural do Word. Sem validade clínica e sem emissão de laudo."
        title="Modelo de documento"
      />

      <Card>
        <h2 className="text-base font-semibold text-text-primary">Cenários de perfil</h2>
        <p className="mt-1 text-sm text-text-secondary">
          Fixtures fictícias para homologar layout. Não consultam pacientes nem exames
          existentes. A consolidação automática futura usará dados estruturados, sem botão
          “Gerar laudo”.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {profileScenarios.map((item) => {
            const active = item.id === scenario;
            return (
              <Link
                className={cn(
                  "inline-flex min-h-10 items-center rounded-[var(--radius-control)] border px-3 text-sm font-semibold transition-colors",
                  active
                    ? "border-brand-blue-700 bg-brand-blue-700 text-text-on-dark"
                    : "border-border bg-surface text-brand-navy-800 hover:bg-surface-soft",
                )}
                href={`/app/documentos/modelo?cenario=${item.id}&conteudo=${contentScenario}`}
                key={item.id}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </Card>

      <Card>
        <h2 className="text-base font-semibold text-text-primary">Cenários de conteúdo</h2>
        <p className="mt-1 text-sm text-text-secondary">
          Massa documental fictícia para exercitar paginação dinâmica (curto, longo, acentos).
          Nenhuma fixture simula interpretação clínica aprovada.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {DEMO_CONTENT_SCENARIOS.map((item) => {
            const active = item.id === contentScenario;
            return (
              <Link
                className={cn(
                  "inline-flex min-h-10 items-center rounded-[var(--radius-control)] border px-3 text-sm font-semibold transition-colors",
                  active
                    ? "border-brand-blue-700 bg-brand-blue-700 text-text-on-dark"
                    : "border-border bg-surface text-brand-navy-800 hover:bg-surface-soft",
                )}
                href={`/app/documentos/modelo?cenario=${scenario}&conteudo=${item.id}`}
                key={item.id}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      </Card>

      <Card>
        <DocumentExportControls
          contentScenario={contentScenario}
          profileScenario={scenario}
        />
      </Card>

      <DocumentPreview content={content} profile={profile} />

      <div className="flex flex-wrap gap-3">
        <Link href="/app">
          <Button type="button" variant="secondary">
            Voltar ao início
          </Button>
        </Link>
        <Link href="/app/conta">
          <Button type="button" variant="secondary">
            Conta
          </Button>
        </Link>
      </div>
    </div>
  );
}
