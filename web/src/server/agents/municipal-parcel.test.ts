import { expect, it, vi } from "vitest";
import { parcelEvidenceSchema, type SourceDocument } from "../../contracts";
import { createSiteAnalyzer } from "../../lib/analyzeSite";
import { adaptMunicipalParcelCard } from "./municipal-parcel";
import { createUrbanComplianceAgent } from "./compliance";

vi.mock("server-only", () => ({}));

// Relevant fields from Track 2 PR #28. The adapter does not own the upstream fixture.
const url = "https://mapservice.alriyadh.gov.sa/geoportal/geomap";
const card = {
  id: "318872", planNumber: "3164", parcelNumber: "193", areaM2: 1050.005053,
  identityStatus: "verified", geometry: null,
  source: { id: "riyadh-portal-card", label: "بطاقة القطعة في بوابة أمانة الرياض", url },
  landUse: { valueAr: "سكني", status: "verified", provenance: { sourceId: "riyadh-portal-card", url } },
  classification: { value: "T3.1", labelAr: "المقطع السكني (فلل كبيرة)", status: "verified", sourceId: "riyadh-portal-card" },
};
const coverage = [{
  documentId: "wadi-hanifa-t31", editionId: null,
  parcelLink: { parcelId: card.id, sourceId: card.source.id, method: "official-record", status: "verified", spatial: "inside" },
}];
const resolve = (parcel = adaptMunicipalParcelCard(card, coverage, "public")) => ({
  outcome: "match" as const, query: { kind: "plan-parcel" as const, planNumber: "3164", parcelNumber: "193" },
  matches: [parcel],
});
const emptyReader = { retrieveRules: () => ({ clauses: [], coverage: [] }), relateClauses: () => [] };
const agent = createUrbanComplianceAgent(async () => undefined);

it("preserves the official category and family on a geometry-free parcel and gives the exact public answer", async () => {
  const site = resolve();
  expect(site.matches[0]).toMatchObject({
    geometry: null,
    landUse: { valueAr: "سكني" },
    buildingCategory: { code: "T3.1", descriptionAr: "فلل كبيرة", status: "verified", provenance: { url, disclosure: "public" } },
    guideFamilyAssignments: [{ familyId: "wadi-hanifa-t31", code: "T3.1", method: "official-record", status: "verified", provenance: { url } }],
  });
  const analysis = createSiteAnalyzer({ documents: [], coverageAreas: [], track3: emptyReader })(site, "commercial");
  expect(analysis.guides).toMatchObject([{
    documentId: "wadi-hanifa-t31", editionId: null, spatial: "unknown", status: "unknown", method: "official-record",
  }]);
  expect(analysis.verification.documentEdition).toBe("unknown");
  expect(analysis.applicableClauseIds).toEqual([]);
  const result = await agent({ analysis, question: "وش فئة البناء؟" });
  expect(result.answerAr).toBe([
    "الاستخدام المسجل: سكني.",
    "فئة البناء المسجلة: T3.1 — فلل كبيرة.",
    "تربط بطاقة البلدية القطعة بعائلة دليل T3.1.",
    "تحديد الإصدار الحاكم والاشتراطات الرقمية المنطبقة يتطلب أدلة خاصة بهذه القطعة والعمل المقترح.",
  ].join("\n"));
  expect(result.municipalFacts.map(({ sourceUrl }) => sourceUrl)).toEqual([url, url, url]);
  expect(result.citations).toEqual([]);
});

it("finds only the matching family as a review reference, even with a verified edition and verified text", async () => {
  const editionUrl = "https://example.org/test-t31.pdf";
  const known: SourceDocument = {
    id: "wadi-hanifa-t31", title: "Test edition", issuer: "Fixture issuer",
    edition: { id: "test-edition", label: "test", effectiveDate: null, status: "verified",
      provenance: { label: "Test", kind: "official", url: editionUrl, disclosure: "public" } },
  };
  const retrieveRules = vi.fn(() => ({
    clauses: [{ id: "test-setback", documentId: known.id, page: 1, pdfPage: 1, section: "A",
      conditions: "شروط الارتداد", exceptions: null, summary: "مرجع الارتداد للتحقق",
      textVerificationStatus: "verified",
      citation: { documentId: known.id, edition: "test", url: editionUrl + "#page=1", page: 1, section: "A" } }],
    coverage: [{ documentId: known.id, review: { overall: "verified" } }],
  }));
  const analyze = createSiteAnalyzer({ coverageAreas: [], documents: [known, { ...known, id: "SRC-01" }],
    track3: { ...emptyReader, retrieveRules } });
  const result = analyze(resolve(), "residential");
  expect(retrieveRules).toHaveBeenCalledExactlyOnceWith({ documentIds: [known.id], use: "residential" });
  expect(result.guides[0]).toMatchObject({ editionId: "test-edition", spatial: "unknown", status: "unknown" });
  expect(result.clauses[0].status).toBe("verified");
  expect(result.applicableClauseIds).toEqual([]);
  const output = await agent({ analysis: result, question: "وش الارتدادات؟" });
  expect(output.answerAr).toContain("انطباقه غير مؤكد");
  expect(output.citations[0]).toMatchObject({ applicability: "potential", editionId: "test-edition" });
  const restricted = adaptMunicipalParcelCard(card, coverage, "restricted");
  expect((await agent({ analysis: analyze(resolve(restricted), "residential"), question: "وش الارتدادات؟" })).citations).toEqual([]);
});

it("accepts legacy parcels and never presents restricted category or DEMO evidence as confirmed", async () => {
  const legacy = adaptMunicipalParcelCard({ ...card, classification: undefined }, coverage, "public");
  expect(parcelEvidenceSchema.parse(legacy).buildingCategory).toBeUndefined();
  expect(legacy.guideFamilyAssignments).toEqual([]);
  const analyze = createSiteAnalyzer({ coverageAreas: [], documents: [], track3: emptyReader });
  const restricted = adaptMunicipalParcelCard(card, coverage, "restricted");
  const response = await agent({ analysis: analyze(resolve(restricted), "residential"), question: "وش فئة البناء؟" });
  expect(response.municipalFacts).toEqual([]);
  expect(response.answerAr).not.toContain("T3.1");
  const official = adaptMunicipalParcelCard(card, coverage, "public");
  const provenance = { label: "DEMO", kind: "demo", disclosure: "public" } as const;
  const demo = {
    ...official, identityStatus: "demo" as const, provenance,
    landUse: { valueAr: null, status: "unknown" as const, provenance: null },
    buildingCategory: { ...official.buildingCategory!, status: "demo" as const, provenance },
    guideFamilyAssignments: official.guideFamilyAssignments!.map((family) => ({ ...family, status: "demo" as const, provenance })),
  };
  expect(parcelEvidenceSchema.safeParse({ ...demo, buildingCategory: official.buildingCategory }).success).toBe(false);
  const demoAnalysis = analyze(resolve(demo), "residential");
  expect(demoAnalysis.overall).toBe("demo");
  expect(demoAnalysis.guides[0].status).toBe("demo");
  expect((await agent({ analysis: demoAnalysis, question: "وش فئة البناء؟" })).municipalFacts).toEqual([]);
});
