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
import { z } from "zod";
import { checkApplicability } from "../lib/applicability";
import { approximateAreaM2, insetConvexRing, ringContains, type Ring } from "../lib/demoGeometry";
import { parseImport } from "../lib/scopes/scopeDraft";
import { appliesToActivity, demoActivities, isResidentialLandUse, type ActivityScope, type DemoActivityId } from "./activity";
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
  /** The scenario's primary synthetic parcel (always `demo`). */
  parcel: ParcelEvidence;
  /** More synthetic parcels next to it; each is selectable like the primary one. */
  neighbours: ParcelEvidence[];
  /** Invented, demo-only facts per parcel id, for variety in the cards. */
  facts: Record<string, DemoParcelFacts>;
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

export type DemoParcelFacts = {
  building: "vacant" | "existing" | "uncertain";
  existingFloors: number | null;
  streetWidthM: number | null;
  corner: boolean;
  /** Invented building-system code (T3.1, T4.1); null when none is assumed. */
  buildingSystem: string | null;
};

/**
 * A synthetic DEMO parcel from a hand-made polygon; edge 0 is its illustrative
 * front. A land use given here is an invented value and is stored as `demo`.
 */
export function makeDemoParcel(geometry: unknown, id = "DEMO-P001", landUseAr: string | null = null): ParcelEvidence {
  return parcelEvidenceSchema.parse({
    id,
    planNumber: null,
    parcelNumber: null,
    identityStatus: "demo",
    provenance: demoProvenance,
    geometry: polygonSchema.parse(geometry),
    areaM2: null,
    landUse: landUseAr
      ? { valueAr: landUseAr, status: "demo", provenance: demoProvenance }
      : { valueAr: null, status: "unknown", provenance: null },
    edges: [{ index: 0, polygonIndex: 0, role: "front", streetNameAr: null }],
  });
}

const neighbourSchema = z.strictObject({
  id: z.string().regex(/^DEMO-P\d{3}$/),
  geometry: polygonSchema,
  landUseAr: z.string().min(1).nullable(),
  building: z.enum(["vacant", "existing", "uncertain"]),
  existingFloors: z.number().int().positive().nullable(),
  streetWidthM: z.number().positive().nullable(),
  corner: z.boolean(),
  /** Invented building system, so the project check has a guide to run against. */
  buildingSystem: z.enum(["T3.1", "T4.1"]).nullable(),
});
const fixtureNeighbours = z.array(neighbourSchema).parse(fixture.neighbours);

/** Production parcel: a synthetic shape placed in the Hittin district (see the fixture's comment). */
const primaryFacts = neighbourSchema.omit({ id: true, geometry: true }).parse(fixture.primaryFacts);
export const demoParcel: ParcelEvidence = makeDemoParcel(fixture.parcel, "DEMO-P001", primaryFacts.landUseAr);

/** Production data: scopes from the reviewed data file; no demo clauses without scopes. */
export const DEMO_DATA: DemoData = {
  parcel: demoParcel,
  neighbours: fixtureNeighbours.map(({ id, geometry, landUseAr }) => makeDemoParcel(geometry, id, landUseAr)),
  facts: Object.fromEntries(
    [{ id: "DEMO-P001", ...primaryFacts }, ...fixtureNeighbours].map(({ id, building, existingFloors, streetWidthM, corner, buildingSystem }) => [
      id,
      { building, existingFloors, streetWidthM, corner, buildingSystem },
    ]),
  ),
  scopes: scopesFromCollection(scopesFile),
  documents: [],
  clauses: [],
  constraints: [],
};

/** Every parcel of a scenario, primary first. */
export const demoParcels = (data: DemoData = DEMO_DATA): ParcelEvidence[] => [data.parcel, ...data.neighbours];
export const findDemoParcel = (parcelId: string, data: DemoData = DEMO_DATA): ParcelEvidence | null =>
  demoParcels(data).find(({ id }) => id === parcelId) ?? null;

const geometryOf = (parcel: ParcelEvidence) => parcel.geometry as { type: "Polygon"; coordinates: Ring[] };
const ringOf = (parcel: ParcelEvidence) => geometryOf(parcel).coordinates[0];

/** Average of a parcel's vertices (the demo parcels are convex, so it lies inside): where the agent looks up zones. */
export function demoParcelPoint(parcel: ParcelEvidence): { lon: number; lat: number } {
  const vertices = ringOf(parcel).slice(0, -1);
  return {
    lon: vertices.reduce((sum, [lon]) => sum + lon, 0) / vertices.length,
    lat: vertices.reduce((sum, [, lat]) => sum + lat, 0) / vertices.length,
  };
}
const approxAreaOf = (parcel: ParcelEvidence) => Math.round(approximateAreaM2(ringOf(parcel)));
/** Length of edge 0 (the illustrative front), in metres, from the drawn shape. */
const frontageOf = (parcel: ParcelEvidence) => {
  const [[lon1, lat1], [lon2, lat2]] = ringOf(parcel);
  const metres = Math.hypot((lon2 - lon1) * 111_320 * Math.cos((lat1 * Math.PI) / 180), (lat2 - lat1) * 110_574);
  return Number(metres.toFixed(1));
};

/** Approximate planar area of the production primary parcel shape, for display only. */
export const demoParcelApproxAreaM2 = approxAreaOf(demoParcel);

