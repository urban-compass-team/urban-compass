// @vitest-environment node
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ringContains } from "@/lib/demoGeometry";
import { parseImport, toExportCollection, type ScopeCollection } from "@/lib/scopes/scopeDraft";
import { DEMO_DATA } from "../../spatialIdentityDemo";
import production from "../scopes.json" with { type: "json" };

const draft: ScopeCollection = JSON.parse(readFileSync(new URL("./hittin-approx.geojson", import.meta.url), "utf8"));
const ids = draft.features.map(({ id }) => id);
const parsed = parseImport(draft, () => "unexpected-new-id");
const ringOf = (id: string) => parsed.drafts.find((scope) => scope.id === id)!.ring;

// Outline of Hittin in the open districts dataset the shapes were derived from.
const HITTIN = { west: 46.5725, east: 46.6294, south: 24.7363, north: 24.7863 };

describe("Hittin approximate scope drafts", () => {
  it("imports into the scope editor without a rejected field or feature", () => {
    expect(parsed.skipped).toBe(0);
    expect(parsed.notes).toEqual([]);
    expect(parsed.drafts.map(({ id }) => id)).toEqual(["hittin-wh-approx", "hittin-sb-approx"]);
  });

  it("is exactly what the editor would export, so it round-trips through /editor", () => {
    expect(toExportCollection(parsed.drafts, draft.metadata.exportedAt).features).toEqual(draft.features);
  });

  it("never claims an official source or more than demo status", () => {
    for (const { properties } of draft.features) {
      expect(properties.status).toBe("demo");
      expect(properties.sourceUrl).toBe("");
      expect(properties.geometryPrecision).toBe("approximate");
      expect(properties.nameAr).toContain("تقريبي");
      expect(properties.accuracyNote.length).toBeGreaterThan(40);
    }
    expect(draft.features[0].properties.accuracyNote).toContain("غير متحقق منه");
    expect(draft.metadata.note).toContain("not on the public map");
  });

  it("keeps both shapes inside the Hittin outline", () => {
    for (const id of ids) {
      for (const [lon, lat] of ringOf(id)) {
        expect(lon, id).toBeGreaterThanOrEqual(HITTIN.west);
        expect(lon, id).toBeLessThanOrEqual(HITTIN.east);
        expect(lat, id).toBeGreaterThanOrEqual(HITTIN.south);
        expect(lat, id).toBeLessThanOrEqual(HITTIN.north);
      }
    }
  });

  it("overlaps only near the north-west corner, and covers neither shape at the district centre", () => {
    const corner = [46.57695, 24.77343] as const;
    const centre = [46.60068, 24.76213] as const;
    for (const id of ids) {
      expect(ringContains(ringOf(id), ...corner), id).toBe(true);
      expect(ringContains(ringOf(id), ...centre), id).toBe(false);
    }
  });

  it("stays off the public map: production scopes are still empty (owner decision, 28 Nov 2026)", () => {
    expect(production.features).toEqual([]);
    expect(DEMO_DATA.scopes).toEqual([]);
  });
});
