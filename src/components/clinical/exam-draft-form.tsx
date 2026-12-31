"use client";

import { VoiceAssist } from "@/components/clinical/voice-assist";
import { preserveFormSubmit } from "@/components/clinical/preserve-form-submit";

import { displayDatingAge } from "@/lib/clinical/episode-display";
import { useActionState, useMemo, useState } from "react";
import {
  saveExamDraftAction,
  type ActionState,
} from "@/lib/clinical/actions";
import {
  cerebroplacentalRatio,
  meanUterineArteryPi,
} from "@/lib/clinical/arithmetic";
import {
  deriveBiometryGrowth,
  parseOptionalMeasurement,
} from "@/lib/clinical/growth/derive-biometry-growth";
import { applySavedSnapshot } from "@/lib/clinical/draft-baseline";
import { ductusBlockIncluded } from "@/lib/clinical/ductus-assessment";
import {
  showCephalicPoleField,
  showSpineField,
  type FetalLie,
} from "@/lib/clinical/position-rules";
import { presenceToCheckbox } from "@/lib/clinical/presence";
import { Alert, Button, Field, Input } from "@/components/ui";

const initial: ActionState = { ok: false };

const selectClass =
  "min-h-11 w-full rounded-[var(--radius-control)] border border-border bg-surface px-3.5 py-2.5 text-sm text-text-primary outline-none focus:border-brand-blue-600";

type ExamDraftValues = {
  examId: string;
  comorbidities: string | null;
  continuousMedications: string | null;
  transducersUsed: string[];
  placentaLocation: string | null;
  placentaGrade: string | null;
  amnioticMethod: string | null;
  amnioticValue: number | null;
  uterineArteryRightPi: number | null;
  uterineArteryLeftPi: number | null;
  uterineArteryRightNotch: boolean | null;
  uterineArteryLeftNotch: boolean | null;
  fetus: {
    lie: string | null;
    presentation: string | null;
    spineSide: string | null;
    cephalicPoleSide: string | null;
    heartRateBpm: number | null;
    bodyMovementsPresent: boolean | null;
    swallowingPresent: boolean | null;
    biparietalDiameterMm: number | null;
    headCircumferenceMm: number | null;
    abdominalCircumferenceMm: number | null;
    femurLengthMm: number | null;
    umbilicalArteryPi: number | null;
    middleCerebralArteryPi: number | null;
    ductusVenosusAssessed: boolean | null;
    ductusVenosusPi: number | null;
  };
  episode: {
    lmp: string | null;
    gravidity: number | null;
    parity: number | null;
    abortions: number | null;
    datingUltrasoundDate: string | null;
    datingUltrasoundGaWeeks: number | null;
    datingUltrasoundGaDays: number | null;
  };
  examDate: string | null;
};

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4 border-t border-border pt-6 first:border-t-0 first:pt-0">
      <h2 className="text-lg font-semibold text-text-primary">{title}</h2>
      {children}
    </section>
  );
}

function num(value: number | null | undefined) {
  return value == null ? "" : String(value);
}

function extraFields(baseline: ExamDraftValues) {
  return {
    comorbidities: baseline.comorbidities ?? "",
    continuousMedications: baseline.continuousMedications ?? "",
    transducersUsed: [...baseline.transducersUsed],
    presentation: baseline.fetus.presentation ?? "",
    spineSide: baseline.fetus.spineSide ?? "",
    cephalicPoleSide: baseline.fetus.cephalicPoleSide ?? "",
    heartRateBpm: num(baseline.fetus.heartRateBpm),
    bodyMovementsPresent: presenceToCheckbox(baseline.fetus.bodyMovementsPresent),
    swallowingPresent: presenceToCheckbox(baseline.fetus.swallowingPresent),
    uterineArteryRightNotch: presenceToCheckbox(baseline.uterineArteryRightNotch),
    uterineArteryLeftNotch: presenceToCheckbox(baseline.uterineArteryLeftNotch),
    placentaLocation: baseline.placentaLocation ?? "",
    placentaGrade: baseline.placentaGrade ?? "",
    amnioticValue: num(baseline.amnioticValue),
  };
}

