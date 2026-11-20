import { describe, expect, it } from "vitest";
import {
  FLOOR_HEIGHT_METERS,
  MAX_FLOORS,
  MIN_FLOORS,
  getFloorConfiguration,
} from "./asset-01-runtime";

describe("Asset 01 runtime floor configuration", () => {
  it.each([
    [2, [3.2], 6.4, 6.54],
    [3, [3.2, 6.4], 9.6, 9.74],
    [4, [3.2, 6.4, 9.6], 12.8, 12.94],
  ])("stacks %i floors without moving the roof into a floor slab", (floorCount, levels, roofBottom, roofCenter) => {
    const configuration = getFloorConfiguration(floorCount);

    expect(FLOOR_HEIGHT_METERS).toBe(3.2);
    expect(configuration.upperFloorElevations).toEqual(levels);
    expect(configuration.roofBottom).toBeCloseTo(roofBottom);
    expect(configuration.roofCenter).toBeCloseTo(roofCenter);
    expect(configuration.roofBottom).toBeGreaterThan(configuration.upperFloorElevations.at(-1)!);
  });

  it("rejects a non-demo floor count", () => {
    expect(() => getFloorConfiguration(MIN_FLOORS - 1)).toThrow(RangeError);
    expect(() => getFloorConfiguration(MAX_FLOORS + 1)).toThrow(RangeError);
  });
});
