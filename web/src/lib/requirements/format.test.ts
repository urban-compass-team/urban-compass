import { describe, expect, it } from "vitest";
import { categoryLabel, formatConstraint } from "./format";

describe("formatConstraint", () => {
  it("reads each comparator in Arabic with the unit", () => {
    expect(formatConstraint({ kind: "min_lot_area", comparator: "min", value: 25000, unit: "m2" })).toBe("لا يقل عن ٢٥٬٠٠٠ م²");
    expect(formatConstraint({ kind: "max_floors", comparator: "max", value: 3, unit: "floors" })).toBe("لا يزيد على ٣ أدوار");
    expect(formatConstraint({ kind: "w", comparator: "range", value: 38, valueMax: 50, unit: "m" })).toBe("بين ٣٨ و٥٠ م");
    expect(formatConstraint({ kind: "c", comparator: "eq", value: 60, unit: "percent" })).toBe("٦٠ ٪");
  });

  it("shows nothing without a constraint and keeps unknown units and comparators visible", () => {
    expect(formatConstraint(null)).toBeNull();
    expect(formatConstraint({ kind: "x", comparator: "approx", value: 2, unit: "furlongs" })).toBe("approx ٢ furlongs");
  });

  it("labels known categories and falls back to the raw id", () => {
    expect(categoryLabel("setback")).toBe("الارتدادات");
    expect(categoryLabel("new_category")).toBe("new_category");
  });
});
