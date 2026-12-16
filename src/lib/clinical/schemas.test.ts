import { describe, expect, it } from "vitest";
import { DUCTUS_PI_REQUIRED_MESSAGE } from "@/lib/clinical/ductus-assessment";
import {
  TRANSDUCER_RAW_COLLECTION_MAX,
  updateExamDraftSchema,
} from "@/lib/clinical/schemas";

const draftBase = {
  examId: "exam-1",
  bodyMovementsPresent: false,
  swallowingPresent: false,
  uterineArteryRightNotch: false,
  uterineArteryLeftNotch: false,
} as const;

describe("updateExamDraftSchema", () => {
  it("normalizes transverse + cephalic into cormic", () => {
    const parsed = updateExamDraftSchema.parse({
      examId: "exam-1",
      lie: "TRANSVERSE",
      presentation: "CEPHALIC",
      spineSide: "RIGHT",
      cephalicPoleSide: "LEFT",
      bodyMovementsPresent: false,
      swallowingPresent: "on",
    });
    expect(parsed.presentation).toBe("CORMIC");
    expect(parsed.spineSide).toBeNull();
    expect(parsed.bodyMovementsPresent).toBeNull();
    expect(parsed.swallowingPresent).toBe(true);
  });

  it("allows empty, single and combined transducers without a phrase", () => {
    const empty = updateExamDraftSchema.parse({
      ...draftBase,
      transducersUsed: [],
    });
    expect(empty.transducersUsed).toEqual([]);

    const both = updateExamDraftSchema.parse({
      ...draftBase,
      transducersUsed: ["ENDOCAVITARY", "CONVEX_MULTIFREQUENCY", "ENDOCAVITARY"],
      lie: "LONGITUDINAL",
      spineSide: "VARIABLE",
      placentaGrade: "GRADE_0",
    });
    expect(both.transducersUsed).toEqual([
      "ENDOCAVITARY",
      "CONVEX_MULTIFREQUENCY",
    ]);
    expect(both.spineSide).toBe("VARIABLE");
    expect(both.placentaGrade).toBe("GRADE_0");
  });

  it("treats missing transducersUsed as an empty collection", () => {
    const parsed = updateExamDraftSchema.parse({ ...draftBase });
    expect(parsed.transducersUsed).toEqual([]);
  });

  it("accepts a single valid transducer", () => {
    const parsed = updateExamDraftSchema.parse({
      ...draftBase,
      transducersUsed: "ENDOCAVITARY",
    });
    expect(parsed.transducersUsed).toEqual(["ENDOCAVITARY"]);
  });

  it("accepts both valid transducers", () => {
    const parsed = updateExamDraftSchema.parse({
      ...draftBase,
      transducersUsed: ["CONVEX_MULTIFREQUENCY", "ENDOCAVITARY"],
    });
    expect(parsed.transducersUsed).toEqual([
      "CONVEX_MULTIFREQUENCY",
      "ENDOCAVITARY",
    ]);
  });

  it("deduplicates transducers within the raw collection limit", () => {
    const parsed = updateExamDraftSchema.parse({
      ...draftBase,
      transducersUsed: Array.from(
        { length: TRANSDUCER_RAW_COLLECTION_MAX },
        (_, index) =>
          index % 2 === 0 ? "ENDOCAVITARY" : "CONVEX_MULTIFREQUENCY",
      ),
    });
    expect(parsed.transducersUsed).toEqual([
      "ENDOCAVITARY",
      "CONVEX_MULTIFREQUENCY",
    ]);
  });

  it("rejects an invalid transducer value", () => {
    const rejected = updateExamDraftSchema.safeParse({
      ...draftBase,
      transducersUsed: ["LINEAR"],
    });
    expect(rejected.success).toBe(false);
  });

  it("rejects an oversized raw collection before uniqueness collapse", () => {
    const rejected = updateExamDraftSchema.safeParse({
      ...draftBase,
      transducersUsed: Array.from(
        { length: TRANSDUCER_RAW_COLLECTION_MAX + 1 },
        () => "ENDOCAVITARY",
      ),
    });
    expect(rejected.success).toBe(false);
  });

  it("clears amniotic value when method is empty", () => {
    const parsed = updateExamDraftSchema.parse({
      examId: "exam-1",
      amnioticMethod: "",
      amnioticValue: "5.5",
      bodyMovementsPresent: false,
      swallowingPresent: false,
      uterineArteryRightNotch: false,
      uterineArteryLeftNotch: false,
    });
    expect(parsed.amnioticMethod).toBeNull();
    expect(parsed.amnioticValue).toBeNull();
  });

  it("rejects a selected ductus venosus without an IP", () => {
    const rejected = updateExamDraftSchema.safeParse({
      examId: "exam-1",
      ductusVenosusAssessed: true,
      ductusVenosusPi: "",
      bodyMovementsPresent: false,
      swallowingPresent: false,
      uterineArteryRightNotch: false,
      uterineArteryLeftNotch: false,
    });
    expect(rejected.success).toBe(false);
    if (!rejected.success) {
      expect(rejected.error.issues[0]?.message).toBe(DUCTUS_PI_REQUIRED_MESSAGE);
    }

    const accepted = updateExamDraftSchema.parse({
      examId: "exam-1",
      ductusVenosusAssessed: false,
      ductusVenosusPi: "",
      bodyMovementsPresent: false,
      swallowingPresent: false,
      uterineArteryRightNotch: false,
      uterineArteryLeftNotch: false,
    });
    expect(accepted.ductusVenosusAssessed).toBe(false);
    expect(accepted.ductusVenosusPi).toBeNull();
  });
});
