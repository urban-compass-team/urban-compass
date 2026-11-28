/**
 * Public demo scenario: "spatial identity" across several Riyadh demo areas.
 *
 * Geometry layer (all DEMO): six illustrative coverage scopes drawn by the
 * team as simple shapes, plus one synthetic parcel DEMO-P001. Three scopes
 * belong to fictional authorities and carry demo clauses; three city-wide
 * scopes are "inspired by" the published textual scope of REAL documents.
 * Drawn boundaries are NEVER official jurisdictions, so every geometry-backed
 * record stays `demo`.
 *
 * Document layer (REAL): `documents.ts` registers official documents with
 * publisher links and observed editions (status `partial`). A scope lists
 * them only as CANDIDATES for human review — the relational graph is
 *   scope --(candidate-of)--> document,  parcel/point --(inside)--> scope,
 * per the 2026-11-21 team decision (§5: relational tables, no graph DB yet).
 *
 * Spatial relationships are the only computed facts (JSTS via
 * `checkApplicability` for the parcel; ray-casting for free points).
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
import { appliesToActivity, demoActivities, type ActivityScope, type DemoActivityId } from "./activity";
import { documentById, documentRegister, type RegisteredDocument } from "./documents";
import fixture from "./fixtures/spatial-identity-demo.json";

export { appliesToActivity, demoActivities, type ActivityScope, type DemoActivityId } from "./activity";
export { documentRegister, type RegisteredDocument } from "./documents";

type ScopeId =
  | "demo-scope-a"
  | "demo-scope-b"
  | "demo-scope-c"
  | "demo-scope-d"
  | "demo-scope-e"
  | "demo-scope-f";

const geometries = z
  .object({
    status: z.literal("demo"),
    parcel: polygonSchema,
    scopes: z.object({
      "demo-scope-a": polygonSchema,
      "demo-scope-b": polygonSchema,
      "demo-scope-c": polygonSchema,
      "demo-scope-d": polygonSchema,
      "demo-scope-e": polygonSchema,
      "demo-scope-f": polygonSchema,
    }),
  })
  .parse(fixture);

export const demoProvenance: Provenance = {
  label: "بيانات اصطناعية أعدّها الفريق لأغراض العرض",
  kind: "demo",
  disclosure: "public",
};

const editionFor = (documentId: string) => ({ documentId, editionId: `${documentId}-ed-1` });

/** Fictional demo documents that carry the demo clauses of area-1 scopes. */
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
  id: ScopeId;
  nameAr: string;
  roleAr: string;
  /** Map colour for this scope's DEMO boundary. */
  color: string;
  /** Fictional demo document whose demo clauses hang off this scope, if any. */
  demoDocumentId: string | null;
  /** REAL register documents that are candidates for this illustrative scope. */
  candidateDocumentIds: string[];
  area: CoverageArea;
};

type ScopeMeta = Omit<DemoScope, "area"> & { sourceDocumentId: string };

const scopeMeta: ScopeMeta[] = [
  {
    id: "demo-scope-a",
    nameAr: "جهة التخطيط التوضيحية (أ)",
    roleAr: "اشتراطات البناء العامة",
    color: "#2f6b55",
    demoDocumentId: "demo-doc-a",
    sourceDocumentId: "demo-doc-a",
    candidateDocumentIds: ["SRC-06", "SRC-09"],
  },
  {
    id: "demo-scope-b",
    nameAr: "جهة التصميم العمراني التوضيحية (ب)",
    roleAr: "كثافة ونسب البناء في المركز",
    color: "#8a5a00",
    demoDocumentId: "demo-doc-b",
    sourceDocumentId: "demo-doc-b",
    candidateDocumentIds: ["SRC-05"],
  },
  {
    id: "demo-scope-c",
    nameAr: "جهة الأودية والبيئة التوضيحية (ج)",
    roleAr: "حماية المناطق المجاورة للأودية",
    color: "#7c3aed",
    demoDocumentId: "demo-doc-c",
    sourceDocumentId: "demo-doc-c",
    candidateDocumentIds: ["SRC-03", "SRC-04"],
  },
  {
    id: "demo-scope-d",
    nameAr: "نطاق توضيحي مستوحى من وصف المحور التجاري المركزي",
    roleAr: "تصميم عمراني للمحور (من طريق العروبة إلى الدائري الشمالي كما وصفه الناشر)",
    color: "#0e7490",
    demoDocumentId: null,
    sourceDocumentId: "SRC-01",
    candidateDocumentIds: ["SRC-01", "SRC-02"],
  },
  {
    id: "demo-scope-e",
    nameAr: "نطاق عام توضيحي — وسط الرياض",
    roleAr: "أدلة عامة: تقسيمات الأراضي، كود البناء، خدمة الاشتراطات",
    color: "#64748b",
    demoDocumentId: null,
    sourceDocumentId: "SRC-05",
    candidateDocumentIds: ["SRC-05", "SRC-09", "SRC-06", "SRC-08"],
  },
  {
    id: "demo-scope-f",
    nameAr: "نطاق توضيحي مستوحى من كود وادي حنيفة",
    roleAr: "أكواد قطاعات الوادي (T2.2 وT4.2 وغيرها)",
    color: "#be185d",
    demoDocumentId: null,
    sourceDocumentId: "SRC-03",
    candidateDocumentIds: ["SRC-03", "SRC-04"],
  },
];

