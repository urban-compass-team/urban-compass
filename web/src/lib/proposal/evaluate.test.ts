import { describe, expect, it } from "vitest";
import { evaluateProposal, parseFieldValue, type ProposalValues } from "./evaluate";

const villa = (values: ProposalValues) =>
  evaluateProposal({ systemCode: "T3.1", activityId: "villa", values });
const apartment = (values: ProposalValues) =>
  evaluateProposal({ systemCode: "T4.1", activityId: "apartment", values });
const outcomeOf = (result: ReturnType<typeof evaluateProposal>, recordId: string) => {
  const finding = result.findings.find((entry) => entry.recordId === recordId);
  if (!finding) throw new Error(`No finding for ${recordId}`);
  return finding;
};

describe("evaluateProposal — villa on a T3.1 parcel", () => {
  // The team's own example: residential parcel 193, villa, 3 floors, 75% coverage, setbacks left empty.
  const example = villa({ landAreaM2: 1050.01, coveragePercent: 75, floors: 3 });

  it("flags coverage and floors and reports the measured excess", () => {
    const cov = outcomeOf(example, "T31-COV-SMALL");
    expect(cov.applicability).toBe("applicable");
    expect(cov.outcome).toBe("needs-change");
    expect(cov.measures[0]).toMatchObject({ value: 75, ok: false });
    expect(cov.measures[0].detailAr).toContain("157.5 م²");
    expect(outcomeOf(example, "T31-FLOORS").outcome).toBe("needs-change");
  });

  it("selects the coverage band from the land area and explains the other band", () => {
    const large = outcomeOf(example, "T31-COV-LARGE");
    expect(large.applicability).toBe("not-applicable");
    expect(large.outcome).toBeNull();
    expect(large.reasonAr).toContain("2500");
    const big = villa({ landAreaM2: 3000, coveragePercent: 45 });
    expect(outcomeOf(big, "T31-COV-SMALL").applicability).toBe("not-applicable");
    expect(outcomeOf(big, "T31-COV-LARGE").outcome).toBe("needs-change");
  });

  it("keeps empty inputs as missing, never as satisfied", () => {
    for (const id of ["T31-ANNEX-UPPER", "T31-SB-MAIN-GF", "T31-SB-REAR-UP", "T31-SB-SIDE2-UP", "T31-LOT-FRONT", "T31-PARKING"]) {
      const finding = outcomeOf(example, id);
      expect(finding.outcome, id).toBe("missing-input");
      expect(finding.missingFields.length, id).toBeGreaterThan(0);
    }
  });

  it("sends the ambiguous left-side rule to a specialist instead of evaluating it", () => {
    const side1 = outcomeOf(example, "T31-SB-SIDE1");
    expect(side1.applicability).toBe("applicable");
    expect(side1.outcome).toBe("needs-review");
    expect(side1.measures).toEqual([]);
  });

  it("computes the match ratio over the checked design rules only, with counts", () => {
    // Checked: coverage (fix), floors (fix). The lot area is a fact of the parcel, counted apart.
    expect(example.summary).toMatchObject({
      satisfied: 0, needsChange: 2, missingInput: 5, needsReview: 1, notApplicable: 1, unresolved: 0,
      checked: 2, prepared: 9, numericInGuide: 57,
    });
    expect(example.summary.ratio).toBe(0);
  });

  it("keeps the parcel's own facts (area, frontage) out of the ratio and reports them apart", () => {
    expect(outcomeOf(example, "T31-LOT-AREA").scope).toBe("parcel");
    expect(outcomeOf(example, "T31-LOT-FRONT").scope).toBe("parcel");
    expect(example.findings.filter(({ scope }) => scope === "parcel")).toHaveLength(2);
    // Area is fine, frontage not given yet.
    expect(example.summary.parcel).toEqual({ satisfied: 1, notMet: 0, missingInput: 1, total: 2, status: "incomplete" });
    expect(villa({ landAreaM2: 1050.01, frontageM: 30 }).summary.parcel.status).toBe("meets");
    // A 950 m² lot is below the 1,000 m² minimum: the parcel fails, the design ratio is untouched.
    const small = villa({ landAreaM2: 950, frontageM: 25, coveragePercent: 55, floors: 2 });
    expect(small.summary.parcel).toEqual({ satisfied: 1, notMet: 1, missingInput: 0, total: 2, status: "fails" });
    expect(outcomeOf(small, "T31-LOT-AREA").reasonAr).toContain("بيان القطعة");
    expect(small.summary).toMatchObject({ satisfied: 2, needsChange: 0, checked: 2 });
    expect(small.summary.ratio).toBe(1);
    // A failing parcel alone never produces a ratio.
    expect(villa({ landAreaM2: 950 }).summary.ratio).toBeNull();
  });

  it("reaches 100% only when every evaluable rule is satisfied, and still reports the review item", () => {
    const fixed = villa({
      landAreaM2: 1050.01, frontageM: 30, coveragePercent: 60, floors: 2, upperAnnexPercentOfGround: 40,
      frontShareWithin2mPercent: 30, rearSetbackM: 2, sideSetbackM: 2.2, parkingCount: 2,
    });
    expect(fixed.summary).toMatchObject({ satisfied: 7, needsChange: 0, missingInput: 0, needsReview: 1, checked: 7 });
    expect(fixed.summary.ratio).toBe(1);
    expect(fixed.summary.parcel.status).toBe("meets");
  });

  it("treats limits as inclusive and reports the shortfall for minimums", () => {
    const short = villa({ landAreaM2: 1050.01, rearSetbackM: 1.5 });
    const rear = outcomeOf(short, "T31-SB-REAR-UP");
    expect(rear.outcome).toBe("needs-change");
    expect(rear.measures[0].detailAr).toContain("0.5");
    expect(outcomeOf(villa({ landAreaM2: 1050.01, rearSetbackM: 2 }), "T31-SB-REAR-UP").outcome).toBe("satisfied");
  });

  it("leaves the coverage band unresolved when the land area is unknown", () => {
    const noArea = villa({ coveragePercent: 55 });
    for (const id of ["T31-COV-SMALL", "T31-COV-LARGE"]) {
      const finding = outcomeOf(noArea, id);
      expect(finding.applicability).toBe("unresolved");
      expect(finding.outcome).toBeNull();
      expect(finding.missingFields).toEqual(["landAreaM2"]);
    }
    expect(noArea.summary.unresolved).toBe(2);
    expect(noArea.summary.ratio).toBeNull();
  });

  it("reports the ratio as unavailable when nothing could be checked", () => {
    expect(villa({}).summary.ratio).toBeNull();
    expect(villa({}).summary.checked).toBe(0);
  });
});

