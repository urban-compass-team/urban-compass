import { describe, expect, it, vi } from "vitest";
import { type CoverageArea, type ParcelEvidence, type Provenance, type SiteResolution, type SourceDocument } from "../contracts";
import { createSiteAnalyzer, publicConflictEvidence } from "./analyzeSite";
import { createTrack4Demo } from "../data/track4Demo";

const source = { label: "Test evidence", kind: "official", disclosure: "public", url: "https://example.org/guide.pdf" } satisfies Provenance;
const demoSource = { label: "Demo", kind: "demo", disclosure: "public" } satisfies Provenance;
const box = (west: number, east: number): NonNullable<ParcelEvidence["geometry"]> => ({
  type: "Polygon", coordinates: [[[west, 24], [east, 24], [east, 25], [west, 25], [west, 24]]],
});
const parcel = {
  id: "irqah-test", planNumber: "0001", parcelNumber: "002/ب", identityStatus: "verified",
  provenance: source, geometry: box(46, 47), areaM2: null,
  landUse: { valueAr: "سكني", status: "verified", provenance: source }, edges: [],
} satisfies ParcelEvidence;
const resolution: SiteResolution = { query: { kind: "point", lat: 24.1, lon: 46.1 }, outcome: "match", matches: [parcel] };
const document = { id: "guide", title: "Guide", issuer: "Test issuer",
  edition: { id: "ed-2026", label: "2026", status: "verified", effectiveDate: null, provenance: source },
} satisfies SourceDocument;
const coverage = { id: "scope", source: { documentId: "guide", editionId: "ed-2026" },
  status: "verified", provenance: source, geometry: box(45, 48),
} satisfies CoverageArea;
const row = (id: string) => ({
  id, documentId: "guide", page: 17, pdfPage: 9, section: "1.1", conditions: "Same frontage",
  summary: "Test requirement", exceptions: null, textVerificationStatus: "verified",
  citation: { documentId: "guide", edition: "2026", url: "https://example.org/guide.pdf#page=9", page: 17, section: "1.1" },
});
const clauseId = (id: string) => JSON.stringify(["guide", "ed-2026", id]);
const condition = (id: string, conditionId = "frontage-a") => ({
  clauseId: clauseId(id), parcelId: parcel.id, intendedUse: "residential", conditionId, provenance: source,
});
const conditions = [condition("a"), condition("b")];
const track3 = {
  retrieveRules: vi.fn(() => ({ clauses: [row("a"), row("b")], coverage: [{ documentId: "guide", review: { overall: "verified" } }] })),
  relateClauses: vi.fn(() => [{ clauseIds: ["a", "b"], kind: "conflicting", status: "verified", privateCaseNote: "internal" }]),
};
const evidence = { coverageAreas: [coverage], documents: [document], track3 };

