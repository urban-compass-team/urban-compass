/**
 * MapLibre glue for authority layers: ONE GeoJSON source and two style layers
 * coloured by each feature's `color` property, so adding authorities or regions
 * never needs new map code. Hover reads features back with
 * `queryRenderedFeatures`, which uses MapLibre's own spatial index.
 */
import type { GeoJSONSource, Map as MapLibreMap } from "maplibre-gl";
import type { AuthorityHit } from "@/lib/layers/model";
import { hitsFromFeatureProperties, type RegionFeatureCollection } from "@/lib/layers/spatial";

export const AUTHORITY_SOURCE = "authority-regions";
export const AUTHORITY_FILL = "authority-regions-fill";
export const AUTHORITY_OUTLINE = "authority-regions-outline";

/** Add the source and layers on first call (below `beforeId` when given), then just replace the data. */
export function syncAuthorityRegions(map: MapLibreMap, collection: RegionFeatureCollection, beforeId?: string) {
  const source = map.getSource(AUTHORITY_SOURCE) as GeoJSONSource | undefined;
  if (source) {
    source.setData(collection as never);
    return;
  }
  map.addSource(AUTHORITY_SOURCE, { type: "geojson", data: collection as never });
  const before = beforeId && map.getLayer(beforeId) ? beforeId : undefined;
  map.addLayer({
    id: AUTHORITY_FILL,
    type: "fill",
    source: AUTHORITY_SOURCE,
    paint: { "fill-color": ["get", "color"], "fill-opacity": 0.14 },
  } as never, before);
  map.addLayer({
    id: AUTHORITY_OUTLINE,
    type: "line",
    source: AUTHORITY_SOURCE,
    paint: { "line-color": ["get", "color"], "line-width": 2 },
  } as never, before);
}

export function authorityHitsAt(map: MapLibreMap, point: { x: number; y: number }): AuthorityHit[] {
  if (!map.getLayer(AUTHORITY_FILL)) return [];
  const features = map.queryRenderedFeatures([point.x, point.y], { layers: [AUTHORITY_FILL] });
  return hitsFromFeatureProperties(features.map(({ properties }) => properties));
}
