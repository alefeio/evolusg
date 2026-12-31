/** Presentation only: clinical dates are civil dates stored at UTC midnight. */
type EpisodeDisplay = {
  id: string;
  lmp: Date | null;
  datingUltrasoundDate: Date | null;
  datingUltrasoundGaWeeks: number | null;
  datingUltrasoundGaDays: number | null;
  gravidity: number | null;
  parity: number | null;
  abortions: number | null;
  createdAt: Date;
};

export function displayCivilDate(value: Date | null): string {
  if (!value || !Number.isFinite(value.getTime())) return "Não informada";
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" }).format(value);
}

export function displayDatingAge(weeks: number | null, days: number | null): string {
  if (weeks === null) return "Não informada";
  if (days === null) return `${weeks}s (dias não informados)`;
  return `${weeks}s ${days}d`;
}

export function describeEpisode(episode: EpisodeDisplay) {
  const datingAge = displayDatingAge(episode.datingUltrasoundGaWeeks, episode.datingUltrasoundGaDays);
  const gpa = [episode.gravidity, episode.parity, episode.abortions]
    .map((value) => value ?? "—")
    .join("/");
  const registered = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Belem",
    dateStyle: "short",
    timeStyle: "short",
  }).format(episode.createdAt);
  const datingComplete = Boolean(
    episode.datingUltrasoundDate &&
      episode.datingUltrasoundGaWeeks !== null,
  );
  const reference = episode.id.slice(0, 8);
  const details = [
    episode.datingUltrasoundDate ? `1ª USG ${displayCivilDate(episode.datingUltrasoundDate)}` : "Sem data da 1ª USG",
    episode.lmp ? `DUM ${displayCivilDate(episode.lmp)}` : null,
    datingAge !== "Não informada" ? `IG inicial ${datingAge}` : null,
    `G/P/A ${gpa}`,
    `Cadastro ${registered}`,
    `Ref. ${reference}`,
  ].filter(Boolean).join(" · ");
  return { label: details, datingAge, gpa, registered, reference, datingComplete, usesDefaultDays: datingComplete && episode.datingUltrasoundGaDays === null };
}
