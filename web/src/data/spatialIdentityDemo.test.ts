import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { applicabilityResultSchema } from "../contracts";
import { approximateAreaM2, insetConvexRing, ringContains, type Ring } from "../lib/demoGeometry";
import { TEST_SCENARIO } from "../test/demoScenario";

const hittinDraft: { features: { properties: { id: string }; geometry: { coordinates: number[][][] } }[] } = JSON.parse(
  // Read from the package root (vitest's cwd): this file runs under jsdom, where import.meta.url is not a file URL.
  readFileSync("src/data/scopes/drafts/hittin-approx.geojson", "utf8"),
);
import { isResidentialLandUse } from "./activity";
import {
  assessSpatialIdentity,
  buildingEnvelope,
  clausesForActivity,
  DEMO_DATA,
  demoAgentContext,
  demoParcel,
  demoParcelApproxAreaM2,
  demoParcels,
  demoViewModel,
  DEMO_PARCEL_VIEW,
  documentRegister,
  identifyPoint,
  makeDemoParcel,
  NO_SCOPES_GAP,
  pointAgentContext,
  resolveDemoSelection,
  scopesFromCollection,
} from "./spatialIdentityDemo";

describe("production demo data after the 28 Nov removal", () => {
  it("shows no scopes, no demo clauses and no 3D envelope until traced scopes are added", () => {
    expect(DEMO_DATA.scopes).toEqual([]);
    const model = demoViewModel();
    expect(model.scopes).toEqual([]);
    expect(model.clauses).toEqual([]);
    expect(model.envelope).toBeNull();
    // The real document register and the synthetic parcel stay available.
    expect(model.documents.length).toBeGreaterThanOrEqual(8);
    expect(model.parcel.id).toBe("DEMO-P001");
  });

  it("treats every point as uncovered and tells the agent why", () => {
    expect(identifyPoint(46.6753, 24.7136)).toEqual([]);
    const point = pointAgentContext("residential", 24.7136, 46.6753);
    expect(point.covered).toBe(false);
    expect(point.gaps).toContain(NO_SCOPES_GAP);
    const parcel = demoAgentContext("residential");
    expect(parcel.scopes).toEqual([]);
    expect(parcel.clauses).toEqual([]);
    expect(parcel.constraints).toEqual([]);
    expect(parcel.gaps).toContain(NO_SCOPES_GAP);
  });

  it("keeps the synthetic parcel labelled demo and resolves clicks against it", () => {
    expect(demoParcel.identityStatus).toBe("demo");
    expect(demoParcel.provenance?.kind).toBe("demo");
    expect(demoParcelApproxAreaM2).toBeGreaterThan(1000);
    // Production parcel: a synthetic shape inside the Hittin district, where the two drawn regions cross.
    expect(resolveDemoSelection(46.589148, 24.754059)).toEqual({ kind: "parcel", parcelId: "DEMO-P001" });
    expect(resolveDemoSelection(46.589148, 24.7546)).toEqual({ kind: "outside" });
    expect(resolveDemoSelection(46.61505, 24.635)).toEqual({ kind: "outside" });
    expect(DEMO_PARCEL_VIEW.center).toEqual([46.589148, 24.754059]);
    // The test scenario keeps its own parcel, where its scopes were drawn.
    expect(resolveDemoSelection(46.61505, 24.635, TEST_SCENARIO)).toEqual({ kind: "parcel", parcelId: "DEMO-P001" });
    expect(resolveDemoSelection(46.612, 24.634, TEST_SCENARIO)).toEqual({ kind: "outside" });
    expect(demoViewModel(TEST_SCENARIO).views.parcel.center).toEqual([46.61505, 24.635]);
  });

  it("registers real documents as partial with official links only", () => {
    expect(documentRegister.length).toBeGreaterThanOrEqual(8);
    for (const { document, officialUrl } of documentRegister) {
      expect(document.edition.status).toBe("partial");
      expect(document.edition.provenance?.kind).toBe("official");
      expect(officialUrl).toMatch(/^https:\/\/(www\.|apps\.|hanifaurbancode\.)?(rcrc\.gov\.sa|alriyadh\.gov\.sa|balady\.gov\.sa|sbc\.gov\.sa)\//);
    }
  });
});

describe("the twenty synthetic neighbour parcels in Hittin", () => {
  const model = demoViewModel();
  const centre = (ring: readonly (readonly number[])[]) => {
    const points = ring.slice(0, -1);
    return [points.reduce((sum, [lon]) => sum + lon, 0) / points.length, points.reduce((sum, [, lat]) => sum + lat, 0) / points.length];
  };

  it("adds twenty parcels with unique ids next to DEMO-P001, every one labelled demo", () => {
    // Twenty neighbours, plus DEMO-P022 added outside both regions.
    expect(DEMO_DATA.neighbours).toHaveLength(21);
    expect(model.parcels).toHaveLength(22);
    expect(model.parcels[0]).toBe(model.parcel);
    const ids = model.parcels.map(({ id }) => id);
    expect(ids).toEqual(Array.from({ length: 22 }, (_, index) => `DEMO-P${String(index + 1).padStart(3, "0")}`));
    for (const parcel of demoParcels()) {
      expect(parcel.identityStatus, parcel.id).toBe("demo");
      expect(parcel.provenance?.kind, parcel.id).toBe("demo");
      expect(parcel.planNumber, parcel.id).toBeNull();
      // An invented land use is stored as demo; a missing one stays unknown. Never verified.
      expect(parcel.landUse.status, parcel.id).toBe(parcel.landUse.valueAr ? "demo" : "unknown");
    }
  });

  it("keeps them inside the Hittin outline, close together, and not overlapping", () => {
    const [originLon, originLat] = DEMO_PARCEL_VIEW.center;
    for (const { id, ring } of model.parcels) {
      for (const [lon, lat] of ring) {
        expect(lon, id).toBeGreaterThan(46.5725);
        expect(lon, id).toBeLessThan(46.6294);
        expect(lat, id).toBeGreaterThan(24.7363);
        expect(lat, id).toBeLessThan(24.7863);
      }
      const [lon, lat] = centre(ring);
      const metres = Math.hypot((lon - originLon) * 101_085, (lat - originLat) * 110_574);
      expect(metres, id).toBeLessThan(260);
    }
    // No corner of one parcel, pulled 10% towards its own centre, lies inside another parcel.
    for (const a of model.parcels) {
      const [centreLon, centreLat] = centre(a.ring);
      for (const b of model.parcels) {
        if (a.id === b.id) continue;
        expect(ringContains(b.ring as Ring, centreLon, centreLat), `${a.id} centre in ${b.id}`).toBe(false);
        for (const [lon, lat] of a.ring) {
          const inside = ringContains(b.ring as Ring, lon + (centreLon - lon) * 0.1, lat + (centreLat - lat) * 0.1);
          expect(inside, `${a.id} corner in ${b.id}`).toBe(false);
        }
      }
    }
  });

  it("sits each group inside the drawn Hittin regions, on different sides of their boundaries (moved 30 Nov)", () => {
    // The two regions on the public map were loaded from this draft file; the live ones are in the database.
    const region = (id: string) => hittinDraft.features.find(({ properties }) => properties.id === id)!.geometry.coordinates[0] as Ring;
    const wadiHanifah = region("hittin-wh-approx");
    const sportsBoulevard = region("hittin-sb-approx");
    const crossing = [46.589514, 24.753958]; // WH east edge meets the SB south edge
    const zonesOf = ({ id, ring }: (typeof model.parcels)[number]) => {
      // Corners and centre agree, so a click anywhere in the parcel meets the same regions.
      const answers = [...ring.slice(0, -1), centre(ring)].map(
        ([lon, lat]) => `${ringContains(wadiHanifah, lon, lat) ? "WH" : ""}${ringContains(sportsBoulevard, lon, lat) ? "SB" : ""}`,
      );
      expect(new Set(answers).size, `${id}: one answer for the whole parcel`).toBe(1);
      return answers[0];
    };
    for (const parcel of model.parcels) {
      const number = Number(parcel.id.slice(-3));
      // DEMO-P001 in both; the six-lot group in the Sports Boulevard region only; the fourteen-lot group in Wadi Hanifah only.
      // DEMO-P022 was added outside both, as the fourth case.
      expect(zonesOf(parcel), parcel.id).toBe(number === 1 ? "WHSB" : number === 22 ? "" : number <= 7 ? "SB" : "WH");
      const [lon, lat] = centre(parcel.ring);
      expect(Math.hypot((lon - crossing[0]) * 101_085, (lat - crossing[1]) * 110_574), `${parcel.id} near the crossing`).toBeLessThan(190);
    }
  });

  it("varies their data: sizes, land uses, building status, street width", () => {
    const neighbours = model.parcels.slice(1);
    const areas = neighbours.map(({ approxAreaM2 }) => approxAreaM2);
    expect(Math.min(...areas)).toBeGreaterThan(600);
    expect(Math.max(...areas)).toBeLessThan(1500);
    expect(new Set(areas).size).toBeGreaterThanOrEqual(5);
    for (const { id, frontageM } of neighbours) expect(frontageM, id).toBeGreaterThan(15);
    const uses = new Set(neighbours.map(({ landUse }) => landUse.valueAr));
    expect(uses.size).toBeGreaterThanOrEqual(6);
    expect(uses.has(null)).toBe(true);
    expect(new Set(neighbours.map(({ facts }) => facts!.building))).toEqual(new Set(["vacant", "existing", "uncertain"]));
    expect(new Set(neighbours.map(({ facts }) => facts!.streetWidthM)).size).toBe(2);
    expect(neighbours.filter(({ facts }) => facts!.corner).length).toBe(5);
    // Floors are given exactly for existing buildings.
    for (const { id, facts } of neighbours) expect(facts!.existingFloors !== null, id).toBe(facts!.building === "existing");
    // The primary parcel is residential by an invented value (30 Nov), so the overlap of the two regions can be checked.
    expect(model.parcel.facts).toMatchObject({ building: "vacant", buildingSystem: "T3.1" });
    expect(model.parcel.landUse).toEqual({ valueAr: "سكني", status: "demo" });
  });

  it("resolves a click to the parcel under it and hands the agent that parcel, flagged as invented", () => {
    const seventh = model.parcels[6];
    const [lon, lat] = centre(seventh.ring);
    expect(resolveDemoSelection(lon, lat)).toEqual({ kind: "parcel", parcelId: "DEMO-P007" });
    const context = demoAgentContext("residential", DEMO_DATA, DEMO_DATA.neighbours[5]);
    expect(context.parcel.id).toBe("DEMO-P007");
    expect(context.parcel.landUse).toBe("سكني – تجاري (قيمة توضيحية مخترعة)");
    expect(context.parcel).toHaveProperty("inventedDemoFacts.building", "existing");
    expect(demoAgentContext("residential").parcel).toHaveProperty("inventedDemoFacts.buildingSystem", "T3.1");
    expect(demoAgentContext("residential").parcel.landUse).toBe("سكني (قيمة توضيحية مخترعة)");
    expect(demoAgentContext("residential", DEMO_DATA, DEMO_DATA.neighbours[4]).parcel.landUse).toBe("غير معروف");
  });
});

describe("residential-only MVP gate", () => {
  it("treats only the exact residential class as residential", () => {
    expect(isResidentialLandUse("سكني")).toBe(true);
    expect(isResidentialLandUse(" سكني ")).toBe(true);
    for (const other of ["سكني – تجاري", "تجاري", "مساجد", "", null, undefined]) {
      expect(isResidentialLandUse(other), String(other)).toBe(false);
    }
  });

  it("flags each parcel from the land use on its card", () => {
    const { parcels, parcel } = demoViewModel();
    for (const { id, landUse, residential } of parcels) expect(residential, id).toBe(landUse.valueAr === "سكني");
    // Ten of the first twenty neighbours, plus DEMO-P001 and DEMO-P022 (both made residential on 30 Nov).
    expect(parcels.filter(({ residential }) => residential)).toHaveLength(12);
    expect(parcel.residential).toBe(true);
  });

  it("assumes a building system for residential parcels only, as an invented demo value", () => {
    const { parcels } = demoViewModel();
    for (const { id, residential, facts } of parcels.slice(1)) {
      expect(facts!.buildingSystem !== null, id).toBe(residential);
    }
    const systems = parcels.map(({ facts }) => facts?.buildingSystem).filter(Boolean);
    expect(systems.filter((code) => code === "T3.1")).toHaveLength(9);
    expect(systems.filter((code) => code === "T4.1")).toHaveLength(3);
    const context = demoAgentContext("residential", DEMO_DATA, DEMO_DATA.neighbours[1]);
    expect(context.parcel).toHaveProperty("inventedDemoFacts.buildingSystem", "T3.1");
  });

  it("hands the agent no clauses or constraints for a parcel that is not residential", () => {
    const commercial = { ...TEST_SCENARIO, parcel: makeDemoParcel(TEST_SCENARIO.parcel.geometry, "DEMO-P001", "تجاري"), facts: {} };
    const context = demoAgentContext("residential", commercial);
    expect(context.parcel.residential).toBe(false);
    expect(context.activity).toBe("غير محدد");
    expect(context.clauses).toEqual([]);
    expect(context.constraints).toEqual([]);
    expect(context.gaps.join(" ")).toContain("متاح حاليًا للقطع المصنّفة سكنية فقط");
    // The residential test parcel still gets them.
    const residential = demoAgentContext("residential", TEST_SCENARIO);
    expect(residential.parcel.residential).toBe(true);
    expect(residential.clauses.length).toBeGreaterThan(0);
    expect(residential.gaps.join(" ")).not.toContain("سكنية فقط");
  });
});

describe("scopes from the scope editor's GeoJSON export", () => {
  const around = (lon: number, lat: number, d: number) => [[
    [lon - d, lat - d], [lon + d, lat - d], [lon + d, lat + d], [lon - d, lat + d], [lon - d, lat - d],
  ]];
  const collection = {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        id: "sector-centre",
        geometry: { type: "Polygon", coordinates: around(46.61505, 24.635, 0.02) },
        properties: {
          nameAr: "قطاع الوسط (اختبار)", authority: "أمانة منطقة الرياض", kind: "special",
          sourceTitle: "مكاتب مدينتي", sourceUrl: "https://www.alriyadh.gov.sa/", method: "traced-from-image",
          status: "partial", accuracyNote: "تقريبي", color: "#1d4ed8",
          candidateDocumentIds: ["SRC-05", "NOT-REGISTERED"],
        },
      },
      {
        type: "Feature",
        id: "far-away",
        geometry: { type: "Polygon", coordinates: around(46.9, 24.9, 0.01) },
        properties: { nameAr: "نطاق بعيد", status: "verified", color: "#be123c" },
      },
    ],
  };

  it("maps features to scopes, keeps registered candidates only, and assesses the parcel with JSTS", () => {
    const scopes = scopesFromCollection(collection);
    expect(scopes.map(({ id }) => id)).toEqual(["sector-centre", "far-away"]);
    const [centre, far] = scopes;
    expect(centre).toMatchObject({ nameAr: "قطاع الوسط (اختبار)", color: "#1d4ed8", candidateDocumentIds: ["SRC-05"] });
    expect(centre.roleAr).toContain("أمانة منطقة الرياض");
    expect(centre.area.status).toBe("partial");
    expect(centre.area.provenance).toMatchObject({ kind: "unknown", url: "https://www.alriyadh.gov.sa/" });
    // A hand-drawn boundary can never arrive as verified.
    expect(far.area.status).toBe("unknown");

    const data = { ...TEST_SCENARIO, scopes };
    const spatial = Object.fromEntries(assessSpatialIdentity(data).map(({ scope, result }) => [scope.id, result.spatial]));
    expect(spatial).toEqual({ "sector-centre": "inside", "far-away": "outside" });
    expect(identifyPoint(46.61505, 24.635, data).map(({ id }) => id)).toEqual(["sector-centre"]);
    expect(pointAgentContext("residential", 24.635, 46.61505, data).scopes[0].candidateDocuments.map(({ id }) => id))
      .toEqual(["SRC-05"]);
  });

  it("returns no scopes for an empty or malformed file", () => {
    expect(scopesFromCollection({ type: "FeatureCollection", features: [] })).toEqual([]);
    expect(scopesFromCollection("nope")).toEqual([]);
  });
});

