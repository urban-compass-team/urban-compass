/**
 * Coordinate helpers for map selections.
 *
 * A map click yields a geographic coordinate only. It is NOT an identified
 * cadastral parcel, and it carries no zoning or regulatory information.
 */

export const COORDINATE_DECIMALS = 6;

/** Verification status of a selected location. Map clicks are always unverified. */
export type LocationVerification = "unverified";

export type SelectedLocation = {
  latitude: number;
  longitude: number;
  verification: LocationVerification;
};

/** MapLibre reports positions as `{ lng, lat }`. */
export type LngLatInput = { lng: number; lat: number };

export function isValidLatitude(value: number): boolean {
  return Number.isFinite(value) && value >= -90 && value <= 90;
}

export function isValidLongitude(value: number): boolean {
  return Number.isFinite(value) && value >= -180 && value <= 180;
}

/** Wraps longitudes from repeated world copies (e.g. 406.7) back into [-180, 180]. */
function wrapLongitude(value: number): number {
  if (isValidLongitude(value)) return value;
  return ((((value + 180) % 360) + 360) % 360) - 180;
}

/** Formats a coordinate with exactly 6 decimal places, never showing "-0.000000". */
export function formatCoordinate(value: number): string {
  if (!Number.isFinite(value)) {
    throw new RangeError(`Cannot format a non-finite coordinate: ${value}`);
  }
  const formatted = value.toFixed(COORDINATE_DECIMALS);
  return Number(formatted) === 0 ? (0).toFixed(COORDINATE_DECIMALS) : formatted;
}

/**
 * Converts a MapLibre `{ lng, lat }` position into an explicitly named,
 * unverified selected location. Throws `RangeError` for invalid input.
 */
export function toSelectedLocation({ lng, lat }: LngLatInput): SelectedLocation {
  if (!Number.isFinite(lng) || !isValidLatitude(lat)) {
    throw new RangeError(`Invalid coordinate: lat=${lat}, lng=${lng}`);
  }
  return {
    latitude: lat,
    longitude: wrapLongitude(lng),
    verification: "unverified",
  };
}
