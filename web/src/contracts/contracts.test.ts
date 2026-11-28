import { describe, expect, it } from "vitest";
import {
  applicabilityResultSchema, clauseRelationshipSchema, geometryConstraintSchema, geometryInputsSchema,
  parcelEvidenceSchema, siteAnalysisSchema, siteQuerySchema, siteResolutionSchema, summarizeVerification,
  type ParcelEvidence, type Provenance, type SiteAnalysis,
} from "./index";

const official = { label: "Official record", kind: "official", url: "https://example.org/source", disclosure: "public" } satisfies Provenance;
const demo = { label: "Synthetic input", kind: "demo", disclosure: "public" } satisfies Provenance;
const query = { kind: "point", lat: 24, lon: 46 } as const;
const evidence: ParcelEvidence = {
  id: "p1", planNumber: null, parcelNumber: null, identityStatus: "unknown",
  provenance: null, geometry: null, areaM2: null, landUse: { valueAr: null, status: "unknown", provenance: null },
  edges: [],
};
const polygon = { type: "Polygon", coordinates: [[[46, 24], [47, 24], [47, 25], [46, 24]]] };
const analysis: SiteAnalysis = {
  site: { query, outcome: "match", matches: [{ ...evidence, identityStatus: "verified", provenance: official }] },
  guides: [{ parcelId: "p1", documentId: "d1", editionId: "e1", spatial: "unknown", status: "unknown",
    method: "none", missingEvidence: ["coverage"], provenance: null }],
  documents: [{ id: "d1", title: "Guide", issuer: "Issuer",
    edition: { id: "e1", label: "2026", effectiveDate: null, status: "verified", provenance: official } }],
  clauses: ["c1", "c2"].map((id) => ({ id, source: { documentId: "d1", editionId: "e1" },
    locator: { printedPage: 17, pdfPage: 9, section: null }, summary: "Requirement", status: "verified", provenance: official })),
  relationships: [], designFindings: [], gaps: ["coverage"],
  verification: { parcelIdentity: "verified", documentEdition: "verified", clauseCitation: "verified", geographicApplicability: "unknown" },
  overall: "unknown",
};
const relationship = {
  clauseIds: ["c1", "c2"], kind: "conflicting", status: "verified",
  explanationAr: "تعارض محتمل", precedenceRuleId: null, precedenceEvidence: null,
};

describe("site contracts", () => {
  it.each([[90, 180], [-90, -180]])("accepts geographic limits %s, %s", (lat, lon) => {
    expect(siteQuerySchema.safeParse({ kind: "point", lat, lon }).success).toBe(true);
  });
  it.each([[91, 46], [24, -181], [NaN, 46], [24, Infinity], ["24", 46]])("rejects invalid coordinates %s, %s", (lat, lon) => {
    expect(siteQuerySchema.safeParse({ kind: "point", lat, lon }).success).toBe(false);
  });
  it("preserves identifiers and Arabic suffixes without coercion", () => {
    const input = { kind: "plan-parcel", planNumber: "0001", parcelNumber: "002/ب" };
    expect(siteQuerySchema.parse(input)).toEqual(input);
    expect(siteQuerySchema.safeParse({ ...input, parcelNumber: 2 }).success).toBe(false);
    expect(siteQuerySchema.safeParse({ ...input, parcelNumber: " " }).success).toBe(false);
  });
  it.each([
    ["none", []], ["match", [evidence]], ["ambiguous", [evidence, { ...evidence, id: "p2" }]],
  ])("validates %s against distinct match count", (outcome, matches) => {
    expect(siteResolutionSchema.safeParse({ query, outcome, matches }).success).toBe(true);
    expect(siteResolutionSchema.safeParse({ query, outcome, matches: [evidence, evidence] }).success).toBe(false);
  });
  it("rejects a mismatched outcome and permits incomplete identity evidence", () => {
    expect(siteResolutionSchema.safeParse({ query, outcome: "match", matches: [] }).success).toBe(false);
    expect(parcelEvidenceSchema.parse(evidence)).toEqual(evidence);
    expect(parcelEvidenceSchema.safeParse({ ...evidence, identityStatus: "verified", provenance: demo }).success).toBe(false);
  });
});

