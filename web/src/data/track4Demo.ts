import { z } from "zod";
import {
  applicabilityResultSchema, clauseRelationshipSchema, clauseSchema, coverageAreaSchema, geometryConstraintSchema, geometryInputsSchema,
  polygonSchema, siteAnalysisSchema, siteQuerySchema, siteResolutionSchema, summarizeVerification,
  type ApplicabilityResult, type Clause, type ClauseRelationship, type GeometryInputs,
  type ParcelEvidence, type Provenance, type SourceDocument, type Verification,
} from "../contracts";
import fixture from "./fixtures/track4-demo.json";

const scenarioSchema = z.strictObject({
  query: siteQuerySchema,
  parcelIds: z.array(z.string().startsWith("demo-")),
  scope: z.enum(["inside", "unknown"]),
});
const scenarioNames = z.enum(["success", "outside-parcel", "no-plan-match", "ambiguous", "unknown-scope", "conflicting-sources"]);
const data = z.strictObject({
  status: z.literal("demo"), parcelGeometry: polygonSchema,
  scenarios: z.record(scenarioNames, scenarioSchema),
}).parse(fixture);

export type DemoScenario = z.infer<typeof scenarioNames>;
export const demoScenarios = scenarioNames.options;
const provenance = { label: "نموذج توضيحي", kind: "demo", disclosure: "public" } satisfies Provenance;
const source = { documentId: "demo-guide", editionId: "demo-edition" };
const geometry = data.parcelGeometry;

function parcel(id: string): ParcelEvidence {
  return {
    id, planNumber: "0001", parcelNumber: id === "demo-p1" ? "002/ب" : "003",
    identityStatus: "demo", provenance, geometry, areaM2: null,
    landUse: { valueAr: null, status: "unknown", provenance: null },
    edges: [{ index: 0, polygonIndex: 0, role: "front", streetNameAr: null }],
  };
}

export function createTrack4Demo(scenario: DemoScenario) {
  const { query, parcelIds, scope } = data.scenarios[scenario];
  const matches = parcelIds.map(parcel);
  const site = siteResolutionSchema.parse({
    query, matches, outcome: matches.length === 0 ? "none" : matches.length === 1 ? "match" : "ambiguous",
  });
  const selected = matches.length === 1 ? matches[0] : undefined;
  const documents: SourceDocument[] = selected ? [{
    id: source.documentId, title: "دليل توضيحي", issuer: null,
    edition: { id: source.editionId, label: null, effectiveDate: null, status: "demo", provenance },
  }] : [];
  const coverage = selected ? [coverageAreaSchema.parse({
    id: "demo-coverage", source, geometry: scope === "inside" ? geometry : null,
    status: "demo", provenance,
  })] : [];
  const guides: ApplicabilityResult[] = selected ? [applicabilityResultSchema.parse({
    ...source, parcelId: selected.id, coverageAreaId: coverage[0].id, spatial: scope,
    method: scope === "inside" ? "polygon-test" : "none", status: "demo", provenance,
    missingEvidence: ["دليل رسمي يثبت انطباق النطاق"],
  })] : [];
  const clauses: Clause[] = selected ? ["demo-clause-1", "demo-clause-2"].map((id) => clauseSchema.parse({
    id, source, locator: { printedPage: null, pdfPage: null, section: null },
    status: "demo", provenance, summary: "اشتراط توضيحي",
  })) : [];
  const relationships: ClauseRelationship[] = scenario === "conflicting-sources" ? [clauseRelationshipSchema.parse({
    clauseIds: ["demo-clause-1", "demo-clause-2"], kind: "conflicting", status: "demo",
    explanationAr: "تعارض توضيحي بين اشتراطين افتراضيين", precedenceRuleId: null, precedenceEvidence: null,
  })] : [];
  const verification: Verification = {
    parcelIdentity: selected ? "demo" : "unknown", documentEdition: selected ? "demo" : "unknown",
    clauseCitation: selected ? "demo" : "unknown", geographicApplicability: selected ? "demo" : "unknown",
  };
  const analysis = siteAnalysisSchema.parse({
    site, guides, documents, clauses, relationships, designFindings: [], verification,
    overall: summarizeVerification(verification),
    gaps: selected ? ["بيانات توضيحية تتطلب تحققًا رسميًا"] : ["تعذّر تحديد قطعة واحدة من البيانات التوضيحية"],
  });
  const constraints = selected ? [geometryConstraintSchema.parse({
    id: "demo-setback", clauseId: "demo-clause-1", kind: "setback", value: 3, unit: "m",
    edgeRole: "front", streetNameAr: null, conditions: [], status: "demo", provenance,
  })] : [];
  const geometryInputs: GeometryInputs | null = selected ? geometryInputsSchema.parse({
    parcelId: selected.id, parcel: geometry, floors: 2, floorHeightM: 3.2, buildingCount: 1, polygonIndex: 0,
    sources: { parcel: "demo", floors: "demo", floorHeightM: "demo", buildingCount: "demo" },
    setbacks: [{ edge: 0, metres: 3, source: "demo" }],
  }) : null;
  return { status: data.status, site, coverage, guides, documents, clauses, relationships, constraints, geometryInputs, analysis };
}
