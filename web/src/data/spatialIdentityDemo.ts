/**
 * Public demo scenario: "spatial identity" of one synthetic parcel.
 *
 * Three fictional authorities publish three overlapping DEMO coverage areas.
 * The parcel DEMO-P001 sits inside two of them and partially intersects the
 * third, so one site carries evidence from several guides at once.
 *
 * EVERYTHING here is synthetic and labelled `demo`. Geometries are simple
 * shapes drawn by the team; clause texts and values are illustrative and are
 * NOT quotes from any official Saudi document. Spatial relationships are the
 * only computed facts (JSTS polygon tests via `checkApplicability`).
 *
 * Decision record: docs/decisions/2026-11-21-spatial-identity-regulation-discovery.md
 */
import { z } from "zod";
import {
  clauseSchema,
  coverageAreaSchema,
  geometryConstraintSchema,
  parcelEvidenceSchema,
  polygonSchema,
  sourceDocumentSchema,
  type ApplicabilityResult,
  type Clause,
  type CoverageArea,
  type GeometryConstraint,
  type ParcelEvidence,
  type Provenance,
  type SourceDocument,
} from "../contracts";
import { checkApplicability } from "../lib/applicability";
import { approximateAreaM2, insetConvexRing, ringContains, type Ring } from "../lib/demoGeometry";
import fixture from "./fixtures/spatial-identity-demo.json";

const scopeIds = ["demo-scope-a", "demo-scope-b", "demo-scope-c"] as const;
const geometries = z
  .object({
    status: z.literal("demo"),
    parcel: polygonSchema,
    scopes: z.object({
      "demo-scope-a": polygonSchema,
      "demo-scope-b": polygonSchema,
      "demo-scope-c": polygonSchema,
    }),
  })
  .parse(fixture);

export const demoProvenance: Provenance = {
  label: "بيانات اصطناعية أعدّها الفريق لأغراض العرض",
  kind: "demo",
  disclosure: "public",
};

export { appliesToActivity, demoActivities, type ActivityScope, type DemoActivityId } from "./activity";
import { appliesToActivity, demoActivities, type ActivityScope, type DemoActivityId } from "./activity";

export type DemoAuthority = {
  id: string;
  nameAr: string;
  roleAr: string;
  /** Map colour for this authority's coverage area. */
  color: string;
  documentId: string;
};

export const demoAuthorities: DemoAuthority[] = [
  {
    id: "authority-a",
    nameAr: "جهة التخطيط التوضيحية (أ)",
    roleAr: "اشتراطات البناء العامة",
    color: "#2f6b55",
    documentId: "demo-doc-a",
  },
  {
    id: "authority-b",
    nameAr: "جهة التصميم العمراني التوضيحية (ب)",
    roleAr: "كثافة ونسب البناء في المركز",
    color: "#8a5a00",
    documentId: "demo-doc-b",
  },
  {
    id: "authority-c",
    nameAr: "جهة الأودية والبيئة التوضيحية (ج)",
    roleAr: "حماية المناطق المجاورة للأودية",
    color: "#7c3aed",
    documentId: "demo-doc-c",
  },
];

const editionFor = (documentId: string) => ({ documentId, editionId: `${documentId}-ed-1` });

export const demoDocuments: SourceDocument[] = [
  {
    id: "demo-doc-a",
    title: "الدليل التوضيحي لاشتراطات البناء العامة",
    issuer: "جهة التخطيط التوضيحية (أ)",
  },
  {
    id: "demo-doc-b",
    title: "الدليل التوضيحي للمركز العمراني",
    issuer: "جهة التصميم العمراني التوضيحية (ب)",
  },
  {
    id: "demo-doc-c",
    title: "الاشتراطات التوضيحية للمناطق المجاورة للأودية",
    issuer: "جهة الأودية والبيئة التوضيحية (ج)",
  },
].map(({ id, title, issuer }) =>
  sourceDocumentSchema.parse({
    id,
    title,
    issuer,
    edition: {
      id: editionFor(id).editionId,
      label: "نسخة توضيحية 1",
      effectiveDate: null,
      status: "demo",
      provenance: demoProvenance,
    },
  }),
);

export type DemoScope = {
  authority: DemoAuthority;
  area: CoverageArea;
};

export const demoScopes: DemoScope[] = scopeIds.map((scopeId, index) => {
  const authority = demoAuthorities[index];
  return {
    authority,
    area: coverageAreaSchema.parse({
      id: scopeId,
      source: editionFor(authority.documentId),
      geometry: geometries.scopes[scopeId],
      status: "demo",
      provenance: demoProvenance,
    }),
  };
});

