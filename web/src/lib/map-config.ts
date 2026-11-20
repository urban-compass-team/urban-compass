/**
 * Basemap configuration.
 *
 * The basemap is visual context only. It is not an authoritative source of
 * parcel boundaries, zoning, or building regulations.
 */

/** OpenFreeMap public instance, "liberty" style. No API key required; attribution is shown by MapLibre. */
export const BASEMAP_STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";

/**
 * Approximate centre of Riyadh, used only to position the initial viewport.
 * MapLibre order: [longitude, latitude].
 */
export const RIYADH_CENTER: [number, number] = [46.6753, 24.7136];

export const INITIAL_ZOOM = 10;
