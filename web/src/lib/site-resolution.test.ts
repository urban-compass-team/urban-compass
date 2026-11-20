import { describe, expect, it } from "vitest";
import { irqahDataset } from "@/data/irqah";
import { resolveSite } from "./site-resolution";

describe("Irqah parcel resolution", () => {
  const parcels = irqahDataset.parcels;

  it("resolves a map click and an Arabic-digit search to the same parcel", () => {
    const click = resolveSite({ kind: "point", lon: 46.57410, lat: 24.68990 }, parcels);
    const search = resolveSite({ kind: "plan-parcel", planNumber: "٣١٦٤", parcelNumber: "١٩٣" }, parcels);
    expect(click.outcome).toBe("match");
    expect(click.matches).toEqual(search.matches);
    expect(search.matches[0].id).toBe("318872");
    expect(search.matches[0].geometry).toBeNull();
    expect(resolveSite({ kind: "point", lon: 46.57411, lat: 24.68990 }, parcels).outcome).toBe("none");
  });

  it("preserves leading zeroes and exposes missing fields", () => {
    const exact = resolveSite({ kind: "plan-parcel", planNumber: "0001", parcelNumber: "002" }, parcels);
    const different = resolveSite({ kind: "plan-parcel", planNumber: "1", parcelNumber: "2" }, parcels);
    expect(exact.matches[0].landUse).toBeNull();
    expect(different.outcome).toBe("none");
  });

  it("keeps a shared boundary ambiguous and reports clicks without records", () => {
    const boundary = resolveSite({ kind: "point", lon: 46.5826, lat: 24.6842 }, parcels);
    const missing = resolveSite({ kind: "point", lon: 46.59, lat: 24.69 }, parcels);
    expect(boundary.outcome).toBe("ambiguous");
    expect(boundary.matches).toHaveLength(2);
    expect(missing.outcome).toBe("none");
  });
});
