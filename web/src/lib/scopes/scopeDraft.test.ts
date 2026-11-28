import { describe, expect, it } from "vitest";
import {
  closeRing,
  defaultScopeProperties,
  fitImageCorners,
  bearingDegrees,
  parseImport,
  rotateCorners,
  rotateTowards,
  rotationHandle,
  toExportCollection,
  translateCorners,
  type ScopeDraft,
} from "./scopeDraft";

const square: [number, number][] = [
  [46.70, 24.70], [46.71, 24.70], [46.71, 24.71], [46.70, 24.71],
];

function draft(overrides: Partial<ScopeDraft["properties"]> = {}): ScopeDraft {
  return {
    id: "scope-1",
    ring: square,
    properties: { ...defaultScopeProperties(1, "traced-from-image"), nameAr: "قطاع الوسط", ...overrides },
  };
}

describe("closeRing", () => {
  it("closes an open ring once and leaves a closed ring alone", () => {
    const closed = closeRing(square);
    expect(closed).toHaveLength(5);
    expect(closed.at(-1)).toEqual(closed[0]);
    expect(closeRing(closed)).toEqual(closed);
  });
});

describe("toExportCollection", () => {
  it("exports RFC 7946 polygons with metadata, a fixed approximate precision and an approximate area", () => {
    const collection = toExportCollection([draft({ authority: "أمانة منطقة الرياض" })], "2026-11-28T12:00:00.000Z");
    expect(collection.type).toBe("FeatureCollection");
    expect(collection.metadata).toMatchObject({
      crs: expect.stringContaining("EPSG:4326"),
      exportedAt: "2026-11-28T12:00:00.000Z",
    });
    const [feature] = collection.features;
    expect(feature.id).toBe("scope-1");
    expect(feature.geometry.type).toBe("Polygon");
    expect(feature.geometry.coordinates[0].at(-1)).toEqual(feature.geometry.coordinates[0][0]);
    expect(feature.properties).toMatchObject({
      nameAr: "قطاع الوسط",
      authority: "أمانة منطقة الرياض",
      method: "traced-from-image",
      geometryPrecision: "approximate",
    });
    // ~1.1 km × ~1.0 km around Riyadh.
    expect(feature.properties.areaM2).toBeGreaterThan(1_000_000);
    expect(feature.properties.areaM2).toBeLessThan(1_300_000);
  });

  it("never exports a hand-drawn scope as verified", () => {
    const tampered = draft({ status: "verified" as never });
    const [feature] = toExportCollection([tampered], "2026-11-28T12:00:00.000Z").features;
    expect(feature.properties.status).toBe("unknown");
  });
});

describe("parseImport", () => {
  let n = 0;
  const makeId = () => `new-${(n += 1)}`;

  it("round-trips an export, keeping ids and attributes", () => {
    const exported = toExportCollection([draft({ sourceUrl: "https://www.alriyadh.gov.sa/" })], "2026-11-28T12:00:00.000Z");
    const { drafts, skipped, notes } = parseImport(JSON.parse(JSON.stringify(exported)), makeId);
    expect(skipped).toBe(0);
    expect(notes).toEqual([]);
    expect(drafts).toHaveLength(1);
    expect(drafts[0].id).toBe("scope-1");
    expect(drafts[0].ring).toEqual(closeRing(square));
    expect(drafts[0].properties).toMatchObject({ nameAr: "قطاع الوسط", sourceUrl: "https://www.alriyadh.gov.sa/" });
  });

  it("splits MultiPolygons, drops holes and skips non-polygons, with notes", () => {
    const hole: [number, number][] = [[46.702, 24.702], [46.703, 24.702], [46.703, 24.703], [46.702, 24.702]];
    const { drafts, skipped, notes } = parseImport({
      type: "FeatureCollection",
      features: [
        { type: "Feature", properties: { nameAr: "متعدد" }, geometry: { type: "MultiPolygon", coordinates: [[square], [square.map(([x, y]) => [x + 0.02, y])]] } },
        { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [square, hole] } },
        { type: "Feature", properties: {}, geometry: { type: "Point", coordinates: [46.7, 24.7] } },
      ],
    }, makeId);
    expect(drafts).toHaveLength(3);
    expect(drafts[0].properties.nameAr).toBe("متعدد (1)");
    expect(drafts[1].properties.nameAr).toBe("متعدد (2)");
    expect(skipped).toBe(1);
    expect(notes.join(" ")).toContain("1");
  });

  it("marks imported geometry as imported and downgrades unsupported statuses to unknown", () => {
    const { drafts, notes } = parseImport({
      type: "Feature",
      properties: { nameAr: "طبقة رسمية", status: "verified", method: "surveyed", sourceUrl: "javascript:alert(1)" },
      geometry: { type: "Polygon", coordinates: [square] },
    }, makeId);
    expect(drafts[0].properties).toMatchObject({ status: "unknown", method: "imported", sourceUrl: "" });
    expect(notes.length).toBeGreaterThan(0);
  });

  it("skips degenerate rings and coordinates outside WGS84 ranges", () => {
    const { drafts, skipped } = parseImport({
      type: "FeatureCollection",
      features: [
        { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [[[46.7, 24.7], [46.71, 24.7], [46.7, 24.7]]] } },
        { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [[[246.7, 24.7], [246.71, 24.7], [246.71, 24.71], [246.7, 24.7]]] } },
      ],
    }, makeId);
    expect(drafts).toEqual([]);
    expect(skipped).toBe(2);
  });

  it("rejects input that is not GeoJSON", () => {
    expect(parseImport("not json", makeId)).toMatchObject({ drafts: [], skipped: 0 });
    expect(parseImport({ hello: "world" }, makeId).notes.length).toBeGreaterThan(0);
  });
});