describe("deterministic site analysis", () => {
  it("uses verified parcel, condition, coverage and citation evidence independently", () => {
    const analyzeSite = createSiteAnalyzer({ ...evidence, conditions });
    const result = analyzeSite(resolution, "residential");
    expect(result.applicableClauseIds).toEqual(["a", "b"].map(clauseId));
    expect(result.guides[0]).toMatchObject({ spatial: "inside", status: "verified" });
    expect(result.clauses[0]).toMatchObject({ status: "verified", locator: { printedPage: 17, pdfPage: 9, section: "1.1" } });
    expect(result.documents[0].edition.id).toBe("ed-2026");
    expect(result.landUsePermissibility).toBe("unknown");
    expect(analyzeSite(resolution, "residential")).toEqual(result);
  });

  it.each(["outside-parcel", "no-plan-match", "ambiguous"] as const)("preserves %s without rule retrieval", (scenario) => {
    track3.retrieveRules.mockClear();
    const site = createTrack4Demo(scenario).site;
    const result = createSiteAnalyzer(evidence)(site, "residential");
    expect(result.site).toEqual(site);
    expect(result.guides).toEqual([]);
    expect(result.overall).toBe("unknown");
    expect(track3.retrieveRules).not.toHaveBeenCalled();
  });

  it.each([["unknown", null], ["partial", box(46.5, 48)]] as const)("preserves %s geography and verified citations", (spatial, geometry) => {
    const result = createSiteAnalyzer({ ...evidence, conditions, coverageAreas: [{ ...coverage, geometry }] })(resolution, "residential");
    expect(result.guides[0].spatial).toBe(spatial);
    expect(result.verification.clauseCitation).toBe("verified");
    expect(result.applicableClauseIds).toEqual([]);
    expect(result.relationships[0].kind).toBe("unresolved");
  });

  it("excludes a verified guide outside Irqah's parcel and never retrieves its verified clause", () => {
    track3.retrieveRules.mockClear();
    const result = createSiteAnalyzer({ ...evidence, coverageAreas: [{ ...coverage, geometry: box(48, 49) }] })(resolution, "residential");
    expect(result.guides[0]).toMatchObject({ spatial: "outside", status: "verified" });
    expect(result.clauses).toEqual([]);
    expect(track3.retrieveRules).not.toHaveBeenCalled();
  });

  it("returns incomplete output for a missing or inconsistent edition", () => {
    const missing = createSiteAnalyzer({ ...evidence, documents: [] })(resolution, "residential");
    expect(missing.guides[0]).toMatchObject({ editionId: null, spatial: "unknown" });
    expect(missing.gaps.join(" ")).toContain("ed-2026");
    const inconsistent = createSiteAnalyzer({ ...evidence, documents: [{ ...document, edition: { ...document.edition, label: "2025" } }] })(resolution, "residential");
    expect(inconsistent.clauses).toEqual([]);
    expect(inconsistent.gaps.join(" ")).toContain("تعذر مطابقة مرجع البند");
  });

  it("rejects a citation on a different PDF even with a matching edition label", () => {
    const clause = row("a");
    const reader = { ...track3, retrieveRules: () => ({
      clauses: [{ ...clause, citation: { ...clause.citation, url: "https://example.org/other.pdf#page=9" } }],
      coverage: [{ documentId: "guide", review: { overall: "verified" } }],
    }) };
    const result = createSiteAnalyzer({ ...evidence, track3: reader, conditions })(resolution, "residential");
    expect(result.clauses).toEqual([]);
    expect(result.gaps.join(" ")).toContain("لا يطابق مصدر الإصدار");
  });

  it("keeps demo conflicts illustrative", () => {
    const result = createSiteAnalyzer({
      ...evidence, coverageAreas: [{ ...coverage, status: "demo", provenance: demoSource }],
    })(resolution, "residential");
    expect(result.relationships[0]).toMatchObject({ status: "demo", kind: "conflicting", precedenceRuleId: null });
    expect(result.applicableClauseIds).toEqual([]);
    expect(publicConflictEvidence(result)[0].finalDeterminationPending).toBe(false);
  });

  it("requires the same evidenced condition and only discloses public sources", () => {
    const result = createSiteAnalyzer({ ...evidence, conditions })(resolution, "residential");
    expect(result.relationships[0]).toMatchObject({ kind: "conflicting", status: "verified", precedenceRuleId: null });
    expect(publicConflictEvidence(result)[0]).toMatchObject({ finalDeterminationPending: true, citations: [
      { clause: { locator: { printedPage: 17 } } }, { clause: { locator: { printedPage: 17 } } },
    ] });
    expect(JSON.stringify(publicConflictEvidence(result))).not.toContain("privateCaseNote");
    const different = createSiteAnalyzer({ ...evidence, conditions: [condition("a"), condition("b", "frontage-b")] })(resolution, "residential");
    expect(different.relationships[0].kind).toBe("unresolved");
    const restricted = createSiteAnalyzer({ ...evidence, conditions, documents: [
      { ...document, edition: { ...document.edition, provenance: { ...source, disclosure: "restricted" } } },
    ] })(resolution, "residential");
    expect(publicConflictEvidence(restricted)[0].citations).toEqual([]);
  });

  it("keeps evidenced design non-compliance separate and never assumes permission from land use", () => {
    const analyzeSite = createSiteAnalyzer({ ...evidence, conditions,
      designAssessments: [{ ...condition("a"), result: "non-compliant" }] });
    expect(analyzeSite(resolution, "residential").designFindings).toEqual([expect.objectContaining({ kind: "non-compliant", clauseId: clauseId("a") })]);
    expect(analyzeSite(resolution, "commercial")).toMatchObject({ designFindings: [], landUsePermissibility: "unknown",
      applicableClauseIds: [], overall: "unknown" });
  });
});
