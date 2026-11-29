/**
 * Data model for scopes drawn in the scope editor (`/editor`).
 *
 * Drawn or traced boundaries are hand-made approximations: they are exported
 * with `geometryPrecision: "approximate"` and can never carry the `verified`
 * evidence status (CLAUDE.md §5). The output is GeoJSON (RFC 7946, WGS84
 * lon/lat) that is reviewed and added to the repo by pull request.
 */
import { z } from "zod";
import { approximateAreaM2 } from "@/lib/demoGeometry";

export type Position = [number, number];
export type Ring = Position[];

/** A hand-drawn boundary is evidence of at most `partial`. */
export const SCOPE_STATUSES = ["demo", "partial", "unknown"] as const;
export const SCOPE_METHODS = ["traced-from-image", "drawn-on-basemap", "imported"] as const;
/** Brief p6: general guides (citywide) vs. special guides (spatially bounded). */
export const SCOPE_KINDS = ["general", "special"] as const;

export type ScopeStatus = (typeof SCOPE_STATUSES)[number];
export type ScopeMethod = (typeof SCOPE_METHODS)[number];
export type ScopeKind = (typeof SCOPE_KINDS)[number];

export const SCOPE_COLORS = ["#0f766e", "#b45309", "#7c3aed", "#be123c", "#1d4ed8", "#4d7c0f"] as const;