describe("image placement helpers", () => {
  it("fits an image inside the map container, keeping its aspect ratio and a margin", () => {
    const [tl, tr, br, bl] = fitImageCorners({ width: 1000, height: 800 }, { width: 1600, height: 740 }, 0.1);
    const width = tr[0] - tl[0];
    const height = bl[1] - tl[1];
    expect(width).toBeCloseTo(800, 5);
    expect(width / height).toBeCloseTo(1600 / 740, 5);
    expect(br).toEqual([tr[0], bl[1]]);
    expect(tl[0]).toBeCloseTo(100, 5);
  });

  it("moves all four corners together", () => {
    const corners: [number, number][] = [[1, 2], [3, 2], [3, 0], [1, 0]];
    expect(translateCorners(corners, 0.5, -1)).toEqual([[1.5, 1], [3.5, 1], [3.5, -1], [1.5, -1]]);
  });
});

describe("image rotation helpers", () => {
  // A 0.02° × 0.01° image around Riyadh: [tl, tr, br, bl].
  const corners: [number, number][] = [[46.66, 24.72], [46.68, 24.72], [46.68, 24.71], [46.66, 24.71]];
  const centre: [number, number] = [46.67, 24.715];
  const metres = ([lon, lat]: [number, number]) => [
    (lon - centre[0]) * 111_320 * Math.cos((centre[1] * Math.PI) / 180),
    (lat - centre[1]) * 110_574,
  ];
  const distance = (p: [number, number]) => Math.hypot(...metres(p));

  it("rotates around the centre, keeping each corner's ground distance", () => {
    const rotated = rotateCorners(corners, 30);
    rotated.forEach((corner, i) => expect(distance(corner)).toBeCloseTo(distance(corners[i]), 3));
    const [x, y] = metres(rotated[1]);
    const [x0, y0] = metres(corners[1]);
    // Positive angles turn clockwise on a north-up map.
    expect(Math.atan2(y, x)).toBeCloseTo(Math.atan2(y0, x0) - Math.PI / 6, 6);
  });

  it("undoes itself and is the identity at 0° and 360°", () => {
    const back = rotateCorners(rotateCorners(corners, 17), -17);
    back.forEach((corner, i) => {
      expect(corner[0]).toBeCloseTo(corners[i][0], 10);
      expect(corner[1]).toBeCloseTo(corners[i][1], 10);
    });
    rotateCorners(corners, 360).forEach((corner, i) => expect(corner[0]).toBeCloseTo(corners[i][0], 10));
    expect(rotateCorners(corners, 0)).toEqual(corners);
  });

  it("turns the image so its handle points at the pointer, whatever the drag's first step was", () => {
    // Regression: MapLibre 6 moves a marker before firing dragstart, so the
    // start angle must come from the corners, not from the marker.
    const pointer: [number, number] = [46.69, 24.735]; // north-east of the centre
    const rotated = rotateTowards(corners, pointer);
    expect(bearingDegrees(centre, rotationHandle(rotated))).toBeCloseTo(bearingDegrees(centre, pointer), 6);
    const tilted = rotateCorners(corners, 30);
    expect(bearingDegrees(centre, rotationHandle(rotateTowards(tilted, pointer))))
      .toBeCloseTo(bearingDegrees(centre, pointer), 6);
  });

  it("places the rotation handle beyond the top edge and reads its bearing", () => {
    const handle = rotationHandle(corners);
    expect(handle[0]).toBeCloseTo(46.67, 10);
    expect(handle[1]).toBeGreaterThan(24.72);
    expect(bearingDegrees(centre, handle)).toBeCloseTo(0, 6);
    expect(bearingDegrees(centre, rotationHandle(rotateCorners(corners, 90)))).toBeCloseTo(90, 6);
  });
});

