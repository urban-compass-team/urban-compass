/**
 * Authority layers: the data contract shared by the editor, the public map,
 * the API and every store implementation.
 *
 *   Authority (one map layer) ─┬─ DocumentRef[]   references only, no files
 *                              └─ Region[]        hand-drawn polygons
 *
 * Rules enforced HERE, in code, so that no store, route or form can weaken them
 * (CLAUDE.md §5, ADR #50 §4):
 *  - hand-drawn regions are always `geometryPrecision: "approximate"` and can
 *    never be `verified`;
 *  - documents entered by an editor can never be `verified` either;
 *  - links must be http(s);
 *  - geometry is one closed, simple outer ring inside Saudi Arabia (WGS84).
 */
import { z } from "zod";
import { approximateAreaM2 } from "@/lib/demoGeometry";

export type Position = [number, number];
export type Ring = Position[];
export type RegionPolygon = { type: "Polygon"; coordinates: Ring[] };

/** Statuses an editor may assign. `verified` and `conflicting` come only from reviewed seed data. */
export const EDITOR_STATUSES = ["partial", "unknown", "demo"] as const;
export const REGION_METHODS = ["traced-from-image", "drawn-on-basemap", "imported"] as const;
export const LAYER_COLORS = ["#0f766e", "#b45309", "#7c3aed", "#be123c", "#1d4ed8", "#4d7c0f", "#0e7490", "#a21caf"] as const;

export type EditorStatus = (typeof EDITOR_STATUSES)[number];
export type RegionMethod = (typeof REGION_METHODS)[number];

/** Generous bounding box of Saudi Arabia: rejects swapped lon/lat and stray clicks. */
export const SAUDI_BBOX = { minLon: 34, minLat: 16, maxLon: 56, maxLat: 33 } as const;
export const MAX_RING_POINTS = 2_000;

