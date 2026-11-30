import { readFileSync } from "node:fs";
import { AUTHORITY_REQUIREMENT_LINKS } from "@/data/requirements/authorityLinks";
import type { RegionFeatureCollection } from "@/lib/layers/spatial";

const draft = JSON.parse(readFileSync("src/data/scopes/drafts/hittin-approx.geojson", "utf8")) as {
  features: { properties: { id: string }; geometry: { type: "Polygon"; coordinates: number[][][] } }[];
};
const [SB, RCRC] = AUTHORITY_REQUIREMENT_LINKS;

/** The two authority regions as the public map serves them on 30 Nov (same coordinates as the draft file). */
export const liveRegions: RegionFeatureCollection = {
  type: "FeatureCollection",
  features: draft.features.map(({ properties, geometry }) => {
    const link = properties.id === "hittin-sb-approx" ? SB : RCRC;
    return {
      type: "Feature", id: link.regionIds[0], geometry,
      properties: {
        regionId: link.regionIds[0], regionNameAr: `نطاق ${link.issuer}`, authorityId: link.authorityId, authorityNameAr: link.issuer,
        color: "#000000", status: "demo", geometryPrecision: "approximate",
      },
    };
  }) as RegionFeatureCollection["features"],
};
