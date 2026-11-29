import type { MultiPolygon, Polygon, Position } from "geojson";

export type Parcel = {
  id: string;
  planNumber: string;
  parcelNumber: string;
  geometry: Polygon | MultiPolygon | null;
  referencePoint?: { longitude: number; latitude: number };
  areaM2: number | null;
  landUse: string | null;
  status: "demo" | "verified" | "partial" | "unknown" | "conflicting";
  source: { label: string; url?: string };
  /** Building-system code on the parcel card, with how well it is supported. `demo`: an assumption for illustration. */
  buildingSystem?: { code: string; status: "demo" | "verified" | "partial" | "unknown" | "conflicting" };
};

export type SiteQuery =
  | { kind: "point"; lat: number; lon: number }
  | { kind: "plan-parcel"; planNumber: string; parcelNumber: string };

export type SiteResolution = {
  query: SiteQuery;
  outcome: "match" | "none" | "ambiguous";
  matches: Parcel[];
};

function contains(ring: Position[], x: number, y: number) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[j];
    const [bx, by] = ring[i];
    if (ax === bx && ay === by) continue;
    const cross = (x - ax) * (by - ay) - (y - ay) * (bx - ax);
    if (Math.abs(cross) <= 1e-10 * Math.hypot(bx - ax, by - ay) &&
        x >= Math.min(ax, bx) - 1e-10 && x <= Math.max(ax, bx) + 1e-10 &&
        y >= Math.min(ay, by) - 1e-10 && y <= Math.max(ay, by) + 1e-10) return "boundary";
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inside = !inside;
  }
  return inside ? "inside" : "outside";
}

function covers(geometry: NonNullable<Parcel["geometry"]>, lon: number, lat: number) {
  const polygons = geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  return polygons.some(([outer, ...holes]) =>
    outer && contains(outer, lon, lat) !== "outside" &&
    !holes.some((hole) => contains(hole, lon, lat) === "inside"));
}

export function normalizeIdentifier(value: string) {
  return value.trim().replace(/[٠-٩۰-۹]/g, (digit) =>
    String((digit.charCodeAt(0) - (digit <= "٩" ? 0x660 : 0x6f0))));
}

export function resolveSite(query: SiteQuery, parcels: readonly Parcel[]): SiteResolution {
  const matches = query.kind === "point"
    ? parcels.filter(({ geometry, referencePoint }) => geometry
        ? covers(geometry, query.lon, query.lat)
        : referencePoint?.longitude === query.lon && referencePoint.latitude === query.lat)
    : parcels.filter(({ planNumber, parcelNumber }) =>
        normalizeIdentifier(planNumber) === normalizeIdentifier(query.planNumber) &&
        normalizeIdentifier(parcelNumber) === normalizeIdentifier(query.parcelNumber));
  return { query, matches, outcome: matches.length === 1 ? "match" : matches.length ? "ambiguous" : "none" };
}
