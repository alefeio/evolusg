import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSession } from "@/lib/auth/session";
import { getPatientDetail } from "@/lib/clinical/patient-service";
import { EpisodeCreateForm } from "@/components/clinical/episode-create-form";
import { ExamCreateForm } from "@/components/clinical/exam-create-form";
import { Alert, Card, PageHeader } from "@/components/ui";
import { isOpenTestRegistration } from "@/lib/pilot-registration";
import { describeEpisode, displayCivilDate } from "@/lib/clinical/episode-display";

export default async function PatientDetailPage({
  params,
}: {
  params: Promise<{ patientId: string }>;
}) {
  const session = await requireSession();
  const { patientId } = await params;
  const patient = await getPatientDetail(patientId, session.user.id);

  if (!patient) {
    notFound();
  }

  return (
    <div className="space-y-8">
      <PageHeader description="Escolha como registrar a ultrassonografia obstétrica. O contexto gestacional é opcional." title={patient.fullName} />

      <Card className="border-brand-blue-600/25">
        <h2 className="text-lg font-semibold text-text-primary">Iniciar atendimento</h2>
        <p className="mt-2 text-sm text-text-secondary">O exame pode ser registrado com contexto gestacional cadastrado ou sem esse histórico.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {isOpenTestRegistration()?<Link className="rounded-xl border border-brand-blue-600 bg-surface-soft p-4 text-brand-navy-800 hover:bg-surface" href={`/app/pacientes/${patient.id}/exame-sem-contexto`}><span className="block font-semibold">Ultrassonografia sem contexto</span><span className="mt-1 block text-sm text-text-secondary">Registrar os dados deste exame obstétrico, sem cadastrar histórico gestacional.</span></Link>:null}
          <a className="rounded-xl border border-border p-4 hover:bg-surface-soft" href="#gestacao"><span className="block font-semibold">Ultrassonografia com contexto</span><span className="mt-1 block text-sm text-text-secondary">Selecionar ou cadastrar contexto gestacional.</span></a>
        </div>
      </Card>

      <div id="gestacao" className="scroll-mt-8">
      <Card>
        <h2 className="text-lg font-semibold text-text-primary">Contextos gestacionais cadastrados</h2>
        <p className="mt-2 text-sm text-text-secondary">
          Confira o contexto antes de criar um exame. Cada exame permanece vinculado à gestação escolhida na criação.
        </p>
        {patient.pregnancyEpisodes.length === 0 ? (
          <p className="mt-4 text-sm text-text-secondary">Nenhum contexto cadastrado.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {patient.pregnancyEpisodes.map((episode) => {
              const summary = describeEpisode(episode);
              const examCount = patient.exams.filter((exam) => exam.pregnancyEpisodeId === episode.id).length;
              return (
                <li className="rounded-[var(--radius-card)] border border-border bg-surface-soft p-4" key={episode.id}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-semibold text-text-primary">Cadastro {summary.registered} · Ref. {summary.reference}</p>
                    <span className="text-xs font-medium text-text-secondary">
                      {examCount} {examCount === 1 ? "exame vinculado" : "exames vinculados"}
                    </span>
                  </div>
                  <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                    <div><dt className="text-text-secondary">DUM</dt><dd className="font-medium">{displayCivilDate(episode.lmp)}</dd></div>
                    <div><dt className="text-text-secondary">G/P/A</dt><dd className="font-medium">{summary.gpa}</dd></div>
                    <div><dt className="text-text-secondary">1ª USG</dt><dd className="font-medium">{displayCivilDate(episode.datingUltrasoundDate)}</dd></div>
                    <div><dt className="text-text-secondary">IG na 1ª USG</dt><dd className="font-medium">{summary.datingAge}</dd></div>
                  </dl>
                  {!summary.datingComplete ? <p className="mt-3 text-sm text-text-secondary">Datação pela 1ª USG incompleta.</p> : null}
                  {summary.usesDefaultDays ? <p className="mt-3 text-sm text-text-secondary">Dias não preenchidos: o cálculo atual considera 0 dias.</p> : null}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      </div>
      <Card>
        <h2 className="text-lg font-semibold text-text-primary">
          Novo contexto gestacional
        </h2>
        <p className="mt-2 text-sm text-text-secondary">
          Somente para atendimentos obstétricos: registre DUM, histórico e datação pela primeira ultrassonografia.
        </p>
        <div className="mt-4">
          <Alert tone="info">Este formulário cria um novo contexto. Ele não altera contextos nem exames anteriores.</Alert>
        </div>
        <div className="mt-5">
          <EpisodeCreateForm patientId={patient.id} />
        </div>
      </Card>

      <Card>
        <h2 className="text-lg font-semibold text-text-primary">
          Novo exame — Obstétrica com Doppler
        </h2>
        <p className="mt-2 text-sm text-text-secondary">
          Gestação única (singleton). Abre um rascunho editável.
        </p>
        <div className="mt-5">
          <ExamCreateForm
            episodes={patient.pregnancyEpisodes.map((episode) => ({
              id: episode.id,
              label: describeEpisode(episode).label,
            }))}
            patientId={patient.id}
          />
        </div>
      </Card>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-text-primary">Exames</h2>
        {patient.exams.length === 0 ? (
          <p className="text-sm text-text-secondary">Nenhum exame ainda.</p>
        ) : (
          patient.exams.map((exam) => (
            <Link
              className="block rounded-[var(--radius-card)] border border-border bg-surface px-4 py-4 hover:bg-surface-soft"
              href={`/app/exames/${exam.id}`}
              key={exam.id}
            >
              <p className="font-semibold text-text-primary">
                Obstétrica com Doppler · {exam.status === "DRAFT" ? "Em preenchimento" : exam.status}
              </p>
              <p className="mt-1 text-xs text-text-secondary">
                Contexto: {describeEpisode(exam.pregnancyEpisode).label}
              </p>
              <p className="mt-1 text-xs text-text-secondary">
                Data do exame: {displayCivilDate(exam.examDate)} · Atualizado em{" "}
                {exam.updatedAt.toLocaleString("pt-BR", {
                  dateStyle: "short",
                  timeStyle: "short",
                })}
              </p>
            </Link>
          ))
        )}
      </section>

      <Link className="text-sm font-semibold text-brand-blue-700" href="/app/pacientes">
        Voltar para pacientes
      </Link>
    </div>
  );
}