export const demoScopes: DemoScope[] = scopeMeta.map(({ sourceDocumentId, ...meta }) => {
  for (const candidate of meta.candidateDocumentIds) {
    if (!documentById.has(candidate)) throw new Error(`Unknown register document: ${candidate}`);
  }
  const source = meta.demoDocumentId
    ? editionFor(meta.demoDocumentId)
    : { documentId: sourceDocumentId, editionId: `${sourceDocumentId}-observed` };
  return {
    ...meta,
    area: coverageAreaSchema.parse({
      id: meta.id,
      source,
      geometry: geometries.scopes[meta.id],
      // The polygon is drawn by the team, so the AREA record stays demo even
      // when its candidate documents are real.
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

const clause = (id: string, documentId: string, printedPage: number, summary: string): Clause =>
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

const scopeRing = (scope: DemoScope): Ring | null =>
  scope.area.geometry?.type === "Polygon" ? (scope.area.geometry.coordinates[0] as Ring) : null;

/** Demo scopes whose ILLUSTRATIVE boundary contains the point. Geometry only. */
export function identifyPoint(lon: number, lat: number): DemoScope[] {
  return demoScopes.filter((scope) => {
    const ring = scopeRing(scope);
    return ring !== null && ringContains(ring, lon, lat);
  });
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

/** Where the demo features live on the basemap. MapLibre order: [lng, lat]. */
export const DEMO_PARCEL_VIEW = { center: [46.61505, 24.635] as [number, number], zoom: 16.8 };
export const DEMO_SCOPES_VIEW = { center: [46.655, 24.67] as [number, number], zoom: 10.4 };

const registeredSummary = ({ document, officialUrl, scopeAsPublishedAr, missingEvidenceAr }: RegisteredDocument) => ({
  id: document.id,
  titleAr: document.title,
  issuerAr: document.issuer,
  editionLabel: document.edition.label,
  status: document.edition.status,
  officialUrl,
  scopeAsPublishedAr,
  missingEvidenceAr,
});

const candidatesOf = (scope: DemoScope) =>
  scope.candidateDocumentIds.map((id) => registeredSummary(documentById.get(id)!));

/**
 * Serializable snapshot for the client UI. Built on the SERVER (page.tsx) so
 * the JSTS topology dependency never enters the browser bundle; the client
 * only needs the tiny ray-casting test in `demoGeometry`.
 */
export function demoViewModel() {
  const demoDocumentTitle = new Map(demoDocuments.map(({ id, title }) => [id, title]));
  return {
    parcel: {
      id: demoParcel.id,
      ring: parcelRing,
      geometry: geometries.parcel,
      approxAreaM2: demoParcelApproxAreaM2,
    },
    scopes: assessSpatialIdentity().map(({ scope, result }) => ({
      id: scope.id,
      nameAr: scope.nameAr,
      roleAr: scope.roleAr,
      color: scope.color,
      documentTitle: scope.demoDocumentId ? demoDocumentTitle.get(scope.demoDocumentId) ?? null : null,
      geometry: scope.area.geometry as { type: "Polygon"; coordinates: Ring[] },
      ring: scopeRing(scope)!,
      spatial: result.spatial,
      status: result.status,
      candidateDocuments: candidatesOf(scope),
    })),
    documents: documentRegister.map(registeredSummary),
    activities: demoActivities,
    clauses: demoClauses.map(({ clause: c, appliesTo, noteAr }) => ({
      id: c.id,
      summary: c.summary,
      page: c.locator.printedPage,
      documentTitle: demoDocuments.find((doc) => doc.id === c.source.documentId)?.title ?? "",
      issuer: demoDocuments.find((doc) => doc.id === c.source.documentId)?.issuer ?? null,
      status: c.status,
      appliesTo,
      noteAr,
    })),
    envelope: buildingEnvelope(),
    views: { parcel: DEMO_PARCEL_VIEW, scopes: DEMO_SCOPES_VIEW },
  };
}
export type DemoViewModel = ReturnType<typeof demoViewModel>;

const SHARED_GAPS = [
  "الحدود المرسومة على الخريطة توضيحية من إعداد الفريق، وليست النطاقات الرسمية للمستندات.",
  "المستندات الحقيقية مرشحة للمراجعة فقط؛ لا يوجد إثبات انطباق على موقع بعينه، والإصدار النافذ غير مؤكد.",
  "لا توجد أولوية معتمدة بين الجهات أو المستندات عند التعارض.",
];

const candidateContext = (scope: DemoScope) =>
  candidatesOf(scope).map(({ id, titleAr, issuerAr, editionLabel, officialUrl, scopeAsPublishedAr, missingEvidenceAr }) => ({
    id,
    title: titleAr,
    issuer: issuerAr,
    editionObserved: editionLabel,
    officialUrl,
    publisherScope: scopeAsPublishedAr,
    missingEvidence: missingEvidenceAr,
    status: "partial-source-only",
  }));

/**
 * Compact snapshot handed to the explanation agent for the PARCEL flow.
 * Demo facts plus real candidate-document metadata; the model never decides
 * geometry or rules.
 */
export function demoAgentContext(activity: DemoActivityId) {
  const activityLabel = demoActivities.find(({ id }) => id === activity)?.labelAr ?? activity;
  return {
    disclaimer:
      "الأشكال والبنود والقيم توضيحية؛ المستندات الحقيقية المذكورة روابط رسمية مرشحة للمراجعة فقط وليست إثبات انطباق.",
    parcel: {
      id: demoParcel.id,
      identityStatus: demoParcel.identityStatus,
      approxAreaM2: demoParcelApproxAreaM2,
      landUse: "غير معروف",
    },
    activity: activityLabel,
    scopes: assessSpatialIdentity().map(({ scope, result }) => ({
      scope: scope.nameAr,
      role: scope.roleAr,
      spatial: result.spatial,
      status: result.status,
      candidateDocuments: candidateContext(scope),
    })),
    clauses: clausesForActivity(activity).map(({ clause: c, noteAr }) => ({
      id: c.id,
      summary: c.summary,
      page: c.locator.printedPage,
      document: demoDocuments.find((doc) => doc.id === c.source.documentId)?.title,
      note: noteAr,
    })),
    constraints: demoConstraints.map(({ kind, value, unit }) => ({ kind, value, unit, status: "demo" })),
    gaps: [
      "استخدام الأرض الفعلي للقطعة غير معروف.",
      "انطباق نطاق الأودية غير محسوم (تقاطع جزئي).",
      ...SHARED_GAPS,
    ],
  };
}

/**
 * Snapshot for the POINT flow: which demo scopes contain the clicked point,
 * and which real documents are candidates there.
 */
export function pointAgentContext(activity: DemoActivityId, lat: number, lon: number) {
  const containing = identifyPoint(lon, lat);
  const activityLabel = demoActivities.find(({ id }) => id === activity)?.labelAr ?? activity;
  return {
    disclaimer:
      "النقطة المختارة إحداثيات على الخريطة وليست قطعة أرض مُعرَّفة؛ الحدود المعروضة توضيحية والمستندات مرشحة للمراجعة فقط.",
    point: { lat, lon },
    covered: containing.length > 0,
    activity: activityLabel,
    scopes: containing.map((scope) => ({
      scope: scope.nameAr,
      role: scope.roleAr,
      boundary: "توضيحية (demo)",
      candidateDocuments: candidateContext(scope),
    })),
    gaps:
      containing.length > 0
        ? ["النقطة ليست قطعة مُعرَّفة ولا يوجد سجل ملكية أو استخدام أرض.", ...SHARED_GAPS]
        : ["النقطة خارج تغطية البيانات التوضيحية؛ هذا لا يعني عدم وجود اشتراطات عليها.", ...SHARED_GAPS],
  };
}
