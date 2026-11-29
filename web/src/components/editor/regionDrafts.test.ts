import { describe, expect, it } from "vitest";
import { regionInputSchema, type Authority, type Region } from "@/lib/layers/model";
import { draftToRegionInput, regionPatchFrom, regionToDraft, saveFingerprint } from "./regionDrafts";

const ring: [number, number][] = [[46.70, 24.70], [46.71, 24.70], [46.71, 24.71], [46.70, 24.71], [46.70, 24.70]];
const layer: Authority = {
  id: "a1", nameAr: "أمانة منطقة الرياض", color: "#b45309", documents: [], regionCount: 1, createdBy: "t", createdAt: "", updatedAt: "",
};
const region: Region = {
  id: "r1", authorityId: "a1", nameAr: "قطاع الوسط", geometry: { type: "Polygon", coordinates: [ring] },
  method: "traced-from-image", status: "partial", sourceTitle: "خريطة القطاعات", sourceUrl: "https://www.alriyadh.gov.sa/",
  accuracyNote: "تقريبي", documentIds: ["d1"], geometryPrecision: "approximate", areaM2: 1, version: 3,
  createdBy: "t", createdAt: "", updatedBy: "t", updatedAt: "",
};

describe("region drafts", () => {
  it("round-trips a saved region through a draft without changing what is saved", () => {
    const draft = regionToDraft(region, layer);
    expect(draft.properties).toMatchObject({ nameAr: "قطاع الوسط", authority: "أمانة منطقة الرياض", color: "#b45309" });
    const input = draftToRegionInput(draft, "a1", ["d1"]);
    expect(regionInputSchema.safeParse(input).success).toBe(true);
    expect(input).toMatchObject({ authorityId: "a1", nameAr: "قطاع الوسط", documentIds: ["d1"], sourceUrl: "https://www.alriyadh.gov.sa/" });
    expect(input.geometry.coordinates[0]).toEqual(ring);
  });

  it("closes an open ring from Terra Draw before saving", () => {
    const draft = { ...regionToDraft(region, layer), ring: ring.slice(0, 4) };
    expect(draftToRegionInput(draft, "a1", []).geometry.coordinates[0]).toEqual(ring);
  });

  it("builds a patch with the version and without the layer", () => {
    const patch = regionPatchFrom(draftToRegionInput(regionToDraft(region, layer), "a1", []), 3);
    expect(patch.version).toBe(3);
    expect("authorityId" in patch).toBe(false);
  });

  it("fingerprints changes that matter and ignores document order", () => {
    const base = draftToRegionInput(regionToDraft(region, layer), "a1", ["d1", "d2"]);
    expect(saveFingerprint(base)).toBe(saveFingerprint({ ...base, documentIds: ["d2", "d1"] }));
    expect(saveFingerprint(base)).not.toBe(saveFingerprint({ ...base, nameAr: "آخر" }));
  });
});