const isHttpUrl = (value: string) =>
  value === "" || (/^https?:\/\//i.test(value) && URL.canParse(value));

export const scopePropertiesSchema = z.object({
  nameAr: z.string().trim().min(1).max(120),
  authority: z.string().trim().max(120),
  kind: z.enum(SCOPE_KINDS),
  sourceTitle: z.string().trim().max(200),
  sourceUrl: z.string().trim().max(500).refine(isHttpUrl),
  method: z.enum(SCOPE_METHODS),
  status: z.enum(SCOPE_STATUSES),
  accuracyNote: z.string().trim().max(500),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
});

export type ScopeProperties = z.infer<typeof scopePropertiesSchema>;
export type ScopeDraft = { id: string; ring: Ring; properties: ScopeProperties };

export function defaultScopeProperties(index: number, method: ScopeMethod): ScopeProperties {
  return {
    nameAr: `نطاق ${index}`,
    authority: "",
    kind: "special",
    sourceTitle: "",
    sourceUrl: "",
    method,
    status: "partial",
    accuracyNote: method === "traced-from-image"
      ? "حدود تقريبية مرسومة يدويًا فوق صورة؛ ليست حدودًا مساحية."
      : "حدود تقريبية مرسومة يدويًا؛ ليست حدودًا مساحية.",
    color: SCOPE_COLORS[(index - 1) % SCOPE_COLORS.length],
  };
}

export function closeRing(ring: Ring): Ring {
  if (ring.length === 0) return ring;
  const [first, last] = [ring[0], ring[ring.length - 1]];
  return first[0] === last[0] && first[1] === last[1] ? ring : [...ring, first];
}

/** Keep every field valid; anything unsupported falls back to a safe default. */
function sanitize(input: Partial<Record<keyof ScopeProperties, unknown>>, fallback: ScopeProperties) {
  const notes: string[] = [];
  const result = { ...fallback };
  for (const key of Object.keys(scopePropertiesSchema.shape) as (keyof ScopeProperties)[]) {
    if (input[key] === undefined) continue;
    const parsed = scopePropertiesSchema.shape[key].safeParse(input[key]);
    if (parsed.success) (result as Record<string, unknown>)[key] = parsed.data;
    else if (key === "status") {
      result.status = "unknown";
      notes.push(`status «${String(input[key])}» غير مدعوم للحدود المرسومة يدويًا، فصار «unknown».`);
    }
  }
  return { properties: result, notes };
}

export type ExportedScopeFeature = {
  type: "Feature";
  id: string;
  geometry: { type: "Polygon"; coordinates: Ring[] };
  properties: ScopeProperties & { id: string; geometryPrecision: "approximate"; areaM2: number };
};

export type ScopeCollection = {
  type: "FeatureCollection";
  metadata: { generator: string; exportedAt: string; crs: string; note: string };
  features: ExportedScopeFeature[];
};

export function toExportCollection(drafts: readonly ScopeDraft[], exportedAt: string): ScopeCollection {
  return {
    type: "FeatureCollection",
    metadata: {
      generator: "Urban Compass scope editor",
      exportedAt,
      crs: "EPSG:4326 (WGS84 longitude, latitude)",
      note: "Hand-drawn or traced boundaries. Approximate; not survey-grade and not an official boundary.",
    },
    features: drafts.map(({ id, ring, properties }) => {
      const { properties: safe } = sanitize(properties, properties);
      if (!SCOPE_STATUSES.includes(safe.status)) safe.status = "unknown";
      const closed = closeRing(ring);
      return {
        type: "Feature",
        id,
        geometry: { type: "Polygon", coordinates: [closed] },
        properties: { ...safe, id, geometryPrecision: "approximate", areaM2: Math.round(approximateAreaM2(closed)) },
      };
    }),
  };
}

const isPosition = (value: unknown): value is Position =>
  Array.isArray(value) && value.length >= 2 &&
  typeof value[0] === "number" && typeof value[1] === "number" &&
  Math.abs(value[0]) <= 180 && Math.abs(value[1]) <= 90;

function toRing(value: unknown): Ring | null {
  if (!Array.isArray(value) || !value.every(isPosition)) return null;
  const ring = closeRing(value.map(([lon, lat]) => [lon, lat] as Position));
  return ring.length >= 4 ? ring : null;
}

type ImportResult = { drafts: ScopeDraft[]; skipped: number; notes: string[] };

/** Import GeoJSON Polygon/MultiPolygon features (outer rings only). Never throws. */
export function parseImport(json: unknown, makeId: () => string): ImportResult {
  const features: unknown[] =
    json && typeof json === "object" && (json as { type?: unknown }).type === "FeatureCollection" &&
      Array.isArray((json as { features?: unknown }).features)
      ? (json as { features: unknown[] }).features
      : json && typeof json === "object" && (json as { type?: unknown }).type === "Feature"
        ? [json]
        : [];
  if (features.length === 0) {
    return { drafts: [], skipped: 0, notes: typeof json === "object" && json !== null ? ["الملف ليس GeoJSON يحتوي معالم."] : [] };
  }

  const drafts: ScopeDraft[] = [];
  const notes: string[] = [];
  let skipped = 0;
  let holesDropped = 0;

  for (const raw of features) {
    const feature = raw as { id?: unknown; properties?: Record<string, unknown> | null; geometry?: { type?: unknown; coordinates?: unknown } | null };
    const geometry = feature?.geometry;
    const polygons: unknown[][] =
      geometry?.type === "Polygon" && Array.isArray(geometry.coordinates) ? [geometry.coordinates]
        : geometry?.type === "MultiPolygon" && Array.isArray(geometry.coordinates) ? (geometry.coordinates as unknown[][])
          : [];
    if (polygons.length === 0) {
      skipped += 1;
      continue;
    }

    const props = feature.properties ?? {};
    const method = SCOPE_METHODS.includes(props.method as ScopeMethod) ? (props.method as ScopeMethod) : "imported";
    const fallback = defaultScopeProperties(drafts.length + 1, method);
    const { properties, notes: fieldNotes } = sanitize({ ...props, method }, fallback);
    notes.push(...fieldNotes);

    polygons.forEach((polygon, index) => {
      const ring = Array.isArray(polygon) ? toRing(polygon[0]) : null;
      if (!ring) {
        skipped += 1;
        return;
      }
      if (Array.isArray(polygon) && polygon.length > 1) holesDropped += polygon.length - 1;
      const keepId = polygons.length === 1 && typeof feature.id === "string" && feature.id.length > 0;
      drafts.push({
        id: keepId ? (feature.id as string) : makeId(),
        ring,
        properties: polygons.length > 1 ? { ...properties, nameAr: `${properties.nameAr} (${index + 1})` } : properties,
      });
    });
  }

  if (holesDropped > 0) notes.push(`أُزيلت ${holesDropped} فتحة داخلية؛ المحرر يحفظ الحد الخارجي فقط.`);
  if (skipped > 0) notes.push(`تم تجاهل ${skipped} معلم غير مضلّع أو غير صالح.`);
  return { drafts, skipped, notes };
}

/** Pixel corners [tl, tr, br, bl] of an image fitted inside a container. */
export function fitImageCorners(
  container: { width: number; height: number },
  image: { width: number; height: number },
  margin = 0.1,
): Position[] {
  const maxWidth = container.width * (1 - 2 * margin);
  const maxHeight = container.height * (1 - 2 * margin);
  const scale = Math.min(maxWidth / image.width, maxHeight / image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  const left = (container.width - width) / 2;
  const top = (container.height - height) / 2;
  return [[left, top], [left + width, top], [left + width, top + height], [left, top + height]];
}

export function translateCorners(corners: readonly Position[], dLon: number, dLat: number): Position[] {
  return corners.map(([lon, lat]) => [lon + dLon, lat + dLat]);
}

const METRES_PER_DEG_LAT = 110_574;
const METRES_PER_DEG_LON_AT_EQUATOR = 111_320;

/** Local metric frame (x east, y north) around an origin; fine at image scale. */
function localFrame([lon0, lat0]: Position) {
  const kx = METRES_PER_DEG_LON_AT_EQUATOR * Math.cos((lat0 * Math.PI) / 180);
  return {
    toLocal: ([lon, lat]: Position): Position => [(lon - lon0) * kx, (lat - lat0) * METRES_PER_DEG_LAT],
    toGeo: ([x, y]: Position): Position => [lon0 + x / kx, lat0 + y / METRES_PER_DEG_LAT],
  };
}

export function cornersCentroid(corners: readonly Position[]): Position {
  return [
    corners.reduce((sum, [lon]) => sum + lon, 0) / corners.length,
    corners.reduce((sum, [, lat]) => sum + lat, 0) / corners.length,
  ];
}

/**
 * Rotate image corners around their centre. Positive degrees turn clockwise on
 * a north-up map. Done in a local metric frame, because a degree of longitude
 * is shorter than a degree of latitude in Riyadh.
 */
export function rotateCorners(corners: readonly Position[], degrees: number): Position[] {
  if (degrees % 360 === 0) return corners.map(([lon, lat]) => [lon, lat]);
  const { toLocal, toGeo } = localFrame(cornersCentroid(corners));
  const theta = (degrees * Math.PI) / 180;
  const [cos, sin] = [Math.cos(theta), Math.sin(theta)];
  return corners.map((corner) => {
    const [x, y] = toLocal(corner);
    return toGeo([x * cos + y * sin, -x * sin + y * cos]);
  });
}

/** Where the rotation handle sits: beyond the middle of the image's top edge. */
export function rotationHandle(corners: readonly Position[]): Position {
  const { toLocal, toGeo } = localFrame(cornersCentroid(corners));
  const [tlx, tly] = toLocal(corners[0]);
  const [trx, try_] = toLocal(corners[1]);
  return toGeo([((tlx + trx) / 2) * 1.35, ((tly + try_) / 2) * 1.35]);
}

/**
 * Rotate the image so its rotation handle points at `pointer`. The start angle
 * comes from the corners (where the handle is drawn), never from the dragged
 * marker: MapLibre 6 moves a marker before it fires `dragstart`.
 */
export function rotateTowards(corners: readonly Position[], pointer: Position): Position[] {
  const centre = cornersCentroid(corners);
  return rotateCorners(corners, bearingDegrees(centre, pointer) - bearingDegrees(centre, rotationHandle(corners)));
}

/** Compass bearing in degrees (0 = north, clockwise) from one point to another. */
export function bearingDegrees(from: Position, to: Position): number {
  const [x, y] = localFrame(from).toLocal(to);
  return (Math.atan2(x, y) * 180) / Math.PI;
}
