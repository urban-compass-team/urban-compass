import { describe, expect, it } from "vitest";
import { applicabilityResultSchema, type CoverageArea, type ParcelEvidence, type ParcelGeometry, type Provenance } from "../contracts";
import { createTrack4Demo } from "../data/track4Demo";
import { checkApplicability, findCandidateGuides } from "./applicability";

function box(x1: number, y1: number, x2: number, y2: number): ParcelGeometry & { type: "Polygon" } {
  return { type: "Polygon", coordinates: [[[x1, y1], [x2, y1], [x2, y2], [x1, y2], [x1, y1]]] };
}

const parcelSource: Provenance = { label: "Test parcel record", url: "https://example.org/parcel", kind: "official", disclosure: "restricted" };
const scopeSource: Provenance = { label: "Test coverage record", url: "https://example.org/scope", kind: "official", disclosure: "public" };
const parcel: ParcelEvidence = {
  id: "parcel-1", planNumber: null, parcelNumber: null, identityStatus: "verified",
  provenance: parcelSource, geometry: box(46, 24, 47, 25), areaM2: null,
  landUse: { valueAr: null, status: "unknown", provenance: null }, edges: [],
};
const coverage: CoverageArea = {
  id: "scope-1", source: { documentId: "guide-1", editionId: "edition-2" },
  geometry: box(45, 23, 48, 26), provenance: scopeSource, status: "verified",
};

describe("polygon applicability", () => {
  it.each([
    ["inside", box(45, 23, 48, 26)],
    ["inside", box(46, 24, 47, 25)],
    ["partial", box(46.5, 23, 48, 26)],
    ["partial", box(46.2, 24.2, 46.8, 24.8)],
    ["outside", box(48, 24, 49, 25)],
    ["outside", box(47, 24, 48, 25)],
    ["outside", box(47, 25, 48, 26)],
  ] as const)("returns %s for the whole parcel against %o", (spatial, geometry) => {
    expect(applicabilityResultSchema.parse(checkApplicability(parcel, { ...coverage, geometry }))).toEqual({
      parcelId: "parcel-1", documentId: "guide-1", editionId: "edition-2", coverageAreaId: "scope-1",
      spatial, method: "polygon-test", status: "verified", provenance: scopeSource, parcelProvenance: parcelSource,
      missingEvidence: [],
    });
  });

  it("accounts for guide holes and multipart parcels and scopes", () => {
    const inside = box(46, 24, 47, 25);
    const outside = box(49, 24, 50, 25);
    const shell = box(45, 23, 48, 26);
    const hole = box(45.5, 23.5, 47.5, 25.5);
    expect(checkApplicability(parcel, { ...coverage, geometry: { type: "Polygon",
      coordinates: [shell.coordinates[0], hole.coordinates[0]] } }).spatial).toBe("outside");

    const multipartParcel: ParcelEvidence = { ...parcel, geometry: {
      type: "MultiPolygon", coordinates: [inside.coordinates, outside.coordinates],
    } };
    expect(checkApplicability(multipartParcel, coverage).spatial).toBe("partial");
    expect(checkApplicability(multipartParcel, { ...coverage, geometry: {
      type: "MultiPolygon", coordinates: [shell.coordinates, box(48.5, 23, 51, 26).coordinates],
    } }).spatial).toBe("inside");
  });

  it("returns unknown for missing and invalid boundaries without throwing", () => {
    const invalid: ParcelGeometry = { type: "Polygon",
      coordinates: [[[46, 24], [47, 25], [47, 24], [46, 25], [46, 24]]] };
    const overlappingParts: ParcelGeometry = { type: "MultiPolygon", coordinates: [
      box(46, 24, 47, 25).coordinates, box(46.5, 24, 47.5, 25).coordinates,
    ] };
    for (const [site, scope] of [
      [{ ...parcel, geometry: null }, coverage],
      [parcel, { ...coverage, geometry: null }],
      [{ ...parcel, geometry: invalid }, coverage],
      [parcel, { ...coverage, geometry: invalid }],
      [parcel, { ...coverage, geometry: overlappingParts }],
    ] as const) {
      const result = checkApplicability(site, scope);
      expect(applicabilityResultSchema.parse(result)).toMatchObject({ spatial: "unknown", status: "unknown", method: "none" });
      expect(result.missingEvidence.length).toBeGreaterThan(0);
    }
  });

  it("preserves incomplete and contradictory evidence independently of topology", () => {
    expect(checkApplicability(parcel, { ...coverage, status: "unknown" }))
      .toMatchObject({ spatial: "unknown", status: "unknown", provenance: scopeSource });
    expect(checkApplicability(parcel, { ...coverage, status: "conflicting" }))
      .toMatchObject({ spatial: "unknown", status: "conflicting" });
    expect(checkApplicability(parcel, { ...coverage, status: "partial" }))
      .toMatchObject({ spatial: "inside", status: "partial" });
    expect(checkApplicability(parcel, { ...coverage, status: "partial", provenance: null }))
      .toMatchObject({ spatial: "unknown", status: "unknown" });
  });

  it("never upgrades demo parcel or scope fixtures to verified applicability", () => {
    const demo = createTrack4Demo("success");
    const syntheticParcel = demo.site.matches[0];
    const syntheticScope = demo.coverage[0];
    for (const [site, scope] of [[syntheticParcel, syntheticScope], [parcel, syntheticScope],
      [syntheticParcel, coverage]] as const) {
      const result = applicabilityResultSchema.parse(checkApplicability(site, scope));
      expect(result.status).toBe("demo");
      expect(result.provenance).toEqual(scope.provenance);
      expect(result.parcelProvenance).toEqual(site.provenance);
    }
    expect(checkApplicability(syntheticParcel, demo.coverage[0]).spatial).toBe("inside");
    expect(checkApplicability(syntheticParcel, createTrack4Demo("unknown-scope").coverage[0]))
      .toMatchObject({ spatial: "unknown", status: "demo" });
  });

  it("filters only verified exclusions, preserving order and uncertain editions", () => {
    const outside = { ...coverage, id: "outside", geometry: box(48, 24, 49, 25) };
    const unknown = { ...coverage, id: "unknown", status: "unknown", geometry: null } satisfies CoverageArea;
    const partial = { ...outside, id: "partial", status: "partial" } satisfies CoverageArea;
    const crossing = { ...coverage, id: "crossing", geometry: box(46.5, 23, 48, 26) };
    expect(findCandidateGuides(parcel, [outside, crossing, unknown, partial])).toEqual([crossing, unknown, partial]);
    expect(findCandidateGuides({ ...parcel, geometry: null }, [outside])).toEqual([outside]);
  });
});
