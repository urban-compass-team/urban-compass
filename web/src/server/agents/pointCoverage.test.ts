import { describe, expect, it } from "vitest";
import { NO_SCOPES_GAP } from "@/data/spatialIdentityDemo";
import { parcelContextForModel, pointContextForModel, AUTHORITY_COVERAGE_NOTE, PARCEL_COVERAGE_NOTE } from "./pointCoverage";

const outside = {
  disclaimer: "النقطة المختارة إحداثيات على الخريطة وليست قطعة أرض مُعرَّفة.",
  point: { lat: 24.76, lon: 46.6 },
  covered: false,
  activity: "سكني",
  scopes: [],
  gaps: ["النقطة خارج تغطية البيانات الحالية؛ هذا لا يعني عدم وجود اشتراطات عليها.", NO_SCOPES_GAP, "لا يوجد سجل ملكية."],
};
const layers = (regions: number) => ({
  note: "مرشّحة",
  focus: null,
  authorities: regions === 0 ? [] : [{ nameAr: "مؤسسة المسار الرياضي", regions: Array.from({ length: regions }, (_, i) => ({ nameAr: `نطاق ${i}`, status: "draft", geometryPrecision: "approximate" as const, documents: [] })) }],
});

describe("pointContextForModel", () => {
  it("does not tell the model the point is outside coverage when authority zones cover it", () => {
    const sent = pointContextForModel({ ...outside, authorityLayers: layers(1) });
    expect(sent).not.toHaveProperty("covered");
    expect(sent).not.toHaveProperty("scopes");
    expect((sent as { coverage?: string }).coverage).toBe(AUTHORITY_COVERAGE_NOTE);
    expect(sent.gaps).toEqual(["لا يوجد سجل ملكية."]);
    expect(JSON.stringify(sent)).not.toContain("خارج تغطية");
  });

  it("leaves the context alone when no authority zone covers the point", () => {
    const context = { ...outside, authorityLayers: layers(0) };
    expect(pointContextForModel(context)).toBe(context);
    const noLayers = { ...outside, authorityLayers: null };
    expect(pointContextForModel(noLayers)).toBe(noLayers);
  });
});

describe("parcelContextForModel", () => {
  const parcel = { parcel: { id: "DEMO-P001" }, scopes: [], gaps: ["القطعة شكل اصطناعي.", NO_SCOPES_GAP] };

  it("replaces the 'no zones on the map' gap when authority zones cover the parcel", () => {
    const sent = parcelContextForModel({ ...parcel, authorityLayers: layers(1) });
    expect(sent).not.toHaveProperty("scopes");
    expect((sent as { coverage?: string }).coverage).toBe(PARCEL_COVERAGE_NOTE);
    expect(sent.gaps).toEqual(["القطعة شكل اصطناعي."]);
  });

  it("leaves the parcel context alone without covering zones", () => {
    const context = { ...parcel, authorityLayers: layers(0) };
    expect(parcelContextForModel(context)).toBe(context);
  });
});
