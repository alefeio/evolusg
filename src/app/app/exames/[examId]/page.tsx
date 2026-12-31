import Link from "next/link";
import { notFound } from "next/navigation";
import { requireSession } from "@/lib/auth/session";
import { isOpenTestRegistration } from "@/lib/pilot-registration";
import { getExamDraft } from "@/lib/clinical/exam-service";
import { utcCivilDate } from "@/lib/clinical/growth/civil-date";
import { ExamDraftForm } from "@/components/clinical/exam-draft-form";
import { AttendanceGuide } from "@/components/clinical/attendance-guide";
import { Card, PageHeader } from "@/components/ui";

function dateOnly(value: Date | null) {
  return value ? value.toISOString().slice(0, 10) : null;
}

export default async function ExamDraftPage({
  params,
}: {
  params: Promise<{ examId: string }>;
}) {
  const session = await requireSession();
  const { examId } = await params;

  let exam;
  try {
    exam = await getExamDraft(examId, session.user.id);
  } catch {
    notFound();
  }

  const fetus = exam.fetuses[0];
  if (!fetus) {
    notFound();
  }

  return (
    <div className="space-y-8">
      <PageHeader
        description={`${exam.patient.fullName} · Em preenchimento · gestação única · sem laudo final`}
        title="Obstétrica com Doppler"
      />

      <Link
        className="inline-block text-sm font-semibold text-brand-blue-700"
        href={`/app/pacientes/${exam.patientId}`}
      >
        Voltar para a paciente
      </Link>

      {isOpenTestRegistration()?<AttendanceGuide stage="fill" notice="Registre os dados do exame e utilize Salvar e revisar laudo de teste."/>:null}
      <Card>
        <ExamDraftForm
          key={exam.id}
          testReportEnabled={isOpenTestRegistration()}
          values={{
            examId: exam.id,
            comorbidities: exam.comorbidities,
            continuousMedications: exam.continuousMedications,
            transducersUsed: exam.transducersUsed,
            placentaLocation: exam.placentaLocation,
            placentaGrade: exam.placentaGrade,
            amnioticMethod: exam.amnioticMethod,
            amnioticValue: exam.amnioticValue,
            uterineArteryRightPi: exam.uterineArteryRightPi,
            uterineArteryLeftPi: exam.uterineArteryLeftPi,
            uterineArteryRightNotch: exam.uterineArteryRightNotch,
            uterineArteryLeftNotch: exam.uterineArteryLeftNotch,
            fetus: {
              lie: fetus.lie,
              presentation: fetus.presentation,
              spineSide: fetus.spineSide,
              cephalicPoleSide: fetus.cephalicPoleSide,
              heartRateBpm: fetus.heartRateBpm,
              bodyMovementsPresent: fetus.bodyMovementsPresent,
              swallowingPresent: fetus.swallowingPresent,
              biparietalDiameterMm: fetus.biparietalDiameterMm,
              headCircumferenceMm: fetus.headCircumferenceMm,
              abdominalCircumferenceMm: fetus.abdominalCircumferenceMm,
              femurLengthMm: fetus.femurLengthMm,
              umbilicalArteryPi: fetus.umbilicalArteryPi,
              middleCerebralArteryPi: fetus.middleCerebralArteryPi,
              ductusVenosusAssessed: fetus.ductusVenosusAssessed,
              ductusVenosusPi: fetus.ductusVenosusPi,
            },
            episode: {
              lmp: dateOnly(exam.pregnancyEpisode.lmp),
              gravidity: exam.pregnancyEpisode.gravidity,
              parity: exam.pregnancyEpisode.parity,
              abortions: exam.pregnancyEpisode.abortions,
              datingUltrasoundDate: dateOnly(
                exam.pregnancyEpisode.datingUltrasoundDate,
              ),
              datingUltrasoundGaWeeks:
                exam.pregnancyEpisode.datingUltrasoundGaWeeks,
              datingUltrasoundGaDays:
                exam.pregnancyEpisode.datingUltrasoundGaDays,
            },
            examDate: exam.examDate ? utcCivilDate(exam.examDate) : null,
          }}
        />
      </Card>
    </div>
  );
}
