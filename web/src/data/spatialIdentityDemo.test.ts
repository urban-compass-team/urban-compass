import { describe, expect, it } from "vitest";
import { applicabilityResultSchema } from "../contracts";
import { approximateAreaM2, insetConvexRing, type Ring } from "../lib/demoGeometry";
import {
  assessSpatialIdentity,
  documentRegister,
  identifyPoint,
  buildingEnvelope,
  clausesForActivity,
  demoAgentContext,
  demoClauses,
  demoConstraints,
  demoDocuments,
  demoParcel,
  demoParcelApproxAreaM2,
  demoScopes,
  resolveDemoSelection,
} from "./spatialIdentityDemo";

describe("spatial identity demo data", () => {
  it("labels every record as demo with demo provenance", () => {
    expect(demoParcel.identityStatus).toBe("demo");
    for (const { area } of demoScopes) expect(area.status).toBe("demo");
    for (const { edition } of demoDocuments) expect(edition.status).toBe("demo");
    for (const { clause } of demoClauses) expect(clause.status).toBe("demo");
    for (const constraint of demoConstraints) expect(constraint.status).toBe("demo");
    const everyProvenance = [
      demoParcel.provenance,
      ...demoScopes.map(({ area }) => area.provenance),
      ...demoClauses.map(({ clause }) => clause.provenance),
    ];
    for (const provenance of everyProvenance) expect(provenance?.kind).toBe("demo");
  });

  it("computes the agreed spatial identity: inside A, inside B, partially in C", () => {
    const byScope = Object.fromEntries(
      assessSpatialIdentity().map(({ scope, result }) => [scope.area.id, result]),
    );
    expect(applicabilityResultSchema.parse(byScope["demo-scope-a"]).spatial).toBe("inside");
    expect(applicabilityResultSchema.parse(byScope["demo-scope-b"]).spatial).toBe("inside");
    expect(applicabilityResultSchema.parse(byScope["demo-scope-c"]).spatial).toBe("partial");
    for (const result of Object.values(byScope)) {
      expect(result.status).toBe("demo");
      expect(result.method).toBe("polygon-test");
    }
  });

  it("narrows candidate clauses by activity without granting permission", () => {
    const residential = clausesForActivity("residential").map(({ clause }) => clause.id);
    expect(residential).toEqual([
      "demo-clause-a-general",
      "demo-clause-a-setback",
      "demo-clause-a-height",
      "demo-clause-b-coverage",
      "demo-clause-c-wadi",
    ]);
    const restaurant = clausesForActivity("restaurant");
    expect(restaurant.map(({ clause }) => clause.id)).toEqual([
      "demo-clause-a-general",
      "demo-clause-b-commercial",
      "demo-clause-c-wadi",
    ]);
    const commercial = restaurant.find(({ clause }) => clause.id === "demo-clause-b-commercial");
    expect(commercial?.noteAr).toMatch(/غير معروفة/);
    expect(demoParcel.landUse.status).toBe("unknown");
  });

  it("flags the wadi clause as undecided because the overlap is partial", () => {
    const wadi = demoClauses.find(({ clause }) => clause.id === "demo-clause-c-wadi");
    expect(wadi?.noteAr).toMatch(/جزئي/);
  });

  it("resolves clicks inside the parcel, and everything else as outside", () => {
    expect(resolveDemoSelection(46.61505, 24.635)).toEqual({ kind: "parcel" });
    expect(resolveDemoSelection(46.68, 24.71)).toEqual({ kind: "outside" });
    expect(resolveDemoSelection(46.612, 24.634)).toEqual({ kind: "outside" });
  });

  it("identifies a free point's containing demo scopes across the city", () => {
    expect(identifyPoint(46.6753, 24.7136).map(({ id }) => id)).toEqual([
      "demo-scope-d",
      "demo-scope-e",
    ]);
    expect(identifyPoint(46.55, 24.53).map(({ id }) => id)).toEqual(["demo-scope-f"]);
    expect(identifyPoint(46.85, 24.71)).toEqual([]);
    // The parcel's neighbourhood also sits inside the city-wide general scope.
    expect(identifyPoint(46.61505, 24.635).map(({ id }) => id)).toContain("demo-scope-e");
  });

  it("registers real documents as partial with official links only", () => {
    expect(documentRegister.length).toBeGreaterThanOrEqual(8);
    for (const { document, officialUrl } of documentRegister) {
      expect(document.edition.status).toBe("partial");
      expect(document.edition.provenance?.kind).toBe("official");
      expect(officialUrl).toMatch(/^https:\/\/(www\.|apps\.|hanifaurbancode\.)?(rcrc\.gov\.sa|alriyadh\.gov\.sa|balady\.gov\.sa|sbc\.gov\.sa)\//);
    }
  });

  it("builds an illustrative envelope inset 3 m on the front edge, capped at 8 m", () => {
    const envelope = buildingEnvelope();
    expect(envelope).not.toBeNull();
    expect(envelope!.heightM).toBe(8);
    expect(envelope!.setbackM).toBe(3);
    // The envelope is DERIVED from the constraints, so it cannot drift from them.
    const setbackConstraint = demoConstraints.find(({ kind }) => kind === "setback")!;
    const heightConstraint = demoConstraints.find(({ kind }) => kind === "max_height")!;
    expect(envelope!.setbackM).toBe(setbackConstraint.value);
    expect(envelope!.heightM).toBe(heightConstraint.value);
    const ring = envelope!.geometry.coordinates[0];
    const parcelRing = (demoParcel.geometry as { coordinates: Ring[] }).coordinates[0];
    const envelopeArea = approximateAreaM2(ring);
    const parcelArea = approximateAreaM2(parcelRing);
    expect(envelopeArea).toBeGreaterThan(0);
    expect(envelopeArea).toBeLessThan(parcelArea);
    // Front setback of 3 m on a ~44 m deep parcel removes roughly 3/44 of the area.
    expect(envelopeArea / parcelArea).toBeGreaterThan(0.85);
    const lats = (points: Ring) => points.map(([, lat]) => lat);
    const lons = (points: Ring) => points.map(([lon]) => lon);
    // Only the front (south) edge moves inward; the other three edges stay put.
    expect(Math.min(...lons(ring))).toBeCloseTo(Math.min(...lons(parcelRing)), 9);
    expect(Math.max(...lons(ring))).toBeCloseTo(Math.max(...lons(parcelRing)), 9);
    expect(Math.max(...lats(ring))).toBeCloseTo(Math.max(...lats(parcelRing)), 9);
    expect(Math.min(...lats(ring))).toBeCloseTo(Math.min(...lats(parcelRing)) + 3 / 110_574, 7);
    expect(demoParcelApproxAreaM2).toBeGreaterThan(1000);
  });

  it("hands the agent only demo facts plus candidate-document metadata", () => {
    const context = demoAgentContext("residential");
    expect(context.disclaimer).toMatch(/توضيحية/);
    expect(context.scopes).toHaveLength(6);
    expect(context.scopes.every(({ status }) => status === "demo")).toBe(true);
    expect(context.clauses).toHaveLength(5);
    expect(context.gaps.length).toBeGreaterThan(0);
    const wadiScope = context.scopes.find(({ scope }) => scope.includes("وادي حنيفة"));
    expect(wadiScope?.candidateDocuments.map(({ id }) => id)).toEqual(["SRC-03", "SRC-04"]);
    for (const { candidateDocuments } of context.scopes) {
      for (const candidate of candidateDocuments) {
        expect(candidate.officialUrl).toMatch(/^https:\/\//);
        expect(candidate.status).toBe("partial-source-only");
      }
    }
  });
});

describe("demo geometry helpers", () => {
  const square: Ring = [
    [46.6, 24.6],
    [46.601, 24.6],
    [46.601, 24.601],
    [46.6, 24.601],
    [46.6, 24.6],
  ];

  it("insets a clockwise ring the same way as a counter-clockwise one", () => {
    const clockwise = [...square].reverse() as Ring;
    const a = insetConvexRing(square, [{ edge: 0, metres: 10 }]);
    const b = insetConvexRing(clockwise, [{ edge: 3, metres: 10 }]);
    expect(a).not.toBeNull();
    expect(b).not.toBeNull();
    expect(approximateAreaM2(a!)).toBeCloseTo(approximateAreaM2(b!), 3);
  });

  it("returns null when setbacks consume the parcel", () => {
    expect(insetConvexRing(square, [{ edge: 0, metres: 200 }])).toBeNull();
  });

  it("rejects concave rings instead of producing a self-intersecting inset", () => {
    const lShape: Ring = [
      [46.6, 24.6],
      [46.602, 24.6],
      [46.602, 24.602],
      [46.601, 24.602],
      [46.601, 24.601], // concave corner
      [46.6, 24.601],
      [46.6, 24.6],
    ];
    expect(insetConvexRing(lShape, [{ edge: 0, metres: 5 }])).toBeNull();
  });
});