export function ExamDraftForm({ values, testReportEnabled=false }: { values: ExamDraftValues; testReportEnabled?: boolean }) {
  const baseline = values;
  const [extra,setExtra] = useState(() => extraFields(baseline));
  function updateExtra<K extends keyof ReturnType<typeof extraFields>>(key: K, value: ReturnType<typeof extraFields>[K]) {
    setExtra(old => ({ ...old, [key]: value }));
  }
  function addTransducer(value: string, checked: boolean) {
    setExtra(old => ({ ...old, transducersUsed: checked
      ? [...new Set([...old.transducersUsed, value])]
      : old.transducersUsed.filter(item => item !== value) }));
  }
  const [lie, setLie] = useState<FetalLie | "">(
    (baseline.fetus.lie as FetalLie | null) ?? "",
  );
  const [rightPi, setRightPi] = useState(num(baseline.uterineArteryRightPi));
  const [leftPi, setLeftPi] = useState(num(baseline.uterineArteryLeftPi));
  const [umbilicalPi, setUmbilicalPi] = useState(
    num(baseline.fetus.umbilicalArteryPi),
  );
  const [mcaPi, setMcaPi] = useState(num(baseline.fetus.middleCerebralArteryPi));
  const [amnioticMethod, setAmnioticMethod] = useState(
    baseline.amnioticMethod ?? "",
  );
  const [ductusAssessed, setDuctusAssessed] = useState(() =>
    ductusBlockIncluded(
      baseline.fetus.ductusVenosusAssessed,
      baseline.fetus.ductusVenosusPi,
    ),
  );
  const [ductusPi, setDuctusPi] = useState(num(baseline.fetus.ductusVenosusPi));
  const [bpdMm, setBpdMm] = useState(num(baseline.fetus.biparietalDiameterMm));
  const [hcMm, setHcMm] = useState(num(baseline.fetus.headCircumferenceMm));
  const [acMm, setAcMm] = useState(num(baseline.fetus.abdominalCircumferenceMm));
  const [flMm, setFlMm] = useState(num(baseline.fetus.femurLengthMm));
  const [examDate, setExamDate] = useState(baseline.examDate ?? "");
  const [state, action, pending] = useActionState(async (previous: ActionState, formData: FormData) => {
    const result = await saveExamDraftAction(previous, formData);
    if (result.ok && result.saved) {
      // Apply the exact persisted snapshot only on success. A failed save
      // must not remount/reset any handwritten or dictated observations.
      const saved = applySavedSnapshot(values,result.saved);
      setExtra(extraFields(saved));
      setLie((saved.fetus.lie as FetalLie | null) ?? "");
      setRightPi(num(saved.uterineArteryRightPi)); setLeftPi(num(saved.uterineArteryLeftPi));
      setUmbilicalPi(num(saved.fetus.umbilicalArteryPi)); setMcaPi(num(saved.fetus.middleCerebralArteryPi));
      setAmnioticMethod(saved.amnioticMethod ?? "");
      setDuctusAssessed(ductusBlockIncluded(saved.fetus.ductusVenosusAssessed,saved.fetus.ductusVenosusPi));
      setDuctusPi(num(saved.fetus.ductusVenosusPi));
      setBpdMm(num(saved.fetus.biparietalDiameterMm)); setHcMm(num(saved.fetus.headCircumferenceMm));
      setAcMm(num(saved.fetus.abdominalCircumferenceMm)); setFlMm(num(saved.fetus.femurLengthMm));
      setExamDate(saved.examDate ?? "");
    }
    return result;
  }, initial);

  const meanPi = useMemo(
    () =>
      meanUterineArteryPi(
        rightPi === "" ? null : Number(rightPi),
        leftPi === "" ? null : Number(leftPi),
      ),
    [rightPi, leftPi],
  );

  const rcp = useMemo(
    () =>
      cerebroplacentalRatio(
        mcaPi === "" ? null : Number(mcaPi),
        umbilicalPi === "" ? null : Number(umbilicalPi),
      ),
    [mcaPi, umbilicalPi],
  );

  const lieValue = lie === "" ? null : lie;
  const growth = useMemo(
    () =>
      deriveBiometryGrowth({
        biparietalDiameterMm: parseOptionalMeasurement(bpdMm),
        headCircumferenceMm: parseOptionalMeasurement(hcMm),
        abdominalCircumferenceMm: parseOptionalMeasurement(acMm),
        femurLengthMm: parseOptionalMeasurement(flMm),
        datingUltrasoundDate: values.episode.datingUltrasoundDate,
        datingUltrasoundGaWeeks: values.episode.datingUltrasoundGaWeeks,
        datingUltrasoundGaDays: values.episode.datingUltrasoundGaDays,
        examDate: examDate === "" ? null : examDate,
      }),
    [acMm, bpdMm, examDate, flMm, hcMm, values.episode],
  );
  const correctedGa =
    growth.gestationalAge.status === "OK"
      ? `${growth.gestationalAge.weeks}s ${growth.gestationalAge.days}d`
      : "Indisponível";
  const efwDisplay =
    growth.efw.status === "OK" ? `${growth.efw.displayWeightGrams} g` : "Indisponível";

  return (
    <form action={action} onSubmit={event=>preserveFormSubmit(event,action)} className="space-y-8">
      <input name="examId" type="hidden" value={values.examId} />
      <fieldset disabled={pending} className="min-w-0 space-y-8">

      {state.ok ? (
        <Alert tone="success">Exame salvo. Status: em preenchimento.</Alert>
      ) : null}
      {state.error ? <Alert tone="error">{state.error} Os valores preenchidos foram mantidos.</Alert> : null}

      <VoiceAssist scope="exam" applyControlled={(s)=>{
        switch(s.field){
          case "examDate":setExamDate(s.value);return true;
          case "lie":setLie(s.value as FetalLie);return true;
          case "uterineArteryRightPi":setRightPi(s.value);return true;
          case "uterineArteryLeftPi":setLeftPi(s.value);return true;
          case "umbilicalArteryPi":setUmbilicalPi(s.value);return true;
          case "middleCerebralArteryPi":setMcaPi(s.value);return true;
          case "ductusVenosusPi":setDuctusAssessed(true);setDuctusPi(s.value);return true;
          case "biparietalDiameterMm":setBpdMm(s.value);return true;
          case "headCircumferenceMm":setHcMm(s.value);return true;
          case "abdominalCircumferenceMm":setAcMm(s.value);return true;
          case "femurLengthMm":setFlMm(s.value);return true;
          case "amnioticMethod":setAmnioticMethod(s.value);return true;
          case "transducersUsed":addTransducer(s.value,true);return true;
          case "bodyMovementsPresent":case "swallowingPresent":case "uterineArteryRightNotch":case "uterineArteryLeftNotch":
            if(s.value!=="true")return false;
            updateExtra(s.field,true);return true;
          case "comorbidities":case "continuousMedications":case "presentation":case "spineSide":
          case "cephalicPoleSide":case "heartRateBpm":case "placentaLocation":case "placentaGrade":case "amnioticValue":
            updateExtra(s.field,s.value);return true;
          default:return false;
        }
      }}/>
      <Section title="1. Dados clínicos">
        <div className="grid gap-3 rounded-[var(--radius-control)] bg-surface-soft p-4 text-sm text-text-secondary sm:grid-cols-2">
          <p>
            DUM:{" "}
            <span className="font-medium text-text-primary">
              {values.episode.lmp ?? "—"}
            </span>
          </p>
          <p>
            G/P/A:{" "}
            <span className="font-medium text-text-primary">
              {values.episode.gravidity ?? "—"}/{values.episode.parity ?? "—"}/
              {values.episode.abortions ?? "—"}
            </span>
          </p>
          <p>
            1ª USG:{" "}
            <span className="font-medium text-text-primary">
              {values.episode.datingUltrasoundDate ?? "—"}
            </span>
          </p>
          <p>
            IG na 1ª USG:{" "}
            <span className="font-medium text-text-primary">
              {displayDatingAge(values.episode.datingUltrasoundGaWeeks, values.episode.datingUltrasoundGaDays)}
              {values.episode.datingUltrasoundDate && values.episode.datingUltrasoundGaWeeks !== null && values.episode.datingUltrasoundGaDays === null ? " · cálculo considera 0 dias" : ""}
            </span>
          </p>
        </div>
        <Field error={state.fieldErrors?.examDate?.[0]} htmlFor="examDate" label="Data do exame">
          <Input
            id="examDate"
            name="examDate"
            onChange={(event) => setExamDate(event.target.value)}
            type="date"
            value={examDate}
          />
        </Field>
        <Field error={state.fieldErrors?.comorbidities?.[0]} htmlFor="comorbidities" label="Comorbidades (neste exame)">
          <Input
            value={extra.comorbidities}
              onChange={event => updateExtra("comorbidities", event.target.value)}
            id="comorbidities"
            name="comorbidities"
          />
        </Field>
        <Field
          htmlFor="continuousMedications"
          label="Medicações de uso contínuo (neste exame)"
        >
          <Input
            value={extra.continuousMedications}
              onChange={event => updateExtra("continuousMedications", event.target.value)}
            id="continuousMedications"
            name="continuousMedications"
          />
        </Field>
      </Section>

      <Section title="2. Técnica do exame">
        <fieldset className="space-y-2">
          <legend className="text-sm font-semibold text-text-primary">
            Transdutores utilizados
          </legend>
          <label className="flex items-center gap-2 text-sm text-text-primary">
            <input
              checked={extra.transducersUsed.includes("CONVEX_MULTIFREQUENCY")}
              onChange={event=>addTransducer("CONVEX_MULTIFREQUENCY",event.target.checked)}
              name="transducersUsed"
              type="checkbox"
              value="CONVEX_MULTIFREQUENCY"
            />
            Transdutor convexo multifrequencial
          </label>
          <label className="flex items-center gap-2 text-sm text-text-primary">
            <input
              checked={extra.transducersUsed.includes("ENDOCAVITARY")}
              onChange={event=>addTransducer("ENDOCAVITARY",event.target.checked)}
              name="transducersUsed"
              type="checkbox"
              value="ENDOCAVITARY"
            />
            Transdutor endocavitário
          </label>
        </fieldset>
        <p className="text-xs text-text-secondary">
          Os dois podem ser marcados no mesmo exame. O rascunho pode ser salvo
          sem seleção.
        </p>
      </Section>

      <Section title="3. Vitalidade / posição fetal">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field error={state.fieldErrors?.lie?.[0]} htmlFor="lie" label="Situação">
            <select
              className={selectClass}
              id="lie"
              name="lie"
              onChange={(event) =>
                setLie(event.target.value as FetalLie | "")
              }
              value={lie}
            >
              <option value="">Não informado</option>
              <option value="LONGITUDINAL">Longitudinal</option>
              <option value="TRANSVERSE">Transversa</option>
            </select>
          </Field>
          <Field error={state.fieldErrors?.presentation?.[0]} htmlFor="presentation" label="Apresentação">
            <select
              className={selectClass}
              value={extra.presentation}
              onChange={event => updateExtra("presentation", event.target.value)}
              id="presentation"
              name="presentation"
            >
              <option value="">Não informado</option>
              <option value="CEPHALIC">Cefálica</option>
              <option value="PELVIC">Pélvica</option>
              <option value="CORMIC">Córmica</option>
            </select>
          </Field>
          {showSpineField(lieValue) ? (
            <Field error={state.fieldErrors?.spineSide?.[0]} htmlFor="spineSide" label="Dorso">
              <select
                className={selectClass}
                value={extra.spineSide}
              onChange={event => updateExtra("spineSide", event.target.value)}
                id="spineSide"
                name="spineSide"
              >
                <option value="">Não informado</option>
                <option value="RIGHT">Direita</option>
                <option value="LEFT">Esquerda</option>
                <option value="VARIABLE">Variável</option>
              </select>
            </Field>
          ) : (
            <input name="spineSide" type="hidden" value="" />
          )}
          {showCephalicPoleField(lieValue) ? (
            <Field error={state.fieldErrors?.cephalicPoleSide?.[0]} htmlFor="cephalicPoleSide" label="Polo cefálico">
              <select
                className={selectClass}
                value={extra.cephalicPoleSide}
              onChange={event => updateExtra("cephalicPoleSide", event.target.value)}
                id="cephalicPoleSide"
                name="cephalicPoleSide"
              >
                <option value="">Não informado</option>
                <option value="RIGHT">Direita</option>
                <option value="LEFT">Esquerda</option>
              </select>
            </Field>
          ) : (
            <input name="cephalicPoleSide" type="hidden" value="" />
          )}
        </div>

        <Field error={state.fieldErrors?.heartRateBpm?.[0]} htmlFor="heartRateBpm" label="BCF (bpm)">
          <Input
            value={extra.heartRateBpm}
              onChange={event => updateExtra("heartRateBpm", event.target.value)}
            id="heartRateBpm"
            name="heartRateBpm"
            type="number"
          />
        </Field>
        <p className="text-xs text-text-secondary">
          Captura apenas — sem classificação automática nesta Sprint.
        </p>

        <label className="flex items-center gap-2 text-sm text-text-primary">
          <input
            checked={extra.bodyMovementsPresent}
            onChange={event => updateExtra("bodyMovementsPresent",event.target.checked)}
            name="bodyMovementsPresent"
            type="checkbox"
            value="true"
          />
          Movimentos fetais presentes
        </label>
        <label className="flex items-center gap-2 text-sm text-text-primary">
          <input
            checked={extra.swallowingPresent}
            onChange={event => updateExtra("swallowingPresent",event.target.checked)}
            name="swallowingPresent"
            type="checkbox"
            value="true"
          />
          Deglutição presente
        </label>
        <p className="text-xs text-text-secondary">
          Não marcado ≠ ausente. Sem marcação, o dado permanece não informado.
        </p>
      </Section>

      <Section title="4. Doppler">
        <h3 className="text-sm font-semibold text-text-primary">
          Artérias uterinas
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field error={state.fieldErrors?.uterineArteryRightPi?.[0]} htmlFor="uterineArteryRightPi" label="IP direita">
            <Input
              id="uterineArteryRightPi"
              name="uterineArteryRightPi"
              onChange={(event) => setRightPi(event.target.value)}
              step="0.01"
              type="number"
              value={rightPi}
            />
          </Field>
          <Field error={state.fieldErrors?.uterineArteryLeftPi?.[0]} htmlFor="uterineArteryLeftPi" label="IP esquerda">
            <Input
              id="uterineArteryLeftPi"
              name="uterineArteryLeftPi"
              onChange={(event) => setLeftPi(event.target.value)}
              step="0.01"
              type="number"
              value={leftPi}
            />
          </Field>
        </div>
        <p className="text-sm text-text-secondary">
          IP médio:{" "}
          <span className="font-semibold text-text-primary">
            {meanPi == null ? "—" : meanPi.toFixed(2)}
          </span>{" "}
          (aritmético; sem classificação P95)
        </p>
        <label className="flex items-center gap-2 text-sm">
          <input
            checked={extra.uterineArteryRightNotch}
            onChange={event => updateExtra("uterineArteryRightNotch",event.target.checked)}
            name="uterineArteryRightNotch"
            type="checkbox"
            value="true"
          />
          Incisura direita presente
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input
            checked={extra.uterineArteryLeftNotch}
            onChange={event => updateExtra("uterineArteryLeftNotch",event.target.checked)}
            name="uterineArteryLeftNotch"
            type="checkbox"
            value="true"
          />
          Incisura esquerda presente
        </label>

        <h3 className="pt-2 text-sm font-semibold text-text-primary">
          Doppler fetal
        </h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field error={state.fieldErrors?.umbilicalArteryPi?.[0]} htmlFor="umbilicalArteryPi" label="IP umbilical">
            <Input
              id="umbilicalArteryPi"
              name="umbilicalArteryPi"
              onChange={(event) => setUmbilicalPi(event.target.value)}
              step="0.01"
              type="number"
              value={umbilicalPi}
            />
          </Field>
          <Field error={state.fieldErrors?.middleCerebralArteryPi?.[0]} htmlFor="middleCerebralArteryPi" label="IP ACM">
            <Input
              id="middleCerebralArteryPi"
              name="middleCerebralArteryPi"
              onChange={(event) => setMcaPi(event.target.value)}
              step="0.01"
              type="number"
              value={mcaPi}
            />
          </Field>
          <div className="space-y-3 sm:col-span-3">
            <label className="flex items-center gap-2 text-sm text-text-primary">
              <input
                checked={ductusAssessed}
                name="ductusVenosusAssessed"
                onChange={(event) => setDuctusAssessed(event.target.checked)}
                type="checkbox"
                value="true"
              />
              Avaliar ducto venoso
            </label>
            {ductusAssessed ? (
              <Field
                error={state.fieldErrors?.ductusVenosusPi?.[0]}
                htmlFor="ductusVenosusPi"
                label="IP ducto venoso"
              >
                <Input
                  id="ductusVenosusPi"
                  invalid={Boolean(state.fieldErrors?.ductusVenosusPi)}
                  name="ductusVenosusPi"
                  onChange={(event) => setDuctusPi(event.target.value)}
                  required
                  step="0.01"
                  type="number"
                  value={ductusPi}
                />
              </Field>
            ) : (
              <input name="ductusVenosusPi" type="hidden" value={ductusPi} />
            )}
            <p className="text-xs text-text-secondary">
              Sem essa marcação, o ducto venoso não entra neste exame. Isso não
              significa normal nem ausente.
            </p>
          </div>
        </div>
        <p className="text-sm text-text-secondary">
          RCP (ACM/umbilical):{" "}
          <span className="font-semibold text-text-primary">
            {rcp == null ? "—" : rcp.toFixed(2)}
          </span>{" "}
          — valor matemático apenas, sem interpretação
        </p>
      </Section>

      <Section title="5. Biometria fetal">
        <div className="space-y-4">
          <Field error={state.fieldErrors?.biparietalDiameterMm?.[0]} htmlFor="biparietalDiameterMm" label="DBP (mm)">
            <Input
              id="biparietalDiameterMm"
              name="biparietalDiameterMm"
              onChange={(event) => setBpdMm(event.target.value)}
              step="0.1"
              type="number"
              value={bpdMm}
            />
          </Field>
          <Field error={state.fieldErrors?.headCircumferenceMm?.[0]} htmlFor="headCircumferenceMm" label="CC (mm)">
            <Input
              id="headCircumferenceMm"
              name="headCircumferenceMm"
              onChange={(event) => setHcMm(event.target.value)}
              step="0.1"
              type="number"
              value={hcMm}
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
            <Field error={state.fieldErrors?.abdominalCircumferenceMm?.[0]} htmlFor="abdominalCircumferenceMm" label="CA (mm)">
              <Input
                id="abdominalCircumferenceMm"
                name="abdominalCircumferenceMm"
                onChange={(event) => setAcMm(event.target.value)}
                step="0.1"
                type="number"
                value={acMm}
              />
            </Field>
            <p className="pb-2 text-sm text-text-secondary">
              Percentil da CA:{" "}
              <span className="font-semibold text-text-primary">
                {growth.acPercentile.display}
              </span>
            </p>
          </div>
          <Field error={state.fieldErrors?.femurLengthMm?.[0]} htmlFor="femurLengthMm" label="CF (mm)">
            <Input
              id="femurLengthMm"
              name="femurLengthMm"
              onChange={(event) => setFlMm(event.target.value)}
              step="0.1"
              type="number"
              value={flMm}
            />
          </Field>
        </div>
        <div aria-live="polite" className="space-y-1 text-sm text-text-secondary">
          <p>
            IG corrigida:{" "}
            <span className="font-semibold text-text-primary">{correctedGa}</span>
          </p>
          <p>
            PFE: <span className="font-semibold text-text-primary">{efwDisplay}</span>
          </p>
          <p>
            Percentil do PFE:{" "}
            <span className="font-semibold text-text-primary">
              {growth.efwPercentile.display}
            </span>
          </p>
          {growth.efw.status === "OK" &&
          growth.gestationalAge.status === "UNAVAILABLE_MISSING_EXAM_DATE" ? (
            <p>Informe a data do exame para calcular os percentis.</p>
          ) : null}
          {growth.gestationalAge.status === "INCONSISTENT_EXAM_DATE" ? (
            <p>A data do exame é anterior à primeira ultrassonografia.</p>
          ) : null}
        </div>
        <p className="text-xs text-text-secondary">
          Resultados quantitativos, sem classificação de crescimento.
        </p>
      </Section>

      <Section title="6. Placenta">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field error={state.fieldErrors?.placentaLocation?.[0]} htmlFor="placentaLocation" label="Localização">
            <select
              className={selectClass}
              value={extra.placentaLocation}
              onChange={event => updateExtra("placentaLocation", event.target.value)}
              id="placentaLocation"
              name="placentaLocation"
            >
              <option value="">Não informado</option>
              <option value="ANTERIOR">Anterior</option>
              <option value="POSTERIOR">Posterior</option>
              <option value="FUNDAL">Fúndica</option>
              <option value="LATERAL">Lateral</option>
            </select>
          </Field>
          <Field error={state.fieldErrors?.placentaGrade?.[0]} htmlFor="placentaGrade" label="Grau">
            <select
              className={selectClass}
              value={extra.placentaGrade}
              onChange={event => updateExtra("placentaGrade", event.target.value)}
              id="placentaGrade"
              name="placentaGrade"
            >
              <option value="">Não informado</option>
              <option value="GRADE_0">0</option>
              <option value="I">I</option>
              <option value="II">II</option>
              <option value="III">III</option>
            </select>
          </Field>
        </div>
      </Section>

      <Section title="7. Líquido amniótico">
        <Field error={state.fieldErrors?.amnioticMethod?.[0]} htmlFor="amnioticMethod" label="Método">
          <select
            className={selectClass}
            id="amnioticMethod"
            name="amnioticMethod"
            onChange={(event) => setAmnioticMethod(event.target.value)}
            value={amnioticMethod}
          >
            <option value="">Não informado</option>
            <option value="MBV">MBV</option>
            <option value="ILA">ILA</option>
          </select>
        </Field>
        {amnioticMethod ? (
          <Field
            htmlFor="amnioticValue"
            error={state.fieldErrors?.amnioticValue?.[0]}
            label={amnioticMethod === "MBV" ? "Valor MBV" : "Valor ILA"}
          >
            <Input
              value={extra.amnioticValue}
              onChange={event => updateExtra("amnioticValue", event.target.value)}
              id="amnioticValue"
              name="amnioticValue"
              step="0.1"
              type="number"
            />
          </Field>
        ) : (
          <input name="amnioticValue" type="hidden" value="" />
        )}
        <p className="text-xs text-text-secondary">
          Escolha manual do método. Sem classificação oligo/poli nesta Sprint.
        </p>
      </Section>

      <div className="sticky bottom-0 border-t border-border bg-background/95 py-4 backdrop-blur">
        <div className="flex flex-wrap gap-2">
          <Button pending={pending} variant={testReportEnabled?"secondary":"primary"} type="submit">Salvar exame</Button>
          {testReportEnabled?<Button pending={pending} type="submit" name="intent" value="review-report">Salvar e revisar laudo de teste</Button>:null}
        </div>
      </div>
      </fieldset>
    </form>
  );
}