describe("analysis verification", () => {
  it("preserves verified citations with unknown spatial applicability", () => {
    expect(siteAnalysisSchema.parse(analysis).overall).toBe("unknown");
    expect(siteAnalysisSchema.safeParse({ ...analysis, overall: "verified" }).success).toBe(false);
    expect(siteAnalysisSchema.safeParse({ ...analysis, verification: { ...analysis.verification, geographicApplicability: "verified" },
      overall: "verified" }).success).toBe(false);
  });
  it("keeps spatial overlap separate from verification and rejects verified unknown", () => {
    expect(applicabilityResultSchema.safeParse({ ...analysis.guides[0], spatial: "partial",
      method: "polygon-test", status: "verified", provenance: official }).success).toBe(true);
    expect(applicabilityResultSchema.safeParse({ ...analysis.guides[0], status: "verified", provenance: official }).success).toBe(false);
  });
  it("uses special demo and contradiction summary states independently", () => {
    expect(summarizeVerification({ ...analysis.verification, documentEdition: "demo" })).toBe("demo");
    expect(summarizeVerification({ ...analysis.verification, documentEdition: "demo", clauseCitation: "conflicting" })).toBe("conflicting");
    expect(summarizeVerification({ ...analysis.verification, geographicApplicability: "partial" })).toBe("partial");
  });
  it("validates official conflicts only with site evidence and keeps design findings separate", () => {
    expect(siteAnalysisSchema.safeParse({ ...analysis, relationships: [relationship] }).success).toBe(false);
    const covered = { ...analysis,
      guides: [{ ...analysis.guides[0], spatial: "inside", method: "official-record", status: "verified", provenance: official }],
      verification: { ...analysis.verification, geographicApplicability: "verified" }, overall: "verified",
    };
    const finding = { kind: "non-compliant", clauseId: "c1", explanationAr: "التصميم يحتاج تعديل" };
    expect(siteAnalysisSchema.safeParse({ ...covered, relationships: [relationship], designFindings: [finding] }).success).toBe(true);
    expect(siteAnalysisSchema.safeParse({ ...analysis, designFindings: [finding] }).success).toBe(false);
  });
  it("keeps demo conflicts illustrative and checks referral evidence", () => {
    const illustrative = { ...analysis, clauses: analysis.clauses.map((clause) => ({ ...clause, status: "demo", provenance: demo })),
      verification: { ...analysis.verification, clauseCitation: "demo" }, overall: "demo" };
    expect(siteAnalysisSchema.safeParse({ ...illustrative, relationships: [relationship] }).success).toBe(false);
    expect(siteAnalysisSchema.safeParse({ ...illustrative, relationships: [{ ...relationship, status: "demo" }] }).success).toBe(true);
    expect(clauseRelationshipSchema.safeParse({ ...relationship, referral: { authority: "Example", responsibilityEvidence: demo } }).success).toBe(false);
    expect(clauseRelationshipSchema.safeParse({ ...relationship, precedenceRuleId: "rule" }).success).toBe(false);
  });
});

describe("geometry contracts", () => {
  const input = { parcelId: "p1", parcel: polygon, floors: 2, floorHeightM: 3.2, buildingCount: 1,
    sources: { parcel: "demo", floors: "user", floorHeightM: "demo", buildingCount: "user" },
    setbacks: [{ edge: 0, metres: 0, source: "demo" }] };
  it("accepts a closed polygon and rejects invalid counts, rings, edges, and sources", () => {
    expect(geometryInputsSchema.safeParse(input).success).toBe(true);
    for (const value of [
      { ...input, floors: 0 }, { ...input, floorHeightM: Infinity }, { ...input, buildingCount: 1.5 },
      { ...input, parcel: { ...polygon, coordinates: [] } },
      { ...input, parcel: { ...polygon, coordinates: [[[46, 24], [47, 24], [47, 25], [46, 25]]] } },
      { ...input, setbacks: [{ edge: 3, metres: 0, source: "demo" }] },
      { ...input, setbacks: [{ edge: 0, metres: -1, source: "demo" }] },
      { ...input, setbacks: [{ edge: 0, metres: 1, source: { clauseId: "c1" } }] },
    ]) expect(geometryInputsSchema.safeParse(value).success).toBe(false);
  });
  it("checks regulatory constraint units and provenance", () => {
    const constraint = { id: "limit", clauseId: "c1", kind: "setback", value: 3, unit: "m",
      edgeRole: "front", streetNameAr: null, conditions: [], status: "verified", provenance: official };
    expect(geometryConstraintSchema.safeParse(constraint).success).toBe(true);
    expect(geometryConstraintSchema.safeParse({ ...constraint, unit: "percent" }).success).toBe(false);
    expect(geometryConstraintSchema.safeParse({ ...constraint, provenance: demo }).success).toBe(false);
  });
});