export const demoParcel: ParcelEvidence = parcelEvidenceSchema.parse({
  id: "DEMO-P001",
  planNumber: null,
  parcelNumber: null,
  identityStatus: "demo",
  provenance: demoProvenance,
  geometry: geometries.parcel,
  areaM2: null,
  landUse: { valueAr: null, status: "unknown", provenance: null },
  edges: [{ index: 0, polygonIndex: 0, role: "front", streetNameAr: null }],
});

const parcelRing = geometries.parcel.coordinates[0] as Ring;

/** Approximate planar area of the synthetic parcel shape, for display only. */
export const demoParcelApproxAreaM2 = Math.round(approximateAreaM2(parcelRing));

export type DemoClause = {
  clause: Clause;
  /** Which selected activity makes this clause a candidate. */
  appliesTo: ActivityScope;
  /** Candidate status explanation shown in the UI. */
  noteAr: string | null;
};

const clause = (
  id: string,
  documentId: string,
  printedPage: number,
  summary: string,
): Clause =>
  clauseSchema.parse({
    id,
    source: editionFor(documentId),
    locator: { printedPage, pdfPage: null, section: null },
    summary,
    status: "demo",
    provenance: demoProvenance,
  });

export const demoClauses: DemoClause[] = [
  {
    clause: clause(
      "demo-clause-a-general",
      "demo-doc-a",
      5,
      "يُقدَّم طلب الترخيص مرفقًا بمخططات معمارية موقّعة من مكتب معتمد (نص توضيحي).",
    ),
    appliesTo: "all",
    noteAr: null,
  },
  {
    clause: clause(
      "demo-clause-a-setback",
      "demo-doc-a",
      12,
      "ارتداد أمامي لا يقل عن 3 أمتار للمباني السكنية (قيمة توضيحية).",
    ),
    appliesTo: "residential",
    noteAr: null,
  },
  {
    clause: clause(
      "demo-clause-a-height",
      "demo-doc-a",
      14,
      "الارتفاع الأقصى للمباني السكنية 8 أمتار بما يعادل دورين (قيمة توضيحية).",
    ),
    appliesTo: "residential",
    noteAr: null,
  },
  {
    clause: clause(
      "demo-clause-b-coverage",
      "demo-doc-b",
      27,
      "نسبة البناء القصوى 60٪ من مساحة القطعة داخل نطاق المركز (قيمة توضيحية).",
    ),
    appliesTo: "residential",
    noteAr: null,
  },
  {
    clause: clause(
      "demo-clause-b-commercial",
      "demo-doc-b",
      31,
      "تخضع الأنشطة التجارية، ومنها المطاعم، لاشتراطات تشغيل إضافية قبل الترخيص (نص توضيحي).",
    ),
    appliesTo: "restaurant",
    noteAr: "إتاحة النشاط التجاري على القطعة غير معروفة؛ اختيار النشاط لا يعني السماح به.",
  },
  {
    clause: clause(
      "demo-clause-c-wadi",
      "demo-doc-c",
      9,
      "يُمنع البناء ضمن مسافة حماية من حد الوادي عندما تقع القطعة داخل النطاق (نص توضيحي دون قيمة محددة).",
    ),
    appliesTo: "all",
    noteAr: "القطعة تتقاطع جزئيًا مع هذا النطاق، فانطباق الاشتراط غير محسوم.",
  },
];

export const demoConstraints: GeometryConstraint[] = [
  {
    id: "demo-constraint-setback",
    clauseId: "demo-clause-a-setback",
    kind: "setback",
    value: 3,
    unit: "m",
    edgeRole: "front",
  },
  {
    id: "demo-constraint-height",
    clauseId: "demo-clause-a-height",
    kind: "max_height",
    value: 8,
    unit: "m",
    edgeRole: null,
  },
  {
    id: "demo-constraint-coverage",
    clauseId: "demo-clause-b-coverage",
    kind: "coverage",
    value: 60,
    unit: "percent",
    edgeRole: null,
  },
].map((constraint) =>
  geometryConstraintSchema.parse({
    ...constraint,
    streetNameAr: null,
    conditions: [],
    status: "demo",
    provenance: demoProvenance,
  }),
);

export type ScopeAssessment = {
  scope: DemoScope;
  result: ApplicabilityResult;
};

/** Deterministic JSTS polygon tests of the parcel against every demo scope. */
export function assessSpatialIdentity(): ScopeAssessment[] {
  return demoScopes.map((scope) => ({ scope, result: checkApplicability(demoParcel, scope.area) }));
}

export function clausesForActivity(activity: DemoActivityId): DemoClause[] {
  return demoClauses.filter(({ appliesTo }) => appliesToActivity(appliesTo, activity));
}

export type DemoSelection = { kind: "parcel" } | { kind: "outside" };

/** A map click resolves to the synthetic parcel or to "not covered by demo data". */
export function resolveDemoSelection(lon: number, lat: number): DemoSelection {
  return ringContains(parcelRing, lon, lat) ? { kind: "parcel" } : { kind: "outside" };
}

