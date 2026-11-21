// UCOverlap — تحليل تقاطع مضلعين (قطعة × منطقة) بدون مكتبات خارجية.
// المساحة: تثليث القطعة (ear clipping) ثم قصّ المنطقة بكل مثلث (Sutherland–Hodgman، والمقص محدّب دائماً).
// هذا دقيق لأي منطقة بسيطة (محدبة أو مقعرة، مع ثقوب) ولأي قطعة بسيطة.
// التماس: أقل مسافة بين الحدود ≤ tolerance مع مساحة تقاطع ≈ صفر.
// الحسابات تتم في إسقاط مستوٍ محلي بالأمتار حول مركز القطعة (دقيق لمسافات بضعة كيلومترات).
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.UCOverlap = factory();
})(typeof self !== "undefined" ? self : this, function () {
  const R = 6371008.8, D2R = Math.PI / 180;
  const DEFAULTS = { areaEps: 0.01, touchTol: 0.05 }; // م² ، م

  // نصفا قطر الانحناء على إهليلج WGS84 عند خط العرض lat0 (أدق من الكرة بنحو 0.2% في الرياض)
  function makeProj(lon0, lat0) {
    const a = 6378137, e2 = 0.00669437999014, s = Math.sin(lat0 * D2R), w = 1 - e2 * s * s;
    const N = a / Math.sqrt(w), M = a * (1 - e2) / Math.pow(w, 1.5);
    const kx = Math.cos(lat0 * D2R) * N * D2R, ky = M * D2R;
    return {
      fwd: p => [(p[0] - lon0) * kx, (p[1] - lat0) * ky],
      inv: q => [q[0] / kx + lon0, q[1] / ky + lat0]
    };
  }

  function polygonsOf(geom) {
    if (!geom) return [];
    const open = r => { const o = r.slice(); if (o.length > 1 && o[0][0] === o[o.length - 1][0] && o[0][1] === o[o.length - 1][1]) o.pop(); return o; };
    if (geom.type === "Polygon") return [geom.coordinates.map(open)];
    if (geom.type === "MultiPolygon") return geom.coordinates.map(p => p.map(open));
    return [];
  }

  function signedArea(r) { let s = 0; for (let i = 0, n = r.length; i < n; i++) { const a = r[i], b = r[(i + 1) % n]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; }
  const ccw = r => (signedArea(r) < 0 ? r.slice().reverse() : r);
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

  function pointInTri(p, a, b, c) {
    const d1 = cross(a, b, p), d2 = cross(b, c, p), d3 = cross(c, a, p);
    return d1 >= -1e-12 && d2 >= -1e-12 && d3 >= -1e-12;
  }

  function triangulate(ring) {
    let pts = ccw(ring).filter((p, i, a) => { const q = a[(i + 1) % a.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-9; });
    const tris = []; let guard = 0;
    while (pts.length > 3 && guard++ < 10000) {
      let cut = false;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[(i - 1 + pts.length) % pts.length], b = pts[i], c = pts[(i + 1) % pts.length];
        const cr = cross(a, b, c);
        if (Math.abs(cr) < 1e-12) { pts.splice(i, 1); cut = true; break; }
        if (cr < 0) continue;
        let inside = false;
        for (const p of pts) { if (p === a || p === b || p === c) continue; if (pointInTri(p, a, b, c)) { inside = true; break; } }
        if (inside) continue;
        tris.push([a, b, c]); pts.splice(i, 1); cut = true; break;
      }
      if (!cut) break;
    }
    if (pts.length === 3 && Math.abs(signedArea(pts)) > 1e-12) tris.push(pts);
    return tris;
  }

  function clipConvex(subject, clip) {
    let out = subject;
    for (let i = 0; i < clip.length && out.length; i++) {
      const A = clip[i], B = clip[(i + 1) % clip.length], inp = out; out = [];
      const side = p => cross(A, B, p);
      for (let j = 0; j < inp.length; j++) {
        const P = inp[j], Q = inp[(j + 1) % inp.length], sp = side(P), sq = side(Q);
        if (sp >= 0) out.push(P);
        if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); out.push([P[0] + t * (Q[0] - P[0]), P[1] + t * (Q[1] - P[1])]); }
      }
    }
    return out;
  }

  function segDist(p, q, a, b) {
    const inter = (() => { const d1 = cross(a, b, p), d2 = cross(a, b, q), d3 = cross(p, q, a), d4 = cross(p, q, b); return ((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0)) && d1 !== 0 && d2 !== 0; })();
    if (inter) return 0;
    const pd = (x, s, e) => { const dx = e[0] - s[0], dy = e[1] - s[1], L = dx * dx + dy * dy; let t = L ? ((x[0] - s[0]) * dx + (x[1] - s[1]) * dy) / L : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(x[0] - s[0] - t * dx, x[1] - s[1] - t * dy); };
    return Math.min(pd(p, a, b), pd(q, a, b), pd(a, p, q), pd(b, p, q));
  }

  function sharedLength(ringsA, ringsB, tol) {
    let total = 0;
    for (const ra of ringsA) for (let i = 0; i < ra.length; i++) {
      const p = ra[i], q = ra[(i + 1) % ra.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 1e-9) continue;
      const ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L;
      const spans = [];
      for (const rb of ringsB) for (let j = 0; j < rb.length; j++) {
        const a = rb[j], b = rb[(j + 1) % rb.length];
        const da = Math.abs((a[0] - p[0]) * uy - (a[1] - p[1]) * ux), db = Math.abs((b[0] - p[0]) * uy - (b[1] - p[1]) * ux);
        if (da > tol || db > tol) continue;
        let ta = (a[0] - p[0]) * ux + (a[1] - p[1]) * uy, tb = (b[0] - p[0]) * ux + (b[1] - p[1]) * uy;
        if (ta > tb) [ta, tb] = [tb, ta];
        const s = Math.max(0, ta), e = Math.min(L, tb); if (e - s > tol) spans.push([s, e]);
      }
      spans.sort((x, y) => x[0] - y[0]);
      let cs = -1, ce = -1;
      for (const [s, e] of spans) { if (s > ce) { if (ce > cs) total += ce - cs; cs = s; ce = e; } else ce = Math.max(ce, e); }
      if (ce > cs) total += ce - cs;
    }
    return total;
  }

  function ringsArea(polys) { return polys.reduce((s, p) => s + Math.abs(signedArea(p[0])) - p.slice(1).reduce((h, r) => h + Math.abs(signedArea(r)), 0), 0); }

  function analyse(parcelGeom, zoneGeom, opts) {
    const o = Object.assign({}, DEFAULTS, opts || {});
    const P0 = polygonsOf(parcelGeom), Z0 = polygonsOf(zoneGeom);
    if (!P0.length || !Z0.length) return { relation: "none", area_m2: 0, error: "invalid geometry" };
    const ref = P0[0][0][0], pr = makeProj(ref[0], ref[1]);
    const P = P0.map(p => p.map(r => r.map(pr.fwd))), Z = Z0.map(p => p.map(r => r.map(pr.fwd)));
    let area = 0; const pieces = [];
    for (const pp of P) {
      const addTris = (ring, sign) => {
        for (const t of triangulate(ring)) for (const zp of Z) {
          const outer = clipConvex(ccw(zp[0]), t);
          let a = outer.length >= 3 ? Math.abs(signedArea(outer)) : 0;
          if (a > 0 && sign > 0) pieces.push(outer);
          for (const h of zp.slice(1)) { const c = clipConvex(ccw(h), t); if (c.length >= 3) a -= Math.abs(signedArea(c)); }
          area += sign * a;
        }
      };
      addTris(pp[0], 1);
      for (const hole of pp.slice(1)) addTris(hole, -1);
    }
    area = Math.max(0, area);
    const parcelArea = ringsArea(P);
    const ringsP = P.flat(), ringsZ = Z.flat();
    let minD = Infinity;
    for (const ra of ringsP) for (let i = 0; i < ra.length; i++) for (const rb of ringsZ) for (let j = 0; j < rb.length; j++) {
      const d = segDist(ra[i], ra[(i + 1) % ra.length], rb[j], rb[(j + 1) % rb.length]); if (d < minD) minD = d;
    }
    let relation = "none", shared = 0;
    if (area > o.areaEps) relation = "overlap";
    else if (minD <= o.touchTol) { relation = "touch"; shared = sharedLength(ringsP, ringsZ, o.touchTol); }
    return {
      relation, area_m2: area, parcel_area_m2: parcelArea, pct_of_parcel: parcelArea ? (100 * area / parcelArea) : 0,
      shared_boundary_m: relation === "overlap" ? sharedLength(ringsP, ringsZ, o.touchTol) : shared,
      min_distance_m: minD === Infinity ? null : minD,
      pieces: relation === "overlap" ? pieces.map(r => { const g = r.map(pr.inv); g.push(g[0]); return g; }) : []
    };
  }

  function areaM2(geom) {
    const P0 = polygonsOf(geom); if (!P0.length) return 0;
    const ref = P0[0][0][0], pr = makeProj(ref[0], ref[1]);
    return ringsArea(P0.map(p => p.map(r => r.map(pr.fwd))));
  }

  function isValidPolygon(geom) {
    const ps = polygonsOf(geom);
    return ps.length > 0 && ps.every(p => p.length && p.every(r => r.length >= 3 && r.every(c => Array.isArray(c) && isFinite(c[0]) && isFinite(c[1]) && Math.abs(c[0]) <= 180 && Math.abs(c[1]) <= 90)));
  }

  return { analyse, areaM2, isValidPolygon, polygonsOf, triangulate, clipConvex, makeProj, DEFAULTS };
});
