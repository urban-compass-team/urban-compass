// UCZones — مناطق المشروع التنظيمية: إنشاء/تعديل/حذف، حفظ محلي، استيراد وتصدير GeoJSON.
// كل منطقة Feature بخصائص: id, name, type, color, guide_title, guide_url, notes, origin, created_at, updated_at
// origin: { kind: "drawn"|"imported"|"copy", source_layer?, source_id?, source_license?, attribution? }
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.UCZones = factory();
})(typeof self !== "undefined" ? self : this, function () {
  const KEY = "uc_project_zones_v1";
  const TYPES = [
    ["regulatory", "نطاق تنظيمي"], ["urban_code", "كود عمراني / مقطع"], ["landuse", "استخدام أراضي"],
    ["height", "ارتفاعات"], ["setback", "ارتداد / حرم"], ["protection", "حماية / قيود بيئية"], ["other", "أخرى"]
  ];
  const PALETTE = ["#2c5d8a", "#b7892f", "#8a3b8f", "#b23a32", "#2f6b4f", "#4f8fb8", "#7a5a17"];

  function memoryStorage() { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } }; }

  function create(opts) {
    const o = opts || {};
    let storage = o.storage;
    if (!storage) { try { storage = window.localStorage; storage.getItem(KEY); } catch (e) { storage = memoryStorage(); } }
    const listeners = new Set();
    let zones = [];
    let persisted = true;

    try { const raw = storage.getItem(KEY); if (raw) { const fc = JSON.parse(raw); if (fc && Array.isArray(fc.features)) zones = fc.features; } } catch (e) { zones = []; }
    let loadedFromStorage = zones.length > 0;

    const now = () => new Date().toISOString();
    const uid = () => "z_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    const clone = x => JSON.parse(JSON.stringify(x));

    function save() {
      try { storage.setItem(KEY, JSON.stringify(toGeoJSON())); persisted = true; } catch (e) { persisted = false; }
      listeners.forEach(fn => { try { fn(list()); } catch (e) {} });
    }
    function normProps(p, fallbackIdx) {
      p = p || {};
      return {
        id: p.id || uid(),
        name: String(p.name || p.NAME || p.title || "منطقة بدون اسم"),
        type: p.type || "regulatory",
        color: /^#[0-9a-f]{6}$/i.test(p.color || "") ? p.color : PALETTE[(fallbackIdx || 0) % PALETTE.length],
        guide_title: p.guide_title || "",
        guide_url: p.guide_url || "",
        notes: p.notes || "",
        demo: !!p.demo,
        origin: p.origin || { kind: "drawn" },
        created_at: p.created_at || now(),
        updated_at: now()
      };
    }
    function validGeom(g) {
      if (!g || !/^(Polygon|MultiPolygon)$/.test(g.type)) return false;
      const polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
      return polys.length && polys.every(p => Array.isArray(p) && p.length && p.every(r => Array.isArray(r) && r.length >= 4 && r.every(c => Array.isArray(c) && isFinite(c[0]) && isFinite(c[1]))));
    }
    function closeRings(g) {
      const fix = r => { const o = r.map(c => [Number(c[0]), Number(c[1])]); const a = o[0], b = o[o.length - 1]; if (a[0] !== b[0] || a[1] !== b[1]) o.push([a[0], a[1]]); return o; };
      if (g.type === "Polygon") return { type: "Polygon", coordinates: g.coordinates.map(fix) };
      return { type: "MultiPolygon", coordinates: g.coordinates.map(p => p.map(fix)) };
    }

    function list() { return zones.map(clone); }
    function get(id) { const z = zones.find(z => z.properties.id === id); return z ? clone(z) : null; }
    function add(geometry, props) {
      const g = closeRings(geometry);
      if (!validGeom(g)) throw new Error("هندسة غير صالحة: يلزم مضلع بثلاثة رؤوس على الأقل");
      const f = { type: "Feature", geometry: g, properties: normProps(props, zones.length) };
      zones.push(f); save(); return clone(f);
    }
    function update(id, patch) {
      const z = zones.find(z => z.properties.id === id); if (!z) throw new Error("المنطقة غير موجودة");
      if (patch.geometry) { const g = closeRings(patch.geometry); if (!validGeom(g)) throw new Error("هندسة غير صالحة"); z.geometry = g; }
      if (patch.properties) { const keep = { id: z.properties.id, created_at: z.properties.created_at, origin: z.properties.origin }; z.properties = Object.assign({}, z.properties, patch.properties, keep, { updated_at: now() }); }
      save(); return clone(z);
    }
    function remove(id) { const n = zones.length; zones = zones.filter(z => z.properties.id !== id); if (zones.length !== n) save(); return zones.length !== n; }
    function clear() { zones = []; save(); }

    function toGeoJSON() {
      return { type: "FeatureCollection", name: "urban_compass_project_zones", crs_note: "WGS84 (EPSG:4326) lon/lat", exported_at: now(), features: zones.map(clone) };
    }
    function importGeoJSON(obj, mode, originInfo) {
      if (typeof obj === "string") obj = JSON.parse(obj);
      let feats = [];
      if (!obj) throw new Error("ملف فارغ");
      if (obj.type === "FeatureCollection") feats = obj.features || [];
      else if (obj.type === "Feature") feats = [obj];
      else if (obj.type === "Polygon" || obj.type === "MultiPolygon") feats = [{ type: "Feature", geometry: obj, properties: {} }];
      else throw new Error("ليس GeoJSON صالحاً (FeatureCollection / Feature / Polygon)");
      if (mode === "replace") zones = [];
      let added = 0, skipped = 0; const reasons = [];
      const existing = new Set(zones.map(z => z.properties.id));
      feats.forEach((f, i) => {
        if (!f || !f.geometry || !/^(Polygon|MultiPolygon)$/.test(f.geometry.type)) { skipped++; reasons.push(`#${i + 1}: ليس مضلعاً`); return; }
        let g; try { g = closeRings(f.geometry); } catch (e) { skipped++; reasons.push(`#${i + 1}: إحداثيات غير صالحة`); return; }
        if (!validGeom(g)) { skipped++; reasons.push(`#${i + 1}: مضلع غير صالح`); return; }
        const p = Object.assign({}, f.properties || {});
        if (p.id && existing.has(p.id)) p.id = undefined;
        if (!p.origin || mode !== "restore") p.origin = Object.assign({ kind: "imported" }, originInfo || {}, p.origin && p.origin.kind ? { previous_origin: p.origin } : {});
        const nf = { type: "Feature", geometry: g, properties: normProps(p, zones.length) };
        zones.push(nf); existing.add(nf.properties.id); added++;
      });
      save();
      return { added, skipped, reasons };
    }
    function copyFromReference(feature, layerMeta, props) {
      if (!layerMeta || !layerMeta.allowCopy) throw new Error((layerMeta && layerMeta.copyBlockedReason) || "ترخيص المصدر لا يسمح بالنسخ والتعديل");
      return add(feature.geometry, Object.assign({
        name: "نسخة: " + (props && props.name || feature.properties && (feature.properties.NAME || feature.properties.PARCELNO) || "عنصر"),
        type: "regulatory",
        origin: { kind: "copy", source_layer: layerMeta.id, source_id: feature.properties && (feature.properties.PARCELID || feature.properties.ID || feature.id) || null, source_license: layerMeta.license, attribution: layerMeta.attribution || null, copied_at: now() }
      }, props || {}));
    }

    return {
      list, get, add, update, remove, clear, toGeoJSON, importGeoJSON, copyFromReference,
      onChange: fn => { listeners.add(fn); return () => listeners.delete(fn); },
      get persisted() { return persisted; }, get loadedFromStorage() { return loadedFromStorage; },
      TYPES, PALETTE, KEY
    };
  }
  return { create, TYPES, PALETTE };
});