describe("evaluateProposal — residential apartment building on a T4.1 parcel", () => {
  it("accepts the same 3 floors and 75% that fail for a villa, when a courtyard is provided", () => {
    const result = apartment({ landAreaM2: 900, openSpaceType: "courtyard", coveragePercent: 75, floors: 3, upperAnnexPercentOfLand: 0 });
    expect(outcomeOf(result, "T41-APT-COV-CY").outcome).toBe("satisfied");
    expect(outcomeOf(result, "T41-APT-COV-HOSH").applicability).toBe("not-applicable");
    expect(outcomeOf(result, "T41-APT-FLOORS").outcome).toBe("satisfied");
  });

  it("applies the lower limit with a yard, and leaves both limits unresolved until the type is chosen", () => {
    expect(outcomeOf(apartment({ openSpaceType: "yard", coveragePercent: 75 }), "T41-APT-COV-HOSH").outcome).toBe("needs-change");
    const open = apartment({ coveragePercent: 75 });
    expect(outcomeOf(open, "T41-APT-COV-CY").applicability).toBe("unresolved");
    expect(outcomeOf(open, "T41-APT-COV-HOSH").applicability).toBe("unresolved");
  });

  it("treats the apartment lot limits as parcel facts too", () => {
    const result = apartment({ landAreaM2: 950, frontageM: 70 });
    expect(result.summary.parcel).toEqual({ satisfied: 1, notMet: 1, missingInput: 0, total: 2, status: "fails" });
    expect(result.summary.checked).toBe(0);
  });

  it("checks both ends of a range", () => {
    expect(outcomeOf(apartment({ frontageM: 18 }), "T41-APT-LOT-W").outcome).toBe("needs-change");
    expect(outcomeOf(apartment({ frontageM: 70 }), "T41-APT-LOT-W").outcome).toBe("needs-change");
    expect(outcomeOf(apartment({ frontageM: 20 }), "T41-APT-LOT-W").outcome).toBe("satisfied");
    expect(outcomeOf(apartment({ floors: 1 }), "T41-APT-FLOORS").outcome).toBe("needs-change");
  });

  it("combines the checks of one record and counts the record once", () => {
    // Floors fine, annex too large: the record needs a change.
    expect(outcomeOf(apartment({ floors: 3, upperAnnexPercentOfLand: 12 }), "T41-APT-FLOORS").outcome).toBe("needs-change");
    // Floors fine, annex not given: incomplete, not satisfied.
    expect(outcomeOf(apartment({ floors: 3 }), "T41-APT-FLOORS").outcome).toBe("missing-input");
    const result = apartment({ unitCount: 2, smallestUnitM2: 90 });
    expect(outcomeOf(result, "T41-APT-RES-DEF").measures).toHaveLength(2);
    expect(result.summary.needsChange).toBe(1);
  });

  it("derives the required parking from the unit mix", () => {
    // 6 flats, 2 of them over 130 m² → 4 × 1 + 2 × 2 = 8 spaces.
    const short = outcomeOf(apartment({ unitCount: 6, unitsOver130: 2, parkingCount: 7 }), "T41-APT-PARK-COUNT");
    expect(short.outcome).toBe("needs-change");
    expect(short.measures[0]).toMatchObject({ value: 7, ok: false });
    expect(short.measures[0].limitAr).toContain("8");
    expect(outcomeOf(apartment({ unitCount: 6, unitsOver130: 2, parkingCount: 8 }), "T41-APT-PARK-COUNT").outcome).toBe("satisfied");
    expect(outcomeOf(apartment({ unitCount: 6, parkingCount: 8 }), "T41-APT-PARK-COUNT").outcome).toBe("missing-input");
  });

  it("does not evaluate parking from an impossible unit mix", () => {
    const bad = outcomeOf(apartment({ unitCount: 4, unitsOver130: 5, parkingCount: 20 }), "T41-APT-PARK-COUNT");
    expect(bad.outcome).toBe("missing-input");
    expect(bad.reasonAr).toContain("عدد الشقق");
  });
});