describe("demo logic on the TEST-ONLY legacy scenario", () => {
  it("labels every scenario record as demo with demo provenance", () => {
    for (const { area } of TEST_SCENARIO.scopes) expect(area.status).toBe("demo");
    for (const { edition } of TEST_SCENARIO.documents) expect(edition.status).toBe("demo");
    for (const { clause } of TEST_SCENARIO.clauses) expect(clause.status).toBe("demo");
    for (const constraint of TEST_SCENARIO.constraints) expect(constraint.status).toBe("demo");
    const everyProvenance = [
      ...TEST_SCENARIO.scopes.map(({ area }) => area.provenance),
      ...TEST_SCENARIO.clauses.map(({ clause }) => clause.provenance),
    ];
    for (const provenance of everyProvenance) expect(provenance?.kind).toBe("demo");
  });

  it("computes the spatial identity: inside A, inside B, partially in C", () => {
    const byScope = Object.fromEntries(
      assessSpatialIdentity(TEST_SCENARIO).map(({ scope, result }) => [scope.area.id, result]),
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
    expect(clausesForActivity("residential", TEST_SCENARIO).map(({ clause }) => clause.id)).toEqual([
      "demo-clause-a-general",
      "demo-clause-a-setback",
      "demo-clause-a-height",
      "demo-clause-b-coverage",
      "demo-clause-c-wadi",
    ]);
    const restaurant = clausesForActivity("restaurant", TEST_SCENARIO);
    expect(restaurant.map(({ clause }) => clause.id)).toEqual([
      "demo-clause-a-general",
      "demo-clause-b-commercial",
      "demo-clause-c-wadi",
    ]);
    expect(restaurant.find(({ clause }) => clause.id === "demo-clause-b-commercial")?.noteAr).toMatch(/غير معروفة/);
    expect(demoParcel.landUse.status).toBe("demo");
  });

  it("identifies a free point's containing scopes across the city", () => {
    expect(identifyPoint(46.6753, 24.7136, TEST_SCENARIO).map(({ id }) => id)).toEqual(["demo-scope-d", "demo-scope-e"]);
    expect(identifyPoint(46.55, 24.53, TEST_SCENARIO).map(({ id }) => id)).toEqual(["demo-scope-f"]);
    expect(identifyPoint(46.85, 24.71, TEST_SCENARIO)).toEqual([]);
  });

  it("builds an illustrative envelope inset 3 m on the front edge, capped at 8 m", () => {
    expect(buildingEnvelope()).toBeNull();
    const envelope = buildingEnvelope(TEST_SCENARIO);
    expect(envelope).not.toBeNull();
    expect(envelope!.heightM).toBe(8);
    expect(envelope!.setbackM).toBe(3);
    const ring = envelope!.geometry.coordinates[0];
    const parcelRing = (TEST_SCENARIO.parcel.geometry as { coordinates: Ring[] }).coordinates[0];
    const envelopeArea = approximateAreaM2(ring);
    const parcelArea = approximateAreaM2(parcelRing);
    expect(envelopeArea).toBeGreaterThan(0);
    expect(envelopeArea / parcelArea).toBeGreaterThan(0.85);
    expect(envelopeArea).toBeLessThan(parcelArea);
    const lats = (points: Ring) => points.map(([, lat]) => lat);
    expect(Math.min(...lats(ring))).toBeCloseTo(Math.min(...lats(parcelRing)) + 3 / 110_574, 7);
  });

  it("hands the agent facts plus candidate-document metadata, flagging partial overlaps", () => {
    const context = demoAgentContext("residential", TEST_SCENARIO);
    expect(context.scopes).toHaveLength(6);
    expect(context.clauses).toHaveLength(5);
    expect(context.gaps.join(" ")).toContain("تقاطع جزئي");
    expect(context.gaps).not.toContain(NO_SCOPES_GAP);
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
