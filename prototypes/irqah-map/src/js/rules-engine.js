// محرك الاشتراطات: يجمع الاشتراطات الأساسية مع المضافة، ويحسبها للقطعة، ويفحص المقترح.
// كل الحسابات حتمية — لا يوجد أي تخمين أو ذكاء اصطناعي هنا.
window.UCRules = (() => {
  const KEY = "uc_custom_rules_v1", FKEY = "uc_custom_fields_v1";
  const store = {
    get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
  };

  let custom = store.get(KEY, []);
  let customFields = store.get(FKEY, []);

  const allRules = () => UC_RULES.concat(custom);
  const fields = () => UC_PROPOSAL_FIELDS.concat(customFields);

  function zoneOf(p) { return UC_ZONES[p.ZONE] || { label: p.ZONE_LABEL || p.ZONE || "غير محدد", color: "#999", guides: [] }; }

  function coverageMax(area) { return area <= 2500 ? 0.60 : 0.40; }

  function resolveValue(v, parcel) {
    if (v === "coverage") return Math.round(parcel.AREA * coverageMax(parcel.AREA));
    return Number(v);
  }

  function requirementsFor(parcel) {
    const rules = allRules().filter(r => r.zone === parcel.ZONE && !r.hidden_in_panel);
    return rules.map(r => {
      const out = { rule: r, calc: null, warn: false };
      if (r.compute === "coverage") {
        const cm = coverageMax(parcel.AREA);
        out.calc = `\u0644\u0647\u0630\u0647 \u0627\u0644\u0642\u0637\u0639\u0629: ${cm * 100}% \u00d7 ${UCGeo.fmt(parcel.AREA)} \u0645\u00b2 = ${UCGeo.fmt(Math.round(parcel.AREA * cm))} \u0645\u00b2 \u0643\u062d\u062f \u0623\u0642\u0635\u0649 \u0644\u0644\u062f\u0648\u0631 \u0627\u0644\u0623\u0631\u0636\u064a`;
      } else if (r.compute === "annex") {
        const cm = coverageMax(parcel.AREA);
        out.calc = `\u0625\u0630\u0627 \u0628\u064f\u0646\u064a \u0627\u0644\u062d\u062f \u0627\u0644\u0623\u0642\u0635\u0649 \u0644\u0644\u0623\u0631\u0636\u064a: \u0645\u0644\u062d\u0642 \u062d\u062a\u0649 ${UCGeo.fmt(Math.round(parcel.AREA * cm * 0.5))} \u0645\u00b2`;
      }
      if (r.parcel_check) {
        const v = Number(parcel[r.parcel_check.attr]), lim = r.parcel_check.value;
        const ok = r.parcel_check.op === "min" ? v >= lim : v <= lim;
        out.calc = (ok ? "\u0645\u062d\u0642\u0642" : "\u063a\u064a\u0631 \u0645\u062d\u0642\u0642") + `: ${UCGeo.fmt(v)}`;
        out.warn = !ok;
      }
      return out;
    });
  }

  function check(parcel, proposal) {
    const rows = [];
    allRules().filter(r => r.zone === parcel.ZONE && r.check && r.check.field).forEach(r => {
      const f = fields().find(x => x.id === r.check.field);
      const uv = proposal[r.check.field];
      if (uv === undefined || uv === "" || Number.isNaN(uv)) {
        rows.push({ rule: r, field: f, user: "\u2014", req: reqText(r, parcel), result: "missing" });
        return;
      }
      const lim = resolveValue(r.check.value, parcel);
      let ok;
      if (r.check.op === "max") ok = uv <= lim + 1e-9;
      else if (r.check.op === "min") ok = uv >= lim - 1e-9;
      else ok = Number(uv) === Number(lim);
      rows.push({ rule: r, field: f, user: f && f.type === "bool" ? (uv ? "\u0646\u0639\u0645" : "\u0644\u0627") : UCGeo.fmt(uv), req: reqText(r, parcel), result: ok ? "pass" : "fail", limit: lim });
    });
    allRules().filter(r => r.zone === parcel.ZONE && r.flag).forEach(r => {
      rows.push({ rule: r, user: "\u2014", req: r.flag, result: "confirm" });
    });
    return rows;
  }
  function reqText(r, parcel) {
    const lim = resolveValue(r.check.value, parcel);
    const f = fields().find(x => x.id === r.check.field);
    if (f && f.type === "bool") return lim ? "\u0646\u0639\u0645" : "\u0644\u0627";
    return { max: "\u062d\u062f \u0623\u0642\u0635\u0649 ", min: "\u062d\u062f \u0623\u062f\u0646\u0649 ", eq: "\u064a\u0633\u0627\u0648\u064a " }[r.check.op] + UCGeo.fmt(lim);
  }

  function fixes(rows, proposal) {
    return rows.filter(r => r.result === "fail").map(r => {
      const label = r.field ? r.field.label : r.rule.label;
      if (r.field && r.field.type === "bool") return `${label}: \u064a\u062c\u0628 \u0623\u0646 \u062a\u0643\u0648\u0646 \u00ab\u0646\u0639\u0645\u00bb (${src(r.rule)}).`;
      const dir = r.rule.check.op === "max" ? "\u062e\u0641\u0636" : r.rule.check.op === "min" ? "\u0631\u0641\u0639" : "\u062a\u0639\u062f\u064a\u0644";
      return `${dir} \u00ab${label}\u00bb \u0645\u0646 ${UCGeo.fmt(proposal[r.rule.check.field])} \u0625\u0644\u0649 ${UCGeo.fmt(r.limit)} (${src(r.rule)}).`;
    });
  }
  function src(r) {
    const g = UC_GUIDES[r.guide];
    return (g ? g.short : (r.source || "\u0645\u0635\u062f\u0631 \u0645\u0636\u0627\u0641")) + (r.page ? ` \u00b7 \u0635 ${r.page}` : "");
  }

  function addCustom(rule) { custom.push(rule); store.set(KEY, custom); }
  function updateCustom(id, rule) { custom = custom.map(r => r.id === id ? rule : r); store.set(KEY, custom); }
  function removeCustom(id) { custom = custom.filter(r => r.id !== id); store.set(KEY, custom); }
  function addField(label) {
    const id = "c_" + Date.now().toString(36);
    customFields.push({ id, label, type: "number", def: "", step: "any", custom: true });
    store.set(FKEY, customFields); return id;
  }
  function exportAll() { return { version: 1, exported_at: new Date().toISOString(), rules: custom, fields: customFields }; }
  function importAll(obj) {
    if (!obj || !Array.isArray(obj.rules)) throw new Error("\u0627\u0644\u0645\u0644\u0641 \u0644\u0627 \u064a\u062d\u062a\u0648\u064a \u0639\u0644\u0649 \u0642\u0627\u0626\u0645\u0629 rules");
    const ids = new Set(custom.map(r => r.id));
    obj.rules.forEach(r => { if (!ids.has(r.id)) custom.push({ ...r, review_status: "custom" }); });
    const fids = new Set(customFields.map(f => f.id));
    (obj.fields || []).forEach(f => { if (!fids.has(f.id)) customFields.push(f); });
    store.set(KEY, custom); store.set(FKEY, customFields);
    return obj.rules.length;
  }

  return { requirementsFor, check, fixes, src, zoneOf, coverageMax, fields, allRules,
           get custom() { return custom; }, addCustom, updateCustom, removeCustom, addField, exportAll, importAll };
})();
