import { describe, expect, it } from "vitest";
import {
  formatCoordinate,
  isValidLatitude,
  isValidLongitude,
  toSelectedLocation,
} from "./coordinates";

describe("formatCoordinate", () => {
  it("formats to exactly 6 decimal places", () => {
    expect(formatCoordinate(24.7136)).toBe("24.713600");
    expect(formatCoordinate(46)).toBe("46.000000");
  });

  it("rounds beyond the 6th decimal place", () => {
    expect(formatCoordinate(46.6753129)).toBe("46.675313");
    expect(formatCoordinate(24.7136004)).toBe("24.713600");
  });

  it("keeps the sign of negative coordinates", () => {
    expect(formatCoordinate(-33.8688)).toBe("-33.868800");
  });

  it("never shows a negative zero", () => {
    expect(formatCoordinate(-0)).toBe("0.000000");
    expect(formatCoordinate(-0.0000001)).toBe("0.000000");
  });

  it("rejects non-finite values", () => {
    expect(() => formatCoordinate(Number.NaN)).toThrow(RangeError);
    expect(() => formatCoordinate(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });
});

describe("isValidLatitude", () => {
  it("accepts values within [-90, 90]", () => {
    expect(isValidLatitude(24.7136)).toBe(true);
    expect(isValidLatitude(90)).toBe(true);
    expect(isValidLatitude(-90)).toBe(true);
  });

  it("rejects out-of-range and non-finite values", () => {
    expect(isValidLatitude(90.000001)).toBe(false);
    expect(isValidLatitude(-91)).toBe(false);
    expect(isValidLatitude(Number.NaN)).toBe(false);
    expect(isValidLatitude(Number.NEGATIVE_INFINITY)).toBe(false);
  });
});

describe("isValidLongitude", () => {
  it("accepts values within [-180, 180]", () => {
    expect(isValidLongitude(46.6753)).toBe(true);
    expect(isValidLongitude(180)).toBe(true);
    expect(isValidLongitude(-180)).toBe(true);
  });

  it("rejects out-of-range and non-finite values", () => {
    expect(isValidLongitude(180.5)).toBe(false);
    expect(isValidLongitude(-200)).toBe(false);
    expect(isValidLongitude(Number.NaN)).toBe(false);
  });
});

describe("toSelectedLocation", () => {
  it("maps MapLibre's {lng, lat} to explicitly named latitude/longitude", () => {
    const location = toSelectedLocation({ lng: 46.6753, lat: 24.7136 });
    expect(location.latitude).toBe(24.7136);
    expect(location.longitude).toBe(46.6753);
  });

  it("always marks a map click as unverified", () => {
    expect(toSelectedLocation({ lng: 46.6753, lat: 24.7136 }).verification).toBe(
      "unverified",
    );
  });

  it("does not attach any parcel or zoning attributes", () => {
    const location = toSelectedLocation({ lng: 46.6753, lat: 24.7136 });
    expect(Object.keys(location).sort()).toEqual([
      "latitude",
      "longitude",
      "verification",
    ]);
  });

  it("wraps longitudes from repeated world copies into [-180, 180]", () => {
    expect(toSelectedLocation({ lng: 406.6753, lat: 24.7136 }).longitude).toBeCloseTo(
      46.6753,
      9,
    );
    expect(toSelectedLocation({ lng: -313.3247, lat: 24.7136 }).longitude).toBeCloseTo(
      46.6753,
      9,
    );
    expect(toSelectedLocation({ lng: 180, lat: 0 }).longitude).toBe(180);
    expect(toSelectedLocation({ lng: -180, lat: 0 }).longitude).toBe(-180);
  });

  it("rejects an invalid latitude", () => {
    expect(() => toSelectedLocation({ lng: 46.6753, lat: 91 })).toThrow(RangeError);
  });

  it("rejects non-finite input", () => {
    expect(() => toSelectedLocation({ lng: Number.NaN, lat: 24.7 })).toThrow(RangeError);
    expect(() => toSelectedLocation({ lng: 46.6, lat: Number.NaN })).toThrow(RangeError);
  });
});
