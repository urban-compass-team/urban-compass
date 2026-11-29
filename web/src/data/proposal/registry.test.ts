import { describe, expect, it } from "vitest";
import { activities, guides, recordOf, ruleSets, type FieldId } from "./registry";

const fieldsOf = (check: (typeof ruleSets)[number]["rules"][number]["checks"][number]): FieldId[] =>
  check.kind === "parking-per-unit" ? ["unitCount", "unitsOver130", "parkingCount"] : [check.field];

describe("proposal registry", () => {
  it("offers the three agreed activities, in order", () => {
    expect(activities.map(({ labelAr }) => labelAr)).toEqual(["فيلا", "عمارة سكنية", "هنجر"]);
  });

  it("asks for no inputs where there is nothing to check them against", () => {
    const hangar = activities.find(({ id }) => id === "hangar")!;
    expect(hangar.fields).toEqual([]);
    expect(hangar.developmentTypeIds).toEqual([]);
  });

  it("binds every rule set to a copied guide, a development type it lists, and records that apply to it", () => {
    for (const set of ruleSets) {
      const guide = guides.find(({ document }) => document.id === set.documentId)!;
      expect(guide.document.code).toBe(set.systemCode);
      expect(guide.developmentTypes.map(({ id }) => id)).toContain(set.developmentTypeId);
      expect(new Set(set.rules.map(({ recordId }) => recordId)).size).toBe(set.rules.length);
      for (const rule of set.rules) {
        expect(guide.records.map(({ id }) => id), rule.recordId).toContain(rule.recordId);
        expect(recordOf(rule.recordId).appliesTo, rule.recordId).toContain(set.developmentTypeId);
      }
    }
  });

  it("collects every input a rule needs, and no input that no rule uses", () => {
    for (const set of ruleSets) {
      const activity = activities.find(({ developmentTypeIds }) => developmentTypeIds.includes(set.developmentTypeId))!;
      const asked = new Set(activity.fields.map(({ id }) => id));
      const used = new Set(set.rules.flatMap((rule) => [
        ...rule.checks.flatMap(fieldsOf),
        ...(rule.when ? [rule.when.field] : []),
        ...rule.checks.flatMap((check) => (check.kind !== "parking-per-unit" && "percentOf" in check && check.percentOf ? [check.percentOf] : [])),
      ]));
      expect([...used].filter((field) => !asked.has(field)), `${activity.id}: needed but not asked`).toEqual([]);
      expect([...asked].filter((field) => !used.has(field)), `${activity.id}: asked but unused`).toEqual([]);
    }
  });

  it("takes each numeric limit from the record's structured constraint", () => {
    for (const set of ruleSets) {
      for (const rule of set.rules) {
        const constraint = recordOf(rule.recordId).constraint as { comparator: string; value: number; valueMax?: number } | null;
        const [first] = rule.checks;
        if (!first || first.kind === "parking-per-unit") continue;
        if (first.kind === "range") expect([first.min, first.max], rule.recordId).toEqual([constraint?.value, constraint?.valueMax]);
        else expect([first.kind, first.limit], rule.recordId).toEqual([constraint?.comparator, constraint?.value]);
      }
    }
  });

  it("pins the limits that the source states only in prose", () => {
    expect(recordOf("T41-APT-FLOORS").conditionText).toContain("ملاحق علوية بنسبة 10% من مساحة الأرض");
    expect(recordOf("T41-APT-RES-DEF").conditionText).toContain("لا تقل مساحة الوحدة عن 100 م²");
    expect(recordOf("T41-APT-PARK-COUNT").conditionText).toBe("موقف واحد لكل شقة مساحتها 130 م² أو أقل، وموقفان لكل شقة أكبر من 130 م².");
    expect(recordOf("T31-COV-SMALL").conditionText).toContain("2,500 م² أو أقل");
    expect(recordOf("T31-COV-LARGE").conditionText).toContain("أكبر من 2,500 م²");
  });

  it("does not auto-evaluate the left-side rule whose source wording is recorded as inconsistent", () => {
    const rule = ruleSets[0].rules.find(({ recordId }) => recordId === "T31-SB-SIDE1")!;
    expect(rule.checks).toEqual([]);
    expect(recordOf("T31-SB-SIDE1")).toHaveProperty("documentNote");
  });
});
