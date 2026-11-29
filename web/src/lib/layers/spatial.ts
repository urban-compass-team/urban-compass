/**
 * Which authorities cover a point. Pure functions shared by the map hover,
 * the editor and the in-memory store. The Postgres store answers the same
 * question with PostGIS; a shared contract test keeps the two in step.
 *
 * Semantics: a point strictly inside a region counts; a point outside does not;
 * a point exactly on a boundary may fall either side (hand-drawn boundaries are
 * approximate anyway).
 */
import { ringContains } from "@/lib/demoGeometry";
import type { Authority, AuthorityHit, Position, Region } from "./model";

type BBox = [number, number, number, number];

const MAX_CELLS_PER_REGION = 2_500;

function bboxOf(ring: readonly Position[]): BBox {
  let [minLon, minLat, maxLon, maxLat] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [lon, lat] of ring) {
    if (lon < minLon) minLon = lon;
    if (lat < minLat) minLat = lat;
    if (lon > maxLon) maxLon = lon;
    if (lat > maxLat) maxLat = lat;
  }
  return [minLon, minLat, maxLon, maxLat];
}

const inBox = ([lon, lat]: Position, [minLon, minLat, maxLon, maxLat]: BBox) =>
  lon >= minLon && lon <= maxLon && lat >= minLat && lat <= maxLat;

export type CoveringRow = { authorityId: string; nameAr: string; color: string; regionId: string; regionNameAr: string };

/** Group (authority, region) rows into hits, ordered by Arabic name. Shared by every store. */
export function groupAuthorityHits(rows: readonly CoveringRow[]): AuthorityHit[] {
  const hits = new Map<string, AuthorityHit>();
  for (const row of rows) {
    const hit = hits.get(row.authorityId) ?? { authorityId: row.authorityId, nameAr: row.nameAr, color: row.color, regions: [] };
    hit.regions.push({ id: row.regionId, nameAr: row.regionNameAr });
    hits.set(row.authorityId, hit);
  }
  return [...hits.values()]
    .map((hit) => ({ ...hit, regions: hit.regions.sort((a, b) => a.nameAr.localeCompare(b.nameAr, "ar") || a.id.localeCompare(b.id)) }))
    .sort((a, b) => a.nameAr.localeCompare(b.nameAr, "ar") || a.authorityId.localeCompare(b.authorityId));
}

function collect(point: Position, candidates: Iterable<Region>, authorities: readonly Authority[]): AuthorityHit[] {
  const byId = new Map(authorities.map((authority) => [authority.id, authority]));
  const rows: CoveringRow[] = [];
  for (const region of candidates) {
    const authority = byId.get(region.authorityId);
    if (!authority || !ringContains(region.geometry.coordinates[0], point[0], point[1])) continue;
    rows.push({ authorityId: authority.id, nameAr: authority.nameAr, color: authority.color, regionId: region.id, regionNameAr: region.nameAr });
  }
  return groupAuthorityHits(rows);
}

/** Plain scan with a bounding-box pre-filter. */
export function authoritiesAt(point: Position, regions: readonly Region[], authorities: readonly Authority[]): AuthorityHit[] {
  return collect(point, regions.filter((region) => inBox(point, bboxOf(region.geometry.coordinates[0]))), authorities);
}

/**
 * Grid index for repeated lookups (mouse hover over many regions): each region
 * is filed under the grid cells its bounding box touches, so a lookup only
 * tests regions in one cell.
 */
export function createRegionIndex(regions: readonly Region[], authorities: readonly Authority[], cellDeg = 0.02) {
  const cells = new Map<string, Region[]>();
  /** Regions too large to file cell by cell (e.g. a whole city); always tested. */
  const wide: Region[] = [];
  const key = (x: number, y: number) => `${x}:${y}`;
  const boxes = new Map<string, BBox>();
  for (const region of regions) {
    const box = bboxOf(region.geometry.coordinates[0]);
    boxes.set(region.id, box);
    const span = (Math.floor(box[2] / cellDeg) - Math.floor(box[0] / cellDeg) + 1) *
      (Math.floor(box[3] / cellDeg) - Math.floor(box[1] / cellDeg) + 1);
    if (span > MAX_CELLS_PER_REGION) {
      wide.push(region);
      continue;
    }
    for (let x = Math.floor(box[0] / cellDeg); x <= Math.floor(box[2] / cellDeg); x += 1) {
      for (let y = Math.floor(box[1] / cellDeg); y <= Math.floor(box[3] / cellDeg); y += 1) {
        const list = cells.get(key(x, y)) ?? [];
        list.push(region);
        cells.set(key(x, y), list);
      }
    }
  }
  return {
    at(point: Position): AuthorityHit[] {
      const candidates = [...(cells.get(key(Math.floor(point[0] / cellDeg), Math.floor(point[1] / cellDeg))) ?? []), ...wide];
      return collect(point, candidates.filter((region) => inBox(point, boxes.get(region.id)!)), authorities);
    },
  };
}

export type RegionFeature = {
  type: "Feature";
  id: string;
  geometry: Region["geometry"];
  properties: {
    regionId: string;
    regionNameAr: string;
    authorityId: string;
    authorityNameAr: string;
    color: string;
    status: Region["status"];
    geometryPrecision: "approximate";
  };
};

export type RegionFeatureCollection = { type: "FeatureCollection"; features: RegionFeature[] };

/**
 * Hits from the properties of map features under the cursor (MapLibre's
 * `queryRenderedFeatures`), so hover uses the map's own spatial index.
 * Features without the expected properties are ignored.
 */
export function hitsFromFeatureProperties(properties: readonly unknown[]): AuthorityHit[] {
  const rows: CoveringRow[] = [];
  const seen = new Set<string>();
  for (const value of properties) {
    const p = value as Partial<RegionFeature["properties"]> | null;
    if (!p || typeof p.authorityId !== "string" || typeof p.authorityNameAr !== "string" || typeof p.regionId !== "string") continue;
    // The same region can be returned once per tile it spans.
    if (seen.has(p.regionId)) continue;
    seen.add(p.regionId);
    rows.push({
      authorityId: p.authorityId,
      nameAr: p.authorityNameAr,
      color: typeof p.color === "string" ? p.color : "#0f766e",
      regionId: p.regionId,
      regionNameAr: typeof p.regionNameAr === "string" ? p.regionNameAr : "",
    });
  }
  return groupAuthorityHits(rows);
}

/** GeoJSON for the map: one source and two layers, however many authorities exist. */
export function regionsToFeatureCollection(regions: readonly Region[], authorities: readonly Authority[]): RegionFeatureCollection {
  const byId = new Map(authorities.map((authority) => [authority.id, authority]));
  return {
    type: "FeatureCollection",
    features: regions.flatMap((region) => {
      const authority = byId.get(region.authorityId);
      if (!authority) return [];
      return [{
        type: "Feature" as const,
        id: region.id,
        geometry: region.geometry,
        properties: {
          regionId: region.id,
          regionNameAr: region.nameAr,
          authorityId: authority.id,
          authorityNameAr: authority.nameAr,
          color: authority.color,
          status: region.status,
          geometryPrecision: "approximate" as const,
        },
      }];
    }),
  };
}
