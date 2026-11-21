// دوال هندسية بسيطة (بدون مكتبات خارجية)
window.UCGeo = (() => {
  const R = 6371008.8, rad = d => d * Math.PI / 180;

  function distance(a, b) {
    const dLat = rad(b[1] - a[1]), dLng = rad(b[0] - a[0]);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function lineLength(pts) { let s = 0; for (let i = 1; i < pts.length; i++) s += distance(pts[i - 1], pts[i]); return s; }

  // مساحة حلقة بالمتر المربع (مساحة كروية)
  function ringArea(ring) {
    let s = 0; const n = ring.length;
    if (n < 3) return 0;
    for (let i = 0; i < n; i++) {
      const p1 = ring[i], p2 = ring[(i + 1) % n], p3 = ring[(i + 2) % n];
      s += (rad(p3[0]) - rad(p1[0])) * Math.sin(rad(p2[1]));
    }
    return Math.abs(s * R * R / 2);
  }
  function openRing(ring) {
    const r = ring.slice();
    if (r.length > 1 && r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1]) r.pop();
    return r;
  }
  function centroid(ring) {
    const r = openRing(ring); let x = 0, y = 0;
    r.forEach(p => { x += p[0]; y += p[1]; });
    return [x / r.length, y / r.length];
  }
  // تصغير مضلع حول مركزه بمعامل k (لتمثيل كتلة بمساحة نسبية k²)
  function scaleRing(ring, k) {
    const c = centroid(ring), r = openRing(ring).map(p => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]);
    r.push(r[0]); return r;
  }
  function outerRing(feature) {
    const g = feature.geometry;
    return g.type === "Polygon" ? g.coordinates[0] : g.coordinates[0][0];
  }
  function bbox(feature) {
    const r = outerRing(feature); let a = [Infinity, Infinity, -Infinity, -Infinity];
    r.forEach(p => { a = [Math.min(a[0], p[0]), Math.min(a[1], p[1]), Math.max(a[2], p[0]), Math.max(a[3], p[1])]; });
    return a;
  }
  function sideLengths(feature) {
    const r = openRing(outerRing(feature));
    return r.map((p, i) => distance(p, r[(i + 1) % r.length]));
  }
  const fmt = (n, d = 2) => Number(n).toLocaleString("en-US", { maximumFractionDigits: d });
  return { distance, lineLength, ringArea, centroid, scaleRing, outerRing, bbox, sideLengths, fmt };
})();
