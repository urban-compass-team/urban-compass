import { describe, expect, it } from "vitest";
import { authoritiesAt, createRegionIndex, hitsFromFeatureProperties, regionsToFeatureCollection } from "./spatial";
import type { Authority, Region } from "./model";

const box = (lon: number, lat: number, size = 0.01): [number, number][] => [
  [lon, lat], [lon + size, lat], [lon + size, lat + size], [lon, lat + size], [lon, lat],
];

function authority(id: string, nameAr: string, color = "#0f766e"): Authority {
  return { id, nameAr, color, documents: [], regionCount: 0, createdBy: "t", createdAt: "", updatedAt: "" };
}

function region(id: string, authorityId: string, ring: [number, number][], nameAr = id): Region {
  return {
    id, authorityId, nameAr,
    geometry: { type: "Polygon", coordinates: [ring] },
    method: "drawn-on-basemap", status: "partial", sourceTitle: "", sourceUrl: "", accuracyNote: "", documentIds: [],
    geometryPrecision: "approximate", areaM2: 1, version: 1,
    createdBy: "t", createdAt: "", updatedBy: "t", updatedAt: "",
  };
}

const authorities = [authority("rcrc", "الهيئة الملكية لمدينة الرياض"), authority("amana", "أمانة منطقة الرياض", "#b45309")];
const regions = [
  region("r1", "rcrc", box(46.70, 24.70), "المحور"),
  region("r2", "amana", box(46.705, 24.705), "قطاع الوسط"), // overlaps r1's north-east quarter
  region("r3", "rcrc", box(46.706, 24.706, 0.002), "داخلي"), // inside both
];

describe("authoritiesAt", () => {
  it("returns every authority covering the point, each once, with its covering regions", () => {
    const hits = authoritiesAt([46.707, 24.707], regions, authorities);
    expect(hits.map(({ authorityId }) => authorityId).sort()).toEqual(["amana", "rcrc"]);
    const rcrc = hits.find(({ authorityId }) => authorityId === "rcrc");
    expect(rcrc?.regions.map(({ id }) => id).sort()).toEqual(["r1", "r3"]);
    expect(rcrc).toMatchObject({ nameAr: "الهيئة الملكية لمدينة الرياض", color: "#0f766e" });
  });

  it("returns one authority where only its region applies, and none outside every region", () => {
    expect(authoritiesAt([46.702, 24.702], regions, authorities).map(({ authorityId }) => authorityId)).toEqual(["rcrc"]);
    expect(authoritiesAt([46.80, 24.80], regions, authorities)).toEqual([]);
  });

  it("sorts authorities by Arabic name so the tooltip order is stable", () => {
    const names = authoritiesAt([46.707, 24.707], regions, authorities).map(({ nameAr }) => nameAr);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, "ar")));
  });

  it("ignores regions whose authority is unknown instead of inventing a name", () => {
    expect(authoritiesAt([46.702, 24.702], [region("x", "ghost", box(46.70, 24.70))], authorities)).toEqual([]);
  });
});

describe("createRegionIndex", () => {
  it("answers the same as the plain scan, for many regions", () => {
    const many = Array.from({ length: 400 }, (_, i) =>
      region(`g${i}`, i % 2 ? "rcrc" : "amana", box(46.5 + (i % 20) * 0.01, 24.5 + Math.floor(i / 20) * 0.01, 0.015)));
    const index = createRegionIndex(many, authorities);
    for (const point of [[46.555, 24.555], [46.6, 24.6], [46.4, 24.4], [46.7049, 24.6951]] as [number, number][]) {
      expect(index.at(point)).toEqual(authoritiesAt(point, many, authorities));
    }
  });

  it("handles a city-sized region without filing it under every grid cell", () => {
    const city = region("city", "amana", box(45.5, 24.0, 2)); // 2° × 2° → 10,000 cells at 0.02°
    const index = createRegionIndex([city, ...regions], authorities);
    expect(index.at([46.707, 24.707]).map(({ authorityId }) => authorityId).sort()).toEqual(["amana", "rcrc"]);
    expect(index.at([45.6, 24.1]).map(({ authorityId }) => authorityId)).toEqual(["amana"]);
    expect(index.at([48, 27])).toEqual([]);
  });
});

describe("hitsFromFeatureProperties", () => {
  it("groups rendered features by authority, drops tile duplicates and junk", () => {
    const features = regionsToFeatureCollection(regions, authorities).features.map(({ properties }) => properties);
    const hits = hitsFromFeatureProperties([...features, features[0], null, { foo: 1 }]);
    expect(hits).toEqual(authoritiesAt([46.707, 24.707], regions, authorities));
  });
});

describe("regionsToFeatureCollection", () => {
  it("puts the authority name and colour on each feature for map styling", () => {
    const collection = regionsToFeatureCollection(regions.slice(0, 2), authorities);
    expect(collection.type).toBe("FeatureCollection");
    expect(collection.features[1]).toMatchObject({
      id: "r2",
      geometry: { type: "Polygon" },
      properties: { regionId: "r2", authorityId: "amana", authorityNameAr: "أمانة منطقة الرياض", color: "#b45309", geometryPrecision: "approximate" },
    });
  });
});