export type BuildingEnvelope = {
  /** Parcel inset by the demo front setback; illustration only. */
  geometry: { type: "Polygon"; coordinates: Ring[] };
  heightM: number;
  setbackM: number;
  floorsLabelAr: string;
};

/**
 * Illustrative buildable envelope DERIVED from the demo constraints, so the
 * rendered volume can never drift from the cited clause values.
 */
export function buildingEnvelope(): BuildingEnvelope | null {
  const setback = demoConstraints.find(({ kind }) => kind === "setback");
  const height = demoConstraints.find(({ kind }) => kind === "max_height");
  if (!setback || !height || setback.unit !== "m" || height.unit !== "m") return null;
  const edges = setback.edgeRole === null
    ? demoParcel.edges.map(({ index }) => index)
    : demoParcel.edges.filter(({ role }) => role === setback.edgeRole).map(({ index }) => index);
  if (edges.length === 0) return null;
  const inset = insetConvexRing(parcelRing, edges.map((edge) => ({ edge, metres: setback.value })));
  if (!inset) return null;
  return {
    geometry: { type: "Polygon", coordinates: [inset] },
    heightM: height.value,
    setbackM: setback.value,
    floorsLabelAr: "دوران",
  };
}

/** Where the demo parcel lives on the basemap. MapLibre order: [lng, lat]. */
export const DEMO_PARCEL_VIEW = { center: [46.61505, 24.635] as [number, number], zoom: 16.8 };
export const DEMO_SCOPES_VIEW = { center: [46.6145, 24.635] as [number, number], zoom: 13.2 };

/**
 * Serializable snapshot for the client UI. Built on the SERVER (page.tsx) so
 * the JSTS topology dependency never enters the browser bundle; the client
 * only needs the tiny ray-casting test in `demoGeometry`.
 */
export function demoViewModel() {
  const documentById = new Map(demoDocuments.map((document) => [document.id, document]));
  return {
    parcel: {
      id: demoParcel.id,
      ring: parcelRing,
      geometry: geometries.parcel,
      approxAreaM2: demoParcelApproxAreaM2,
    },
    scopes: assessSpatialIdentity().map(({ scope, result }) => ({
      id: scope.area.id,
      nameAr: scope.authority.nameAr,
      roleAr: scope.authority.roleAr,
      color: scope.authority.color,
      documentTitle: documentById.get(scope.authority.documentId)?.title ?? "",
      geometry: scope.area.geometry as { type: "Polygon"; coordinates: Ring[] },
      spatial: result.spatial,
      status: result.status,
    })),
    activities: demoActivities,
    clauses: demoClauses.map(({ clause, appliesTo, noteAr }) => ({
      id: clause.id,
      summary: clause.summary,
      page: clause.locator.printedPage,
      documentTitle: documentById.get(clause.source.documentId)?.title ?? "",
      issuer: documentById.get(clause.source.documentId)?.issuer ?? null,
      status: clause.status,
      appliesTo,
      noteAr,
    })),
    envelope: buildingEnvelope(),
    views: { parcel: DEMO_PARCEL_VIEW, scopes: DEMO_SCOPES_VIEW },
  };
}
export type DemoViewModel = ReturnType<typeof demoViewModel>;

/**
 * Compact, fully synthetic snapshot handed to the explanation agent. It is the
 * ONLY project data the model sees; the model never decides geometry or rules.
 */
export function demoAgentContext(activity: DemoActivityId) {
  const activityLabel = demoActivities.find(({ id }) => id === activity)?.labelAr ?? activity;
  return {
    disclaimer: "جميع البيانات اصطناعية لأغراض العرض وليست بيانات تنظيمية رسمية.",
    parcel: {
      id: demoParcel.id,
      identityStatus: demoParcel.identityStatus,
      approxAreaM2: demoParcelApproxAreaM2,
      landUse: "غير معروف",
    },
    activity: activityLabel,
    scopes: assessSpatialIdentity().map(({ scope, result }) => ({
      authority: scope.authority.nameAr,
      role: scope.authority.roleAr,
      document: demoDocuments.find(({ id }) => id === scope.authority.documentId)?.title,
      spatial: result.spatial,
      status: result.status,
    })),
    clauses: clausesForActivity(activity).map(({ clause: { id, summary, locator, source }, noteAr }) => ({
      id,
      summary,
      page: locator.printedPage,
      document: demoDocuments.find((doc) => doc.id === source.documentId)?.title,
      note: noteAr,
    })),
    constraints: demoConstraints.map(({ kind, value, unit }) => ({ kind, value, unit, status: "demo" })),
    gaps: [
      "استخدام الأرض الفعلي للقطعة غير معروف.",
      "انطباق نطاق الأودية غير محسوم (تقاطع جزئي).",
      "لا توجد أولوية معتمدة بين الجهات الثلاث عند التعارض.",
    ],
  };
}
