/**
 * Small deterministic geometry helpers for the public demo.
 *
 * They work on a local planar frame (metres, equirectangular around the ring's
 * first vertex), which is accurate enough for parcel-scale ILLUSTRATION. They
 * must not be used for legal area, distance, or compliance measurements.
 */

export type Ring = [number, number][];

const METRES_PER_DEG_LAT = 110_574;
const METRES_PER_DEG_LON_AT_EQUATOR = 111_320;

type Projection = {
  toLocal: (position: [number, number]) => [number, number];
  toGeo: (point: [number, number]) => [number, number];
};

function projectionAround([lon0, lat0]: [number, number]): Projection {
  const metresPerDegLon = METRES_PER_DEG_LON_AT_EQUATOR * Math.cos((lat0 * Math.PI) / 180);
  return {
    toLocal: ([lon, lat]) => [(lon - lon0) * metresPerDegLon, (lat - lat0) * METRES_PER_DEG_LAT],
    toGeo: ([x, y]) => [lon0 + x / metresPerDegLon, lat0 + y / METRES_PER_DEG_LAT],
  };
}

/** Signed area of a closed ring in the local frame; positive = counter-clockwise. */
function signedArea(points: [number, number][]): number {
  let sum = 0;
  for (let i = 0; i < points.length - 1; i += 1) {
    const [x1, y1] = points[i];
    const [x2, y2] = points[i + 1];
    sum += x1 * y2 - x2 * y1;
  }
  return sum / 2;
}

/** Approximate planar area in m² of a closed lon/lat ring. Illustration only. */
export function approximateAreaM2(ring: Ring): number {
  const { toLocal } = projectionAround(ring[0]);
  return Math.abs(signedArea(ring.map(toLocal)));
}

/** Ray-casting point-in-ring test; boundary points may fall on either side. */
export function ringContains(ring: Ring, lon: number, lat: number): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 2; i < ring.length - 1; j = i, i += 1) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

export type EdgeSetback = { edge: number; metres: number };

/**
 * Inset a CONVEX closed ring by per-edge setbacks (metres). Edge `i` runs from
 * vertex `i` to vertex `i + 1`. Edges without an entry keep their position.
 * Returns the inset ring, or null when the ring is not strictly convex
 * (including collinear vertices) or the setbacks leave no interior.
 */
export function insetConvexRing(ring: Ring, setbacks: EdgeSetback[]): Ring | null {
  const projection = projectionAround(ring[0]);
  let points = ring.slice(0, -1).map(projection.toLocal);
  const clockwise = signedArea([...points, points[0]]) < 0;
  if (clockwise) points = points.reverse();
  const edgeCount = points.length;

  // Enforce the convex contract: a concave ring would make non-adjacent offset
  // edges intersect and silently produce a self-intersecting "inset".
  for (let i = 0; i < edgeCount; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % edgeCount];
    const c = points[(i + 2) % edgeCount];
    const turn = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
    if (turn <= 0) return null;
  }
  // Reversing the open vertex list maps the caller's edge `e` to edge (n-2-e) mod n.
  const metresByEdge = new Map(setbacks.map(({ edge, metres }) => {
    const index = clockwise ? (((edgeCount - 2 - edge) % edgeCount) + edgeCount) % edgeCount : edge;
    return [index, metres];
  }));

  // Offset each edge line inwards (left of travel on a counter-clockwise ring).
  const lines = points.map((start, index) => {
    const end = points[(index + 1) % edgeCount];
    const dx = end[0] - start[0];
    const dy = end[1] - start[1];
    const length = Math.hypot(dx, dy);
    const metres = metresByEdge.get(index) ?? 0;
    const shift: [number, number] = [(-dy / length) * metres, (dx / length) * metres];
    return {
      point: [start[0] + shift[0], start[1] + shift[1]] as [number, number],
      direction: [dx, dy] as [number, number],
    };
  });

  const inset: [number, number][] = [];
  for (let i = 0; i < edgeCount; i += 1) {
    const previous = lines[(i + edgeCount - 1) % edgeCount];
    const current = lines[i];
    const cross = previous.direction[0] * current.direction[1] - previous.direction[1] * current.direction[0];
    if (Math.abs(cross) < 1e-9) return null;
    const t =
      ((current.point[0] - previous.point[0]) * current.direction[1] -
        (current.point[1] - previous.point[1]) * current.direction[0]) /
      cross;
    inset.push([
      previous.point[0] + previous.direction[0] * t,
      previous.point[1] + previous.direction[1] * t,
    ]);
  }

  const closed = [...inset, inset[0]];
  const area = signedArea(closed);
  if (area <= 0) return null;
  const ordered = clockwise ? closed.slice().reverse() : closed;
  return ordered.map(projection.toGeo) as Ring;
}