export type ScopeAssessment = {
  scope: DemoScope;
  result: ApplicabilityResult;
};

/** Deterministic JSTS polygon tests of a parcel (default: the primary one) against every scope. */
export function assessSpatialIdentity(data: DemoData = DEMO_DATA, parcel: ParcelEvidence = data.parcel): ScopeAssessment[] {
  return data.scopes.map((scope) => ({ scope, result: checkApplicability(parcel, scope.area) }));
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

export type DemoSelection = { kind: "parcel"; parcelId: string } | { kind: "outside" };

/** A map click resolves to one of the synthetic parcels or to "not covered by demo data". */
export function resolveDemoSelection(lon: number, lat: number, data: DemoData = DEMO_DATA): DemoSelection {
  const hit = demoParcels(data).find((parcel) => ringContains(ringOf(parcel), lon, lat));
  return hit ? { kind: "parcel", parcelId: hit.id } : { kind: "outside" };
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
export function buildingEnvelope(data: DemoData = DEMO_DATA, parcel: ParcelEvidence = data.parcel): BuildingEnvelope | null {
  const setback = data.constraints.find(({ kind }) => kind === "setback");
  const height = data.constraints.find(({ kind }) => kind === "max_height");
  if (!setback || !height || setback.unit !== "m" || height.unit !== "m") return null;
  const edges = setback.edgeRole === null
    ? parcel.edges.map(({ index }) => index)
    : parcel.edges.filter(({ role }) => role === setback.edgeRole).map(({ index }) => index);
  if (edges.length === 0) return null;
  const inset = insetConvexRing(ringOf(parcel), edges.map((edge) => ({ edge, metres: setback.value })));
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
  const vertices = ringOf(data.parcel).slice(0, -1);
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
  const parcelView = (parcel: ParcelEvidence) => ({
    id: parcel.id,
    ring: ringOf(parcel),
    geometry: geometryOf(parcel),
    approxAreaM2: approxAreaOf(parcel),
    frontageM: frontageOf(parcel),
    landUse: { valueAr: parcel.landUse.valueAr, status: parcel.landUse.status },
    /** MVP gate: requirements, 3D and the project check are shown for residential parcels only. */
    residential: isResidentialLandUse(parcel.landUse.valueAr),
    facts: data.facts[parcel.id] ?? null,
    /** This parcel's relation to each scope, by scope id. */
    identity: Object.fromEntries(
      assessSpatialIdentity(data, parcel).map(({ scope, result }) => [scope.id, { spatial: result.spatial, status: result.status }]),
    ),
    envelope: buildingEnvelope(data, parcel),
  });
  const parcels = demoParcels(data).map(parcelView);
  return {
    /** The primary parcel; `scopes[].spatial` and `envelope` below describe it. */
    parcel: parcels[0],
    /** Every selectable parcel, primary first. */
    parcels,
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
const RESIDENTIAL_ONLY_GAP =
  "عرض الاشتراطات والمجسّم وفحص المشروع متاح حاليًا للقطع المصنّفة سكنية فقط، وهذه القطعة غير مصنّفة سكنية أو استخدامها غير معروف.";

export function demoAgentContext(activity: DemoActivityId, data: DemoData = DEMO_DATA, parcel: ParcelEvidence = data.parcel) {
  const activityLabel = demoActivities.find(({ id }) => id === activity)?.labelAr ?? activity;
  const assessments = assessSpatialIdentity(data, parcel);
  const facts = data.facts[parcel.id] ?? null;
  // Same gate as the UI: nothing is listed for a parcel that is not classified residential.
  const residential = isResidentialLandUse(parcel.landUse.valueAr);
  return {
    disclaimer:
      "الأشكال والبنود والقيم توضيحية؛ المستندات الحقيقية المذكورة روابط رسمية مرشحة للمراجعة فقط وليست إثبات انطباق.",
    parcel: {
      id: parcel.id,
      identityStatus: parcel.identityStatus,
      approxAreaM2: approxAreaOf(parcel),
      landUse: parcel.landUse.valueAr ? `${parcel.landUse.valueAr} (قيمة توضيحية مخترعة)` : "غير معروف",
      residential,
      // Invented values for variety; never facts about a real parcel.
      ...(facts
        ? {
            inventedDemoFacts: {
              building: facts.building,
              existingFloors: facts.existingFloors,
              streetWidthM: facts.streetWidthM,
              corner: facts.corner,
              buildingSystem: facts.buildingSystem,
            },
          }
        : {}),
    },
    activity: residential ? activityLabel : "غير محدد",
    scopes: assessments.map(({ scope, result }) => ({
      scope: scope.nameAr,
      role: scope.roleAr,
      spatial: result.spatial,
      status: result.status,
      candidateDocuments: candidateContext(scope),
    })),
    clauses: (residential ? clausesForActivity(activity, data) : []).map(({ clause: c, noteAr }) => ({
      id: c.id,
      summary: c.summary,
      page: c.locator.printedPage,
      document: data.documents.find((doc) => doc.id === c.source.documentId)?.title,
      note: noteAr,
    })),
    constraints: (residential ? data.constraints : []).map(({ kind, value, unit }) => ({ kind, value, unit, status: "demo" })),
    gaps: [
      "القطعة شكل اصطناعي للعرض، واستخدام الأرض الفعلي غير معروف.",
      ...(residential ? [] : [RESIDENTIAL_ONLY_GAP]),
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
