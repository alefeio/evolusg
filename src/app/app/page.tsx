import Link from "next/link";
import { requireSession } from "@/lib/auth/session";
import { Button, Card, PageHeader } from "@/components/ui";
import { PwaInstallButton } from "@/components/pwa/install-provider";

export default async function AppHomePage() {
  const session = await requireSession();
  const verified = Boolean(session.user.emailVerified);

  return (
    <div className="space-y-8">
      <PageHeader
        description="Bem-vindo ao evolUSG."
        title={`Olá, ${session.user.name}`}
      />

      <PwaInstallButton className="lg:hidden max-w-xs" />
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <h2 className="text-lg font-semibold text-text-primary">Fluxo clínico</h2>
          <p className="mt-3 text-sm leading-6 text-text-secondary">
            Paciente → tipo de exame → preenchimento → revisão → laudo de teste. O exame obstétrico pode ser feito com ou sem contexto gestacional cadastrado. Somente dados fictícios.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/app/pacientes">
              <Button type="button">Pacientes</Button>
            </Link>
            <Link href="/app/exames">
              <Button type="button" variant="secondary">
                Exames
              </Button>
            </Link>
          </div>
        </Card>

        <Card>
          <h2 className="text-lg font-semibold text-text-primary">Documento</h2>
          <p className="mt-3 text-sm leading-6 text-text-secondary">
            Pré-visualização A4 do modelo demonstrativo — sem validade clínica e sem
            emissão.
          </p>
          <div className="mt-5">
            <Link href="/app/documentos/modelo">
              <Button type="button" variant="secondary">
                Ver modelo
              </Button>
            </Link>
          </div>
        </Card>

        <Card>
          <h2 className="text-lg font-semibold text-text-primary">Sua conta</h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="text-text-secondary">E-mail</dt>
              <dd className="mt-0.5 break-all font-medium text-text-primary">{session.user.email}</dd>
            </div>
            <div>
              <dt className="text-text-secondary">Verificação</dt>
              <dd className="mt-0.5 font-medium text-text-primary">
                {verified ? "E-mail verificado" : "E-mail ainda não verificado"}
              </dd>
            </div>
          </dl>
          <div className="mt-5">
            <Link href="/app/conta">
              <Button type="button" variant="secondary">
                Minha conta
              </Button>
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