describe("evaluateProposal — coverage states (what the system can and cannot check)", () => {
  it("says there is no basis for a hangar, with no findings and no ratio", () => {
    const result = evaluateProposal({ systemCode: "T3.1", activityId: "hangar", values: { landAreaM2: 1050 } });
    expect(result.coverage.kind).toBe("no-basis");
    expect(result.findings).toEqual([]);
    expect(result.summary.ratio).toBeNull();
  });

  it("does not present an apartment building as checkable on a large-villas parcel", () => {
    const result = evaluateProposal({ systemCode: "T3.1", activityId: "apartment", values: { floors: 3 } });
    expect(result.coverage.kind).toBe("type-not-in-guide");
    expect(result.findings).toEqual([]);
  });

  it("distinguishes a development type the guide has but the demo has not prepared", () => {
    // T4.1 lists «فلة منفصلة», but its rules are not curated in this version.
    expect(evaluateProposal({ systemCode: "T4.1", activityId: "villa", values: {} }).coverage.kind).toBe("rules-not-prepared");
  });

  it("refuses to guess when the parcel has no known or supported building system", () => {
    expect(evaluateProposal({ systemCode: null, activityId: "villa", values: {} }).coverage.kind).toBe("no-system");
    expect(evaluateProposal({ systemCode: "T9.9", activityId: "villa", values: {} }).coverage.kind).toBe("no-guide");
  });

  it("names the source document and its unreviewed status on a ready check", () => {
    const result = villa({});
    expect(result.coverage.kind).toBe("ready");
    expect(result.source).toMatchObject({ id: "WH-T3.1-v4.0", documentVersion: "4.0", humanReviewed: false });
    expect(result.findings.every(({ evidenceStatus }) => evidenceStatus === "partial")).toBe(true);
  });
});

describe("parseFieldValue", () => {
  const number = { id: "coveragePercent", labelAr: "", kind: "number", max: 100 } as const;
  const integer = { id: "floors", labelAr: "", kind: "number", integer: true } as const;

  it("reads Arabic digits and the Arabic decimal separator", () => {
    expect(parseFieldValue(number, "٧٥")).toEqual({ value: 75 });
    expect(parseFieldValue(number, "٦٢٫٥")).toEqual({ value: 62.5 });
    expect(parseFieldValue(number, " 60 ")).toEqual({ value: 60 });
  });

  it("treats an empty field as missing, not zero", () => {
    expect(parseFieldValue(number, "")).toEqual({ value: null });
    expect(parseFieldValue(number, "   ")).toEqual({ value: null });
  });

  it("rejects values that cannot be a measurement", () => {
    for (const raw of ["abc", "-5", "120", "1e3", "1,5,2"]) {
      expect(parseFieldValue(number, raw).errorAr, raw).toBeTruthy();
      expect(parseFieldValue(number, raw).value, raw).toBeNull();
    }
    expect(parseFieldValue(integer, "2.5").errorAr).toBeTruthy();
    expect(parseFieldValue(integer, "3")).toEqual({ value: 3 });
  });

  it("accepts only the listed options of a select", () => {
    const select = { id: "openSpaceType", labelAr: "", kind: "select", options: [{ value: "yard", labelAr: "حوش" }] } as const;
    expect(parseFieldValue(select, "yard")).toEqual({ value: "yard" });
    expect(parseFieldValue(select, "")).toEqual({ value: null });
    expect(parseFieldValue(select, "other").value).toBeNull();
  });
});
