import { describe, expect, it } from "vitest";
import { describeEpisode, displayCivilDate } from "./episode-display";

const episode = {
  id: "synthetic-episode",
  lmp: new Date("2026-02-01T00:00:00.000Z"),
  datingUltrasoundDate: new Date("2026-03-01T00:00:00.000Z"),
  datingUltrasoundGaWeeks: 8,
  datingUltrasoundGaDays: 0,
  gravidity: 1,
  parity: 0,
  abortions: 0,
  createdAt: new Date("2026-03-02T12:00:00.000Z"),
};

describe("gestational context display (not clinical calculations)", () => {
  it("preserves the civil day regardless of the server timezone", () => {
    expect(displayCivilDate(episode.lmp)).toBe("01/02/2026");
    expect(describeEpisode(episode).label).toContain("1ª USG 01/03/2026");
  });
  it("preserves zero as known and distinguishes null", () => {
    expect(describeEpisode(episode).gpa).toBe("1/0/0");
    expect(describeEpisode(episode).datingAge).toBe("8s 0d");
    expect(describeEpisode({...episode, parity: null}).gpa).toBe("1/—/0");
  });
  it("does not invent missing context dates or age", () => {
    const old = {...episode, lmp: null, datingUltrasoundDate: null, datingUltrasoundGaDays: null};
    expect(displayCivilDate(old.lmp)).toBe("Não informada");
    expect(describeEpisode(old).datingComplete).toBe(false);
    expect(describeEpisode(old).datingAge).toBe("8s (dias não informados)");
    expect(describeEpisode({...old, datingUltrasoundGaWeeks: null}).datingAge).toBe("Não informada");
    expect(describeEpisode({...episode, datingUltrasoundGaDays: null}).usesDefaultDays).toBe(true);
    expect(describeEpisode({...episode, datingUltrasoundGaDays: null}).datingComplete).toBe(true);
    expect(describeEpisode(old).label).toContain("Sem data da 1ª USG");
  });
});