const text = (max: number) => z.string().trim().max(max);
const httpUrl = z.string().trim().max(500)
  .refine((value) => value === "" || (/^https?:\/\//i.test(value) && URL.canParse(value)), "http(s) link or empty");
const hexColor = z.string().regex(/^#[0-9a-f]{6}$/i);
const isoDate = z.iso.date();

export const documentInputSchema = z.strictObject({
  titleAr: text(200).min(1),
  url: httpUrl.default(""),
  edition: text(80).default(""),
  effectiveFrom: isoDate.nullable().default(null),
  status: z.enum(EDITOR_STATUSES).default("partial"),
  note: text(500).default(""),
  /** Id in the code-reviewed document register (e.g. "SRC-01"), when picked from it. */
  registerId: z.string().regex(/^[A-Z]{2,5}-\d{2,4}$/).nullable().default(null),
});

export const authorityInputSchema = z.strictObject({
  nameAr: text(120).min(1),
  /** Omitted → the store picks the next unused layer colour. */
  color: hexColor.optional(),
  documents: z.array(documentInputSchema).max(50).default([]),
});

const positionSchema = z.tuple([z.number().finite(), z.number().finite()]);
const polygonSchema = z.strictObject({
  type: z.literal("Polygon"),
  coordinates: z.array(z.array(positionSchema).max(MAX_RING_POINTS)).min(1),
});

const regionFields = {
  nameAr: text(120).min(1),
  geometry: polygonSchema,
  method: z.enum(REGION_METHODS),
  status: z.enum(EDITOR_STATUSES),
  sourceTitle: text(200).default(""),
  sourceUrl: httpUrl.default(""),
  accuracyNote: text(500).default(""),
  documentIds: z.array(z.string().min(1).max(64)).max(50).default([]),
};

export const regionInputSchema = z.strictObject({ authorityId: z.string().min(1).max(64), ...regionFields });

/** Partial update; `version` is required so two editors cannot silently overwrite each other. */
export const regionPatchSchema = z.strictObject({
  ...Object.fromEntries(Object.entries(regionFields).map(([key, schema]) => [key, schema.optional()])) as {
    [K in keyof typeof regionFields]: z.ZodOptional<(typeof regionFields)[K]>;
  },
  version: z.int().positive(),
});

export type DocumentInput = z.output<typeof documentInputSchema>;
export type AuthorityInput = z.output<typeof authorityInputSchema>;
export type RegionInput = z.output<typeof regionInputSchema>;
export type RegionPatch = z.output<typeof regionPatchSchema>;

export type DocumentRef = DocumentInput & { id: string; authorityId: string; createdBy: string; createdAt: string };

export type Authority = {
  id: string;
  nameAr: string;
  color: string;
  documents: DocumentRef[];
  regionCount: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

export type Region = Omit<RegionInput, "geometry"> & {
  id: string;
  geometry: RegionPolygon;
  geometryPrecision: "approximate";
  areaM2: number;
  version: number;
  createdBy: string;
  createdAt: string;
  updatedBy: string;
  updatedAt: string;
};

/** One authority whose regions cover a point, with the covering regions. */
export type AuthorityHit = {
  authorityId: string;
  nameAr: string;
  color: string;
  regions: { id: string; nameAr: string }[];
};

export type GeometryCheck =
  | { ok: true }
  | { ok: false; reason: "has_holes" | "too_few_points" | "not_closed" | "outside_saudi_arabia" | "self_intersecting" | "zero_area" };

function segmentsCross(a: Position, b: Position, c: Position, d: Position): boolean {
  const orient = (p: Position, q: Position, r: Position) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
  const onSegment = (p: Position, q: Position, r: Position) =>
    Math.min(p[0], r[0]) <= q[0] && q[0] <= Math.max(p[0], r[0]) && Math.min(p[1], r[1]) <= q[1] && q[1] <= Math.max(p[1], r[1]);
  const [o1, o2, o3, o4] = [orient(a, b, c), orient(a, b, d), orient(c, d, a), orient(c, d, b)];
  if (o1 !== o2 && o3 !== o4) return true;
  return (o1 === 0 && onSegment(a, c, b)) || (o2 === 0 && onSegment(a, d, b)) ||
    (o3 === 0 && onSegment(c, a, d)) || (o4 === 0 && onSegment(c, b, d));
}

/** Simple-ring test: no two non-adjacent edges touch. O(n²), bounded by MAX_RING_POINTS. */
function isSimpleRing(ring: Ring): boolean {
  const edges = ring.length - 1;
  for (let i = 0; i < edges; i += 1) {
    for (let j = i + 1; j < edges; j += 1) {
      const adjacent = j === i + 1 || (i === 0 && j === edges - 1);
      if (!adjacent && segmentsCross(ring[i], ring[i + 1], ring[j], ring[j + 1])) return false;
    }
  }
  return true;
}

export function validateRegionGeometry(geometry: RegionPolygon): GeometryCheck {
  if (geometry.coordinates.length !== 1) return { ok: false, reason: "has_holes" };
  const ring = geometry.coordinates[0];
  if (ring.length < 4) return { ok: false, reason: "too_few_points" };
  const [first, last] = [ring[0], ring[ring.length - 1]];
  if (first[0] !== last[0] || first[1] !== last[1]) return { ok: false, reason: "not_closed" };
  const inside = ring.every(([lon, lat]) =>
    lon >= SAUDI_BBOX.minLon && lon <= SAUDI_BBOX.maxLon && lat >= SAUDI_BBOX.minLat && lat <= SAUDI_BBOX.maxLat);
  if (!inside) return { ok: false, reason: "outside_saudi_arabia" };
  if (!isSimpleRing(ring)) return { ok: false, reason: "self_intersecting" };
  if (approximateAreaM2(ring) < 1) return { ok: false, reason: "zero_area" };
  return { ok: true };
}

export function regionAreaM2(geometry: RegionPolygon): number {
  return Math.round(approximateAreaM2(geometry.coordinates[0]));
}

/** Arabic-aware key used to stop two layers for the same authority. */
export function authorityNameKey(nameAr: string): string {
  return nameAr.normalize("NFKC").replace(/\s+/g, " ").trim().replace(/[أإآ]/g, "ا").replace(/ة(?=\s|$)/g, "ه").toLowerCase();
}

/** Next colour not yet used by an existing layer (cycles when all are used). */
export function nextLayerColor(used: readonly string[]): string {
  const taken = new Set(used.map((color) => color.toLowerCase()));
  return LAYER_COLORS.find((color) => !taken.has(color)) ?? LAYER_COLORS[used.length % LAYER_COLORS.length];
}
