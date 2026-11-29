import { describe, expect, it } from "vitest";
import {
  authorityInputSchema,
  authorityNameKey,
  nextLayerColor,
  documentInputSchema,
  LAYER_COLORS,
  regionInputSchema,
  regionPatchSchema,
  validateRegionGeometry,
} from "./model";

// ~1.1 km × ~1.1 km square in Riyadh (closed ring).
const square: [number, number][] = [
  [46.70, 24.70], [46.71, 24.70], [46.71, 24.71], [46.70, 24.71], [46.70, 24.70],
];
const polygon = { type: "Polygon" as const, coordinates: [square] };

const region = {
  authorityId: "a1",
  nameAr: "نطاق المحور",
  geometry: polygon,
  method: "traced-from-image" as const,
  status: "partial" as const,
  sourceTitle: "",
  sourceUrl: "",
  accuracyNote: "",
  documentIds: [],
};

describe("authority input", () => {
  it("accepts a name with documents; the colour is optional", () => {
    const parsed = authorityInputSchema.parse({
      nameAr: "  الهيئة الملكية لمدينة الرياض ",
      documents: [{ titleAr: "دليل المحور", url: "https://www.rcrc.gov.sa/publications/" }],
    });
    expect(parsed.nameAr).toBe("الهيئة الملكية لمدينة الرياض");
    expect(parsed.color).toBeUndefined();
    expect(parsed.documents[0]).toMatchObject({ status: "partial", edition: "", effectiveFrom: null, registerId: null });
  });

  it("matches the same authority written differently, and picks unused colours", () => {
    expect(authorityNameKey(" أمانة  منطقة الرياض")).toBe(authorityNameKey("امانه منطقة الرياض"));
    expect(nextLayerColor([])).toBe(LAYER_COLORS[0]);
    expect(nextLayerColor([LAYER_COLORS[0].toUpperCase()])).toBe(LAYER_COLORS[1]);
  });

  it("rejects an empty name and a bad colour", () => {
    expect(authorityInputSchema.safeParse({ nameAr: "  " }).success).toBe(false);
    expect(authorityInputSchema.safeParse({ nameAr: "جهة", color: "red" }).success).toBe(false);
  });
});

describe("document input", () => {
  it("only accepts http(s) links or an empty link", () => {
    expect(documentInputSchema.safeParse({ titleAr: "د", url: "javascript:alert(1)" }).success).toBe(false);
    expect(documentInputSchema.safeParse({ titleAr: "د", url: "" }).success).toBe(true);
  });

  it("never lets an editor mark a document verified", () => {
    expect(documentInputSchema.safeParse({ titleAr: "د", status: "verified" }).success).toBe(false);
  });

  it("checks the effective date format", () => {
    expect(documentInputSchema.safeParse({ titleAr: "د", effectiveFrom: "2026-02-30" }).success).toBe(false);
    expect(documentInputSchema.parse({ titleAr: "د", effectiveFrom: "2026-02-01" }).effectiveFrom).toBe("2026-02-01");
  });
});

describe("region input", () => {
  it("accepts a valid hand-drawn polygon", () => {
    expect(regionInputSchema.safeParse(region).success).toBe(true);
  });

  it("never accepts a hand-drawn region as verified", () => {
    expect(regionInputSchema.safeParse({ ...region, status: "verified" }).success).toBe(false);
  });

  it("requires a version for a patch", () => {
    expect(regionPatchSchema.safeParse({ nameAr: "جديد" }).success).toBe(false);
    expect(regionPatchSchema.safeParse({ nameAr: "جديد", version: 1 }).success).toBe(true);
  });
});

describe("validateRegionGeometry", () => {
  it("accepts a closed simple ring", () => {
    expect(validateRegionGeometry(polygon)).toEqual({ ok: true });
  });

  it("rejects open, degenerate, self-intersecting and out-of-range rings", () => {
    expect(validateRegionGeometry({ type: "Polygon", coordinates: [square.slice(0, 4)] })).toMatchObject({ ok: false, reason: "not_closed" });
    expect(validateRegionGeometry({ type: "Polygon", coordinates: [[[46.7, 24.7], [46.71, 24.7], [46.7, 24.7]]] }))
      .toMatchObject({ ok: false, reason: "too_few_points" });
    const bowtie: [number, number][] = [[46.70, 24.70], [46.71, 24.71], [46.71, 24.70], [46.70, 24.71], [46.70, 24.70]];
    expect(validateRegionGeometry({ type: "Polygon", coordinates: [bowtie] })).toMatchObject({ ok: false, reason: "self_intersecting" });
    const far = square.map(([lon, lat]) => [lon - 40, lat] as [number, number]);
    expect(validateRegionGeometry({ type: "Polygon", coordinates: [far] })).toMatchObject({ ok: false, reason: "outside_saudi_arabia" });
  });

  it("rejects holes, because the editor and the map only handle outer rings", () => {
    const hole: [number, number][] = [[46.702, 24.702], [46.703, 24.702], [46.703, 24.703], [46.702, 24.702]];
    expect(validateRegionGeometry({ type: "Polygon", coordinates: [square, hole] })).toMatchObject({ ok: false, reason: "has_holes" });
  });
});
