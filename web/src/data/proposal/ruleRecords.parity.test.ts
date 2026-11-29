// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import extract from "./rule-records.json" with { type: "json" };

type SourceFile = {
  metadata: { document: Record<string, unknown>; extraction: { humanReviewed: boolean } };
  developmentTypes: { id: string; nameAr: string }[];
  requirements: { id: string; appliesTo: string[]; constraint: unknown }[];
};

// The structured requirement files live at the repository root, outside `web/`,
// so the app ships a small copy. This test is what keeps that copy honest.
const readSource = (path: string): SourceFile =>
  JSON.parse(readFileSync(new URL(`../../../../${path}`, import.meta.url), "utf8"));

describe("rule-records.json is a faithful copy of the structured requirement files", () => {
  for (const guide of extract.guides) {
    const source = readSource(guide.sourceFile);

    it(`${guide.document.id}: every copied record equals its source record`, () => {
      for (const record of guide.records) {
        expect(source.requirements.find(({ id }) => id === record.id), record.id).toEqual(record);
      }
    });

    it(`${guide.document.id}: document identity, review state and development types match`, () => {
      for (const [key, value] of Object.entries(guide.document)) {
        expect(source.metadata.document[key], key).toEqual(value);
      }
      expect(source.metadata.extraction.humanReviewed).toBe(guide.humanReviewed);
      expect(source.developmentTypes.map(({ id, nameAr }) => ({ id, nameAr }))).toEqual(guide.developmentTypes);
    });

    it(`${guide.document.id}: the counts behind the completeness line match`, () => {
      for (const [type, stats] of Object.entries(guide.stats)) {
        const rows = source.requirements.filter(({ appliesTo }) => appliesTo.includes(type) || appliesTo.includes("all"));
        expect(rows.length).toBe(stats.requirements);
        expect(rows.filter(({ constraint }) => constraint).length).toBe(stats.withNumericConstraint);
      }
    });
  }

  it("no copied record claims more than partial evidence", () => {
    for (const guide of extract.guides) {
      expect(guide.humanReviewed).toBe(false);
      for (const record of guide.records) expect(record.evidenceStatus).toBe("partial");
    }
  });
});
