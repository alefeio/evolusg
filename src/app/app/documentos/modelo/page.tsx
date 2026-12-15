import Link from "next/link";
import { DocumentPreview } from "@/components/document";
import { Button, Card, PageHeader, cn } from "@/components/ui";
import {
  createDemoDocumentContent,
  parseDemoScenario,
} from "@/lib/professional/fixtures";
import { resolveDemoProfileForPreview } from "@/lib/professional/service";
import { requireSession } from "@/lib/auth/session";
import type { DemoProfileScenario } from "@/lib/professional/types";

const scenarios: Array<{ id: DemoProfileScenario; label: string }> = [
  { id: "complete", label: "Perfil completo" },
  { id: "incomplete", label: "Perfil mínimo" },
  { id: "no-rqe", label: "Sem RQE" },
  { id: "no-logo", label: "Sem logomarca" },
  { id: "long-name", label: "Nome longo" },
];

/**
 * Pré-visualização autenticada do modelo A4.
 * Usa apenas fixtures por cenário — sem edição persistente de ProfessionalProfile.
 * Persistência PostgreSQL do perfil é tarefa futura independente.
 */
export default async function DocumentModelPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ cenario?: string }>;
}) {
  const session = await requireSession();
  const params = await searchParams;
  const scenario = parseDemoScenario(params.cenario);
  const profile = resolveDemoProfileForPreview(session.user.id, scenario);
  const content = createDemoDocumentContent();

  return (
    <div className="space-y-8">
      <PageHeader
        description="Fundação visual do futuro laudo. Conteúdo exclusivamente demonstrativo — sem validade clínica e sem emissão."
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
          {scenarios.map((item) => {
            const active = item.id === scenario;
            return (
              <Link
                className={cn(
                  "inline-flex min-h-10 items-center rounded-[var(--radius-control)] border px-3 text-sm font-semibold transition-colors",
                  active
                    ? "border-brand-blue-700 bg-brand-blue-700 text-text-on-dark"
                    : "border-border bg-surface text-brand-navy-800 hover:bg-surface-soft",
                )}
                href={`/app/documentos/modelo?cenario=${item.id}`}
                key={item.id}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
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
