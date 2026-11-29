/**
 * Public demo: "spatial identity" of a site across overlapping scopes.
 *
 * Map scopes are DATA, not code: they come from `scopes/scopes.json`, a
 * GeoJSON file in the scope-editor export format (`/editor`), reviewed by pull
 * request. On 28 Nov 2026 the six illustrative scopes drawn by hand were
 * removed from the public map because they did not match actual boundaries
 * (owner decision), so the file is currently EMPTY: no scope, no demo clause
 * and no 3D envelope is shown until traced scopes replace them.
 *
 * Every function takes its data as an argument (default: the production data
 * below), so the same logic runs on real scopes later and on the TEST-ONLY
 * scenario in `src/test/demoScenario.ts` today.
 *
 * Document layer (REAL): `documents.ts` registers official documents with
 * publisher links and observed editions (status `partial`). A scope lists them
 * only as CANDIDATES for human review:
 *   scope --(candidate-of)--> document,  parcel/point --(inside)--> scope.
 *
 * Decision record: docs/decisions/2026-11-21-spatial-identity-regulation-discovery.md
 */
import {
  coverageAreaSchema,
  parcelEvidenceSchema,
  polygonSchema,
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
import { parseImport } from "../lib/scopes/scopeDraft";
import { appliesToActivity, demoActivities, type ActivityScope, type DemoActivityId } from "./activity";
import { documentById, documentRegister, type RegisteredDocument } from "./documents";
import fixture from "./fixtures/spatial-identity-demo.json";
import scopesFile from "./scopes/scopes.json";

export { appliesToActivity, demoActivities, type ActivityScope, type DemoActivityId } from "./activity";
export { documentRegister, type RegisteredDocument } from "./documents";

export const demoProvenance: Provenance = {
  label: "بيانات اصطناعية أعدّها الفريق لأغراض العرض",
  kind: "demo",
  disclosure: "public",
};

export type DemoScope = {
  id: string;
  nameAr: string;
  roleAr: string;
  /** Map colour for this scope's boundary. */
  color: string;
  /** Demo document whose demo clauses hang off this scope, if any. */
  demoDocumentId: string | null;
  /** REAL register documents that are candidates for this scope. */
  candidateDocumentIds: string[];
  area: CoverageArea;
};

export type DemoClause = {
  clause: Clause;
  /** Which selected activity makes this clause a candidate. */
  appliesTo: ActivityScope;
  /** Candidate status explanation shown in the UI. */
  noteAr: string | null;
};

/** Everything the demo logic reads. Production data is below; tests pass their own. */
export type DemoData = {
  /** The one synthetic parcel of the scenario (always `demo`). */
  parcel: ParcelEvidence;
  scopes: DemoScope[];
  documents: SourceDocument[];
  clauses: DemoClause[];
  constraints: GeometryConstraint[];
};

const assertRegistered = (ids: readonly string[]) => {
  for (const id of ids) if (!documentById.has(id)) throw new Error(`Unknown register document: ${id}`);
};

/** Build a DEMO-status scope from hand-made metadata and geometry (used by test scenarios). */
export function makeDemoScope(
  meta: Omit<DemoScope, "area"> & { sourceDocumentId: string },
  geometry: unknown,
): DemoScope {
  const { sourceDocumentId, ...rest } = meta;
  assertRegistered(rest.candidateDocumentIds);
  const source = rest.demoDocumentId
    ? { documentId: rest.demoDocumentId, editionId: `${rest.demoDocumentId}-ed-1` }
    : { documentId: sourceDocumentId, editionId: `${sourceDocumentId}-observed` };
  return {
    ...rest,
    area: coverageAreaSchema.parse({
      id: rest.id,
      source,
      geometry: polygonSchema.parse(geometry),
      // The polygon is drawn by hand, so the AREA record stays demo even when
      // its candidate documents are real.
      status: "demo",
      provenance: demoProvenance,
    }),
  };
}

const KIND_ROLE_AR = { general: "دليل عام", special: "دليل خاص بنطاق مكاني" } as const;

/**
 * Turn a scope-editor export (GeoJSON FeatureCollection) into map scopes.
 * Hand-drawn boundaries are never `verified` (parseImport enforces it);
 * unknown candidate documents are dropped.
 */
export function scopesFromCollection(collection: unknown): DemoScope[] {
  let generated = 0;
  const { drafts } = parseImport(collection, () => `scope-${(generated += 1)}`);
  const rawById = new Map<string, Record<string, unknown>>();
  const features = (collection as { features?: { id?: unknown; properties?: Record<string, unknown> }[] })?.features;
  for (const feature of Array.isArray(features) ? features : []) {
    if (typeof feature?.id === "string") rawById.set(feature.id, feature.properties ?? {});
  }

  return drafts.map(({ id, ring, properties }) => {
    const rawCandidates = rawById.get(id)?.candidateDocumentIds;
    const candidateDocumentIds = Array.isArray(rawCandidates)
      ? rawCandidates.filter((value): value is string => typeof value === "string" && documentById.has(value))
      : [];
    const sourceDocumentId = candidateDocumentIds[0] ?? `scope-${id}`;
    const provenance: Provenance = {
      label: properties.sourceTitle || "حدود مرسومة يدويًا من إعداد الفريق (تقريبية)",
      kind: properties.status === "demo" ? "demo" : "unknown",
      disclosure: "public",
      ...(properties.sourceUrl ? { url: properties.sourceUrl } : {}),
    };
    return {
      id,
      nameAr: properties.nameAr,
      roleAr: [properties.authority, KIND_ROLE_AR[properties.kind]].filter(Boolean).join(" — "),
      color: properties.color,
      demoDocumentId: null,
      candidateDocumentIds,
      area: coverageAreaSchema.parse({
        id,
        source: { documentId: sourceDocumentId, editionId: `${sourceDocumentId}-observed` },
        geometry: { type: "Polygon", coordinates: [ring] },
        status: properties.status,
        provenance,
      }),
    };
  });
}

/** A synthetic DEMO parcel from a hand-made polygon; edge 0 is its illustrative front. */
export function makeDemoParcel(geometry: unknown): ParcelEvidence {
  return parcelEvidenceSchema.parse({
    id: "DEMO-P001",
    planNumber: null,
    parcelNumber: null,
    identityStatus: "demo",
    provenance: demoProvenance,
    geometry: polygonSchema.parse(geometry),
    areaM2: null,
    landUse: { valueAr: null, status: "unknown", provenance: null },
    edges: [{ index: 0, polygonIndex: 0, role: "front", streetNameAr: null }],
  });
}

/** Production parcel: a synthetic shape placed in the Hittin district (see the fixture's comment). */
export const demoParcel: ParcelEvidence = makeDemoParcel(fixture.parcel);

/** Production data: scopes from the reviewed data file; no demo clauses without scopes. */
export const DEMO_DATA: DemoData = {
  parcel: demoParcel,
  scopes: scopesFromCollection(scopesFile),
  documents: [],
  clauses: [],
  constraints: [],
};

const geometryOf = (data: DemoData) => data.parcel.geometry as { type: "Polygon"; coordinates: Ring[] };
const ringOf = (data: DemoData) => geometryOf(data).coordinates[0];
const approxAreaOf = (data: DemoData) => Math.round(approximateAreaM2(ringOf(data)));

/** Approximate planar area of the production parcel shape, for display only. */
export const demoParcelApproxAreaM2 = approxAreaOf(DEMO_DATA);

export type ScopeAssessment = {
  scope: DemoScope;
  result: ApplicabilityResult;
};

/** Deterministic JSTS polygon tests of the parcel against every scope. */
export function assessSpatialIdentity(data: DemoData = DEMO_DATA): ScopeAssessment[] {
  return data.scopes.map((scope) => ({ scope, result: checkApplicability(data.parcel, scope.area) }));
}

export function clausesForActivity(activity: DemoActivityId, data: DemoData = DEMO_DATA): DemoClause[] {
  return data.clauses.filter(({ appliesTo }) => appliesToActivity(appliesTo, activity));
}

const scopeRing = (scope: DemoScope): Ring | null =>
  scope.area.geometry?.type === "Polygon" ? (scope.area.geometry.coordinates[0] as Ring) : null;

/** Scopes whose drawn boundary contains the point. Geometry only. */
export function identifyPoint(lon: number, lat: number, data: DemoData = DEMO_DATA): DemoScope[] {
  return data.scopes.filter((scope) => {
    const ring = scopeRing(scope);
    return ring !== null && ringContains(ring, lon, lat);
  });
}

export type DemoSelection = { kind: "parcel" } | { kind: "outside" };

/** A map click resolves to the synthetic parcel or to "not covered by demo data". */
export function resolveDemoSelection(lon: number, lat: number, data: DemoData = DEMO_DATA): DemoSelection {
  return ringContains(ringOf(data), lon, lat) ? { kind: "parcel" } : { kind: "outside" };
}

export type BuildingEnvelope = {
  /** Parcel inset by the front setback; illustration only. */
  geometry: { type: "Polygon"; coordinates: Ring[] };
  heightM: number;
  setbackM: number;
  floorsLabelAr: string;
};

/**
 * Illustrative buildable envelope DERIVED from the constraints, so the
 * rendered volume can never drift from the cited clause values. No
 * constraint, no envelope.
 */
export function buildingEnvelope(data: DemoData = DEMO_DATA): BuildingEnvelope | null {
  const setback = data.constraints.find(({ kind }) => kind === "setback");
  const height = data.constraints.find(({ kind }) => kind === "max_height");
  if (!setback || !height || setback.unit !== "m" || height.unit !== "m") return null;
  const edges = setback.edgeRole === null
    ? data.parcel.edges.map(({ index }) => index)
    : data.parcel.edges.filter(({ role }) => role === setback.edgeRole).map(({ index }) => index);
  if (edges.length === 0) return null;
  const inset = insetConvexRing(ringOf(data), edges.map((edge) => ({ edge, metres: setback.value })));
  if (!inset) return null;
  return {
    geometry: { type: "Polygon", coordinates: [inset] },
    heightM: height.value,
    setbackM: setback.value,
    floorsLabelAr: "دوران",
  };
}

/** Where the demo features live on the basemap. MapLibre order: [lng, lat]. */
const parcelViewOf = (data: DemoData) => {
  const vertices = ringOf(data).slice(0, -1);
  const mean = (axis: 0 | 1) => Number((vertices.reduce((sum, point) => sum + point[axis], 0) / vertices.length).toFixed(6));
  return { center: [mean(0), mean(1)] as [number, number], zoom: 16.8 };
};
export const DEMO_PARCEL_VIEW = parcelViewOf(DEMO_DATA);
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
export function demoViewModel(data: DemoData = DEMO_DATA) {
  const documentOf = (id: string) => data.documents.find((doc) => doc.id === id);
  return {
    parcel: {
      id: data.parcel.id,
      ring: ringOf(data),
      geometry: geometryOf(data),
      approxAreaM2: approxAreaOf(data),
    },
    scopes: assessSpatialIdentity(data).map(({ scope, result }) => ({
      id: scope.id,
      nameAr: scope.nameAr,
      roleAr: scope.roleAr,
      color: scope.color,
      documentTitle: scope.demoDocumentId ? documentOf(scope.demoDocumentId)?.title ?? null : null,
      geometry: scope.area.geometry as { type: "Polygon"; coordinates: Ring[] },
      ring: scopeRing(scope)!,
      spatial: result.spatial,
      status: result.status,
      candidateDocuments: candidatesOf(scope),
    })),
    documents: documentRegister.map(registeredSummary),
    activities: demoActivities,
    clauses: data.clauses.map(({ clause: c, appliesTo, noteAr }) => ({
      id: c.id,
      summary: c.summary,
      page: c.locator.printedPage,
      documentTitle: documentOf(c.source.documentId)?.title ?? "",
      issuer: documentOf(c.source.documentId)?.issuer ?? null,
      status: c.status,
      appliesTo,
      noteAr,
    })),
    envelope: buildingEnvelope(data),
    views: { parcel: parcelViewOf(data), scopes: DEMO_SCOPES_VIEW },
  };
}
export type DemoViewModel = ReturnType<typeof demoViewModel>;

const SHARED_GAPS = [
  "الحدود المرسومة على الخريطة تقريبية من إعداد الفريق، وليست النطاقات الرسمية للمستندات.",
  "المستندات الحقيقية مرشحة للمراجعة فقط؛ لا يوجد إثبات انطباق على موقع بعينه، والإصدار النافذ غير مؤكد.",
  "لا توجد أولوية معتمدة بين الجهات أو المستندات عند التعارض.",
];

export const NO_SCOPES_GAP =
  "لا توجد حاليًا نطاقات على الخريطة: أُزيلت الحدود التوضيحية السابقة لأنها لا تطابق الحدود الفعلية، وستُضاف النطاقات بعد تتبّعها من مصادرها.";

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
 * Facts plus real candidate-document metadata; the model never decides
 * geometry or rules.
 */
export function demoAgentContext(activity: DemoActivityId, data: DemoData = DEMO_DATA) {
  const activityLabel = demoActivities.find(({ id }) => id === activity)?.labelAr ?? activity;
  const assessments = assessSpatialIdentity(data);
  return {
    disclaimer:
      "الأشكال والبنود والقيم توضيحية؛ المستندات الحقيقية المذكورة روابط رسمية مرشحة للمراجعة فقط وليست إثبات انطباق.",
    parcel: {
      id: data.parcel.id,
      identityStatus: data.parcel.identityStatus,
      approxAreaM2: approxAreaOf(data),
      landUse: "غير معروف",
    },
    activity: activityLabel,
    scopes: assessments.map(({ scope, result }) => ({
      scope: scope.nameAr,
      role: scope.roleAr,
      spatial: result.spatial,
      status: result.status,
      candidateDocuments: candidateContext(scope),
    })),
    clauses: clausesForActivity(activity, data).map(({ clause: c, noteAr }) => ({
      id: c.id,
      summary: c.summary,
      page: c.locator.printedPage,
      document: data.documents.find((doc) => doc.id === c.source.documentId)?.title,
      note: noteAr,
    })),
    constraints: data.constraints.map(({ kind, value, unit }) => ({ kind, value, unit, status: "demo" })),
    gaps: [
      "استخدام الأرض الفعلي للقطعة غير معروف.",
      ...(data.scopes.length === 0 ? [NO_SCOPES_GAP] : []),
      ...assessments
        .filter(({ result }) => result.spatial === "partial")
        .map(({ scope }) => `انطباق «${scope.nameAr}» غير محسوم (تقاطع جزئي).`),
      ...SHARED_GAPS,
    ],
  };
}

/**
 * Snapshot for the POINT flow: which scopes contain the clicked point, and
 * which real documents are candidates there.
 */
export function pointAgentContext(activity: DemoActivityId, lat: number, lon: number, data: DemoData = DEMO_DATA) {
  const containing = identifyPoint(lon, lat, data);
  const activityLabel = demoActivities.find(({ id }) => id === activity)?.labelAr ?? activity;
  return {
    disclaimer:
      "النقطة المختارة إحداثيات على الخريطة وليست قطعة أرض مُعرَّفة؛ الحدود المعروضة تقريبية والمستندات مرشحة للمراجعة فقط.",
    point: { lat, lon },
    covered: containing.length > 0,
    activity: activityLabel,
    scopes: containing.map((scope) => ({
      scope: scope.nameAr,
      role: scope.roleAr,
      boundary: scope.area.status === "demo" ? "توضيحية (demo)" : "تقريبية مرسومة يدويًا",
      candidateDocuments: candidateContext(scope),
    })),
    gaps:
      containing.length > 0
        ? ["النقطة ليست قطعة مُعرَّفة ولا يوجد سجل ملكية أو استخدام أرض.", ...SHARED_GAPS]
        : [
          "النقطة خارج تغطية البيانات الحالية؛ هذا لا يعني عدم وجود اشتراطات عليها.",
          ...(data.scopes.length === 0 ? [NO_SCOPES_GAP] : []),
          ...SHARED_GAPS,
        ],
  };
}
