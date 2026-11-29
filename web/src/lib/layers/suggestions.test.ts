import { describe, expect, it } from "vitest";
import { requirementSetSummaries } from "@/lib/requirements/catalog";
import { authorityNameKey, documentInputSchema } from "./model";
import { registerSuggestions } from "./suggestions";

describe("registerSuggestions", () => {
  const suggestions = registerSuggestions();

  it("offers every requirement set under its issuing authority, once", () => {
    const offered = suggestions.flatMap(({ nameAr, documents }) =>
      documents.filter(({ requirementSet }) => requirementSet).map(({ registerId }) => ({ nameAr, registerId })));
    const sets = requirementSetSummaries();
    expect(offered.map(({ registerId }) => registerId).sort()).toEqual(sets.map(({ id }) => id).sort());
    for (const { nameAr, registerId } of offered) {
      const set = sets.find(({ id }) => id === registerId)!;
      expect(authorityNameKey(nameAr)).toBe(authorityNameKey(set.issuer));
    }
  });

  it("adds the Sports Boulevard Foundation, which has requirement sets but no register entry", () => {
    const sports = suggestions.find(({ nameAr }) => nameAr === "مؤسسة المسار الرياضي");
    expect(sports?.documents.every(({ registerId }) => registerId?.startsWith("RQ-"))).toBe(true);
    expect(sports?.documents.length).toBeGreaterThan(0);
  });

  it("produces documents the API accepts once the display-only fields are dropped", () => {
    for (const { documents } of suggestions) {
      for (const { requirementSet: _display, ...document } of documents) {
        void _display;
        const parsed = documentInputSchema.safeParse({ ...document, status: "partial", note: "" });
        expect(parsed.success, `${document.registerId}: ${parsed.error?.issues[0]?.message}`).toBe(true);
      }
    }
  });

  it("labels requirement sets with their code and record count", () => {
    const set = suggestions.flatMap(({ documents }) => documents).find(({ requirementSet }) => requirementSet?.code === "T2.1");
    expect(set?.requirementSet?.requirements).toBeGreaterThan(0);
    expect(set?.edition).toContain("الإصدار");
  });
});
