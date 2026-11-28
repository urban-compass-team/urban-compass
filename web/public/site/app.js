/* بوصلة العمران — واجهة الموقع والديمو (بدون مكتبات خارجية) */
(function () {
  "use strict";
  var D = window.UC_DATA, E = window.UC_ENGINE;
  var SVGNS = "http://www.w3.org/2000/svg";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var fmt = E.fmt;

  var EV_LABEL = { verified: "موثّق", partial: "ينتظر مراجعة", demo: "توضيحي", unknown: "غير متوفر", illustrative: "توضيحي" };
  var ev = function (k, label) { return '<span class="ev ev--' + (k === "illustrative" ? "demo" : k) + '">' + esc(label || EV_LABEL[k] || k) + "</span>"; };
  var chip = function (cls, t) { return '<span class="chip chip--' + cls + '">' + esc(t) + "</span>"; };

  var state = freshState(null);
  function freshState(parcelId) {
    return { parcelId: parcelId, main: null, sub: null, status: null, action: null, open: {},
      inputs: { addType: "first", height: "", rearSetback: "", leftNeighbour: "unknown", annexArea: "", groundArea: "" } };
  }

  /* ======================= map ======================= */
  var svg = $("#mapSvg");
  var view = { cx: 0, cy: 10, w: 430 };
  var EXT = { minX: -330, maxX: 320, minY: -175, maxY: 160 };
  var parcelEls = {};

  function poly(points) { return points.map(function (p) { return p[0] + "," + (-p[1]); }).join(" "); }
  function el(name, attrs, parent) {
    var n = document.createElementNS(SVGNS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function centroid(g) { var x = 0, y = 0; g.forEach(function (p) { x += p[0]; y += p[1]; }); return [x / g.length, y / g.length]; }

  function drawMap(root, opts) {
    opts = opts || {};
    root.innerHTML = "";
    var defs = el("defs", {}, root);
    var pat = el("pattern", { id: (opts.idPrefix || "") + "hatch", width: 6, height: 6, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, defs);
    el("rect", { width: 6, height: 6, fill: "rgba(214,154,45,.10)" }, pat);
    el("line", { x1: 0, y1: 0, x2: 0, y2: 6, stroke: "rgba(214,154,45,.55)", "stroke-width": 2 }, pat);
    el("rect", { x: EXT.minX - 400, y: -EXT.maxY - 400, width: EXT.maxX - EXT.minX + 800, height: EXT.maxY - EXT.minY + 800, fill: "#e8e3d8" }, root);

    var gStreets = el("g", {}, root);
    D.streets.forEach(function (s) { el("polygon", { points: poly(s.geometry), class: "m-street" }, gStreets); });

    var gParcels = el("g", {}, root);
    var gLabels = el("g", {}, root);
    D.parcels.forEach(function (p) {
      var real = p.kind === "verified-identity";
      var node = el("polygon", { points: poly(p.geometry), class: "m-parcel" + (real ? " m-parcel--real" : "") }, gParcels);
      if (!opts.static) node.setAttribute("data-id", p.id);
      if (!opts.static) {
        node.setAttribute("tabindex", "-1");
        var t = el("title", {}, node); t.textContent = real ? "القطعة 193 — عرقة" : "قطعة توضيحية " + p.labelAr;
        parcelEls[p.id] = node;
      }
      var c = centroid(p.geometry);
      var lbl = el("text", { x: c[0], y: -c[1], class: "m-label" + (real ? " m-label--real" : "") }, gLabels);
      lbl.textContent = real ? "193" : p.labelAr;
    });

    var gScopes = el("g", {}, root);
    var labelPos = { "wh-code": [EXT.minX + 8, 150], t31: [-92, 130], extra: [-300, 140] };
    Object.keys(D.scopes).forEach(function (id) {
      var s = D.scopes[id];
      var g = el("g", { class: "scope-layer", "data-layer": s.color }, gScopes);
      var fill = id === "extra" ? "url(#" + (opts.idPrefix || "") + "hatch)" : null;
      var pg = el("polygon", { points: poly(s.geometry), class: "m-scope m-scope--" + s.color }, g);
      if (fill) pg.setAttribute("fill", fill);
      if (!opts.static) {
        var lp = labelPos[id];
        var tx = el("text", { x: lp[0], y: -lp[1], "text-anchor": "end", class: "m-scope-label m-scope-label--" + s.color }, g);
        tx.textContent = s.shortAr + (id === "extra" ? "" : " (حد توضيحي)");
      }
    });
    var gSel = el("g", { id: (opts.idPrefix || "") + "sel" }, root);
    if (!opts.static) {
      var wm = el("text", { x: 300, y: 168, class: "m-watermark", "text-anchor": "start" }, root);
      wm.textContent = "مخطط توضيحي · ليس حدوداً مساحية · نقطة القطعة 193: 24.6899، 46.5741";
    }
    return gSel;
  }

  function drawSelection(gSel, id) {
    gSel.innerHTML = "";
    if (!id) return;
    var p = D.parcels.filter(function (x) { return x.id === id; })[0];
    if (!p) return;
    el("polygon", { points: poly(p.geometry), class: "m-sel" }, gSel);
    el("polygon", { points: poly(p.geometry), class: "m-sel-ring" }, gSel);
  }

  var gSel = drawMap(svg, {});
  function applyView() {
    var r = svg.getBoundingClientRect();
    var ratio = r.height / Math.max(r.width, 1) || 0.7;
    var h = view.w * ratio;
    svg.setAttribute("viewBox", (view.cx - view.w / 2) + " " + (-view.cy - h / 2) + " " + view.w + " " + h);
    // scale bar
    var mPerPx = view.w / Math.max(r.width, 1);
    var nice = [10, 20, 25, 50, 100, 200, 250, 500];
    var target = 90 * mPerPx, pick = nice[0];
    nice.forEach(function (n) { if (n <= target) pick = n; });
    $("#scaleBar").style.width = (pick / mPerPx) + "px";
    $("#scaleLabel").textContent = pick + " m";
    svg.style.setProperty("--u", mPerPx.toFixed(4));
    svg.classList.toggle("far", view.w > 560);
  }
  function clampView() {
    view.w = Math.max(70, Math.min(900, view.w));
    view.cx = Math.max(EXT.minX, Math.min(EXT.maxX, view.cx));
    view.cy = Math.max(EXT.minY, Math.min(EXT.maxY, view.cy));
  }
  function zoomAt(f, px, py) {
    var r = svg.getBoundingClientRect();
    var ratio = r.height / r.width;
    var wx = view.cx + (px / r.width - 0.5) * view.w;
    var wy = view.cy - (py / r.height - 0.5) * view.w * ratio;
    var nw = view.w * f;
    view.cx = wx - (px / r.width - 0.5) * nw;
    view.cy = wy + (py / r.height - 0.5) * nw * ratio;
    view.w = nw; clampView(); applyView();
  }
  var animId = null;
  function flyTo(cx, cy, w) {
    if (animId) cancelAnimationFrame(animId);
    var s = { cx: view.cx, cy: view.cy, w: view.w }, t0 = performance.now(), dur = 650;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) dur = 1;
    (function step(t) {
      var k = Math.min(1, (t - t0) / dur), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      view.cx = s.cx + (cx - s.cx) * e; view.cy = s.cy + (cy - s.cy) * e; view.w = s.w + (w - s.w) * e;
      applyView();
      if (k < 1) animId = requestAnimationFrame(step);
    })(t0);
  }

  // pointer: drag to pan, click to select, wheel / pinch to zoom
  var pointers = {}, drag = null, moved = false, pinch = null;
  svg.addEventListener("pointerdown", function (e) {
    pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    svg.setPointerCapture(e.pointerId);
    var ids = Object.keys(pointers);
    if (ids.length === 1) { drag = { x: e.clientX, y: e.clientY, cx: view.cx, cy: view.cy, target: e.target }; moved = false; }
    else if (ids.length === 2) {
      var a = pointers[ids[0]], b = pointers[ids[1]];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), w: view.w }; drag = null; moved = true;
    }
  });
  svg.addEventListener("pointermove", function (e) {
    if (!pointers[e.pointerId]) return;
    pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
    var ids = Object.keys(pointers);
    if (pinch && ids.length === 2) {
      var a = pointers[ids[0]], b = pointers[ids[1]];
      var d = Math.hypot(a.x - b.x, a.y - b.y);
      view.w = pinch.w * pinch.d / Math.max(d, 1); clampView(); applyView(); return;
    }
    if (!drag) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 5) { moved = true; svg.classList.add("dragging"); hideHint(); }
    if (moved) {
      var r = svg.getBoundingClientRect(), mpp = view.w / r.width;
      view.cx = drag.cx - dx * mpp; view.cy = drag.cy + dy * mpp; clampView(); applyView();
    }
  });
  function endPointer(e) {
    var wasDrag = drag, wasMoved = moved;
    delete pointers[e.pointerId];
    if (Object.keys(pointers).length < 2) pinch = null;
    svg.classList.remove("dragging");
    if (wasDrag && !wasMoved && e.type === "pointerup") {
      var t = document.elementFromPoint(e.clientX, e.clientY);
      var id = t && t.getAttribute && t.getAttribute("data-id");
      if (id) selectParcel(id, { fromMap: true });
    }
    drag = null;
  }
  svg.addEventListener("pointerup", endPointer);
  svg.addEventListener("pointercancel", endPointer);
  svg.addEventListener("wheel", function (e) {
    e.preventDefault(); hideHint();
    var r = svg.getBoundingClientRect();
    zoomAt(e.deltaY > 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });
  document.querySelectorAll("[data-zoom]").forEach(function (b) {
    b.addEventListener("click", function () {
      var r = svg.getBoundingClientRect(), z = b.getAttribute("data-zoom");
      if (z === "reset") flyTo(0, 10, 430);
      else zoomAt(z === "in" ? 1 / 1.35 : 1.35, r.width / 2, r.height / 2);
    });
  });
  function hideHint() { var h = $("#mapHint"); if (h) h.style.opacity = "0"; }
  window.addEventListener("resize", applyView);
  if ("ResizeObserver" in window) new ResizeObserver(applyView).observe(svg);
  applyView();

  // legend toggles
  document.querySelectorAll("[data-layer]").forEach(function (cb) {
    if (cb.tagName !== "INPUT") return;
    cb.addEventListener("change", function () {
      document.querySelectorAll('#mapSvg .scope-layer[data-layer="' + cb.getAttribute("data-layer") + '"]').forEach(function (g) {
        g.classList.toggle("layer-off", !cb.checked);
      });
    });
  });
  var legend = $("#legend");
  $(".map__legendtoggle").addEventListener("click", function () {
    var c = legend.getAttribute("data-collapsed") === "true";
    legend.setAttribute("data-collapsed", c ? "false" : "true");
    this.setAttribute("aria-expanded", c ? "true" : "false");
  });
  if (window.matchMedia("(max-width: 640px)").matches) legend.setAttribute("data-collapsed", "true");

  // hero preview map (static)
  var hero = $("#heroMap");
  var heroSel = drawMap(hero, { static: true, idPrefix: "h-" });
  drawSelection(heroSel, "318872");
  hero.setAttribute("viewBox", "-118 -62 236 190");
  hero.style.setProperty("--u", "0.42");

  /* ======================= panel ======================= */
  var panel = $("#panel");
  var isMobile = function () { return window.matchMedia("(max-width: 1020px)").matches; };

  function selectParcel(id, opts) {
    opts = opts || {};
    if (state.parcelId !== id) state = freshState(id);
    drawSelection(gSel, id);
    var p = D.parcels.filter(function (x) { return x.id === id; })[0];
    if (opts.fly) { var c = centroid(p.geometry); flyTo(c[0], c[1] + (isMobile() ? 0 : 0), opts.w || 260); }
    render();
    if (isMobile() && opts.fromMap) setTimeout(function () { panel.scrollIntoView({ behavior: "smooth", block: "start" }); }, 60);
    else panel.scrollTop = 0;
  }

  function sourceLink(clauseKey) {
    return '<button type="button" class="linkbtn" data-src="' + esc(clauseKey) + '">اعرض المصدر</button>';
  }
  function primaryEdition(key) {
    var c = D.clauses[key]; if (!c) return null;
    var verified = c.editions.filter(function (e) { return e.evidence === "verified" && e.documentVersionId !== "t31-v2.0"; });
    return verified.length ? verified[verified.length - 1] : c.editions[c.editions.length - 1];
  }
  function pageUrl(ed) {
    var dv = D.documentVersions[ed.documentVersionId];
    if (dv.url && ed.documentVersionId === "t31-v3.0") return dv.url + "#page=" + ed.page;
    return dv.url;
  }

  function renderEmpty() {
    return '<div class="p-empty">' +
      '<div class="p-empty__ic"><svg viewBox="0 0 24 24"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"/></svg></div>' +
      "<h3>اختر قطعة من الخريطة</h3>" +
      "<p>اضغط على أي قطعة لتشوف بياناتها والنطاقات المرتبطة بها. القطعة <b>193</b> في الوسط هي الحالة الموثقة في المشروع.</p>" +
      '<button class="btn btn--teal" type="button" data-ready>جرّب قطعة جاهزة</button>' +
      '<p class="note">الديمو يعمل في متصفحك بالكامل. النتائج فحص استرشادي، والقرار لدى الجهة المختصة.</p></div>';
  }

  function renderParcelBlock(p, res) {
    var h = '<div class="p-block">';
    if (p.kind === "verified-identity") {
      h += '<div class="parcelhead"><div class="parcelhead__num"><small>القطعة</small><b>' + esc(p.parcelNumber) + "</b></div>" +
        '<div class="parcelhead__meta"><b>حي ' + esc(p.districtAr) + "</b><span>مخطط " + esc(p.planNumber) + " · بلوك " + esc(p.blockNumber) + " · معرّف " + esc(p.id) + "</span></div></div>";
      h += '<dl class="facts">' +
        fact("الاستخدام المسجّل", esc(p.landUse.valueAr) + " " + ev(p.landUse.evidence)) +
        fact("فئة البناء", '<span class="num">' + esc(p.classification.value) + "</span> " + ev(p.classification.evidence)) +
        fact("المساحة", '<span class="num">' + fmt(p.areaM2) + "</span> م² " + ev("verified")) +
        fact("حالة البناء", esc(p.building.statusAr) + " " + ev("unknown", "غير محسومة")) +
        fact("الحدود على الخريطة", "مستطيل بأبعاد البطاقة (35 × 30 م) " + ev("demo", "توضيحي"), true) +
        "</dl>";
      h += '<p class="note">المصدر: <button type="button" class="linkbtn" data-parcel-src="1">بطاقة القطعة في بوابة الأمانة</button> · ' + esc(p.edgesAr) + "</p>";
    } else {
      h += '<div class="parcelhead"><div class="parcelhead__num" style="background:#8b8474"><small>قطعة</small><b>' + esc(p.labelAr) + "</b></div>" +
        '<div class="parcelhead__meta"><b>قطعة توضيحية</b><span>جزء من المخطط التوضيحي حول القطعة 193</span></div></div>';
      h += '<p class="note note--demo"><b>بيانات هذه القطعة غير متوفرة في النسخة التجريبية.</b> لا نعرض لها رقماً أو استخداماً أو تصنيفاً، لأن الضغط على الخريطة يعطي موقعاً فقط، ولا يثبت هوية القطعة.</p>';
    }
    return h + "</div>";
    function fact(dt, dd, wide) { return '<div class="fact' + (wide ? " fact--wide" : "") + '"><dt>' + dt + "</dt><dd>" + dd + "</dd></div>"; }
  }

  function renderScopes(p, res) {
    var h = '<div class="p-block"><div class="p-title"><h3>النطاقات المرتبطة</h3><span class="chip chip--applies">' + res.scopes.length + "</span></div>";
    if (!res.scopes.length) h += '<p class="note">لا تقع القطعة في أي نطاق توضيحي على الخريطة.</p>';
    h += '<ul class="scopes">';
    res.scopes.forEach(function (s) {
      var share = s.share === null ? "" : '<span class="scope__share' + (s.share < 0.999 ? " scope__share--partial" : "") + '">' + (s.share < 0.999 ? "جزئي · " : "") + '<span class="num">' + fmt(s.share * 100, 0) + "%</span></span>";
      h += '<li class="scope"><i class="sw sw--' + esc(s.color) + '"></i><b>' + esc(s.nameAr) + "</b>" + (share || ev(s.evidence)) +
        "<small>طريقة الإسناد: " + esc(s.method) + ". " + esc(s.noteAr) + "</small></li>";
    });
    h += "</ul>";
    if (p.candidateDocuments) {
      p.candidateDocuments.forEach(function (c) {
        var dv = D.documentVersions[c.documentVersionId];
        h += '<p class="note"><b>دليل مرشح دون نطاق مكاني:</b> ' + esc(dv.titleAr) + " (" + esc(dv.issuerAr) + "، " + esc(dv.editionAr) + "). " + esc(c.noteAr) + "</p>";
      });
    }
    var multi = res.scopes.length > 1;
    if (multi && p.kind === "verified-identity") h += '<p class="note note--warn">القطعة مرتبطة بأكثر من نطاق. المقطع T3.1 جزء من كود وادي حنيفة، فالنطاقان متداخلان لا متعارضان: الأول يحدد اشتراطات البناء، والثاني يضيف دليل المباني القائمة عند الترميم.</p>';
    return h + "</div>";
  }

  function chipsQ(label, opts, current, key, disabledFn) {
    var h = '<div class="q"><span class="q__label">' + label + '</span><div class="chips" role="group" aria-label="' + esc(label) + '">';
    opts.forEach(function (o) {
      var val = typeof o === "string" ? o : o.id, txt = typeof o === "string" ? o : o.labelAr;
      var dis = disabledFn && disabledFn(val);
      h += '<button type="button" class="chipbtn" data-set="' + key + '" data-val="' + esc(val) + '" aria-pressed="' + (current === val) + '"' + (dis ? " disabled" : "") + ">" + esc(txt) + "</button>";
    });
    return h + "</div></div>";
  }

  function renderProject() {
    var h = '<div class="p-block" id="projectBlock"><div class="p-title"><h3><span class="p-step">٢</span>وش مشروعك؟</h3></div>';
    h += chipsQ("وش تبي تبني؟", D.classification.main, state.main, "main");
    var subs = state.main && D.classification.sub[state.main];
    if (state.main && subs) h += chipsQ("وش نوعه بالضبط؟", subs, state.sub, "sub");
    if (state.main && !subs) h += '<p class="note">التصنيفات الفرعية لـ«' + esc(state.main) + '» غير مدرجة في هذه النسخة.</p>';
    if (state.main && (state.sub || !subs)) h += chipsQ("وش وضع الأرض الحين؟", D.buildingStatuses, state.status, "status");
    if (state.status && state.status !== "unknown") {
      var st = D.buildingStatuses.filter(function (b) { return b.id === state.status; })[0];
      h += chipsQ("وش تبي تسوي؟", st.actions.map(function (a) { return { id: a, labelAr: D.actions[a] }; }), state.action, "action");
    }
    var isVilla = state.main === "سكني" && state.sub === "فيلا";
    if (isVilla && (state.action === "add-floor" || state.action === "new-build")) {
      var i = state.inputs, add = state.action === "add-floor";
      h += '<div class="inputs"><div class="inputs__head"><span>قيم تصورك (تجريبية، تدخلها أنت)</span>' + ev("demo", "تصور توضيحي") + "</div>";
      if (add) {
        h += '<label class="field"><span>نوع الإضافة</span><select data-input="addType"><option value="first"' + (i.addType === "first" ? " selected" : "") + '>دور أول كامل</option><option value="annex"' + (i.addType === "annex" ? " selected" : "") + ">ملحق علوي</option></select></label>";
      }
      h += field("height", add ? "ارتفاع الدور المضاف (م)" : "ارتفاع الدور الأول (م)", i.height, "مثال: 3.6");
      h += field("rearSetback", "بُعد الدور العلوي عن الحد الخلفي (م)", i.rearSetback, "مثال: 1.5");
      h += '<label class="field"><span>جارك الأيسر</span><select data-input="leftNeighbour">' +
        opt("unknown", "ما أدري") + opt("old", "مبنى قائم بالضوابط السابقة") + opt("no", "لا، ليس كذلك") + "</select></label>";
      if (add && i.addType === "annex") {
        h += field("annexArea", "مساحة الملحق المقترح (م²)", i.annexArea, "مثال: 200");
        h += field("groundArea", "مساحة الدور الأرضي (م²)", i.groundArea, "مثال: 450");
      }
      h += "</div>";
    }
    return h + "</div>";
    function field(k, label, val, ph) { return '<label class="field"><span>' + label + '</span><input type="number" inputmode="decimal" step="0.1" min="0" data-input="' + k + '" value="' + esc(val) + '" placeholder="' + ph + '"></label>'; }
    function opt(v, t) { return '<option value="' + v + '"' + (state.inputs.leftNeighbour === v ? " selected" : "") + ">" + t + "</option>"; }
  }

  function renderFinding(f, idx) {
    var cls = f.applicability === "not" ? "not" : (f.outcome || "scope");
    if (f.key === "eb-scope" && f.applicability === "applies") cls = "scope";
    var chips = chip(f.applicability === "applies" ? "applies" : f.applicability, E.APPLICABILITY[f.applicability]);
    if (f.outcome) chips += chip(f.outcome, E.OUTCOME[f.outcome]);
    if (f.change) chips += chip("gov", "اختلاف إصدارات");
    var id = (f.key || "x") + "-" + idx;
    var open = state.open[id] ? " open" : "";
    var h = '<details class="card card--' + cls + '" data-card="' + esc(id) + '"' + open + "><summary>" +
      '<div><div class="card__title">' + esc(f.titleAr) + '</div><div class="card__el">' + esc(f.elementAr) + "</div></div>" +
      '<div class="card__chips">' + chips + "</div>";
    if (f.measure) h += '<div class="card__measure">' + esc(f.measure.labelAr) + ': <b><span class="num">' + fmt(f.measure.value) + "</span> " + esc(f.measure.unit) + '</b> · الحد <b><span class="num">' + esc(f.measure.limitAr) + "</span> " + esc(f.measure.unit) + "</b> · " + esc(f.measure.resultAr) + "</div>";
    h += '</summary><div class="card__body">';
    h += '<div class="qa"><h4>وش يعني؟</h4><p>' + esc(f.meaningAr) + "</p></div>";
    h += '<div class="qa"><h4>' + (f.applicability === "not" ? "ليش ما ينطبق على مشروعك؟" : "ليش ينطبق على هالقطعة؟") + "</h4><p>" + esc(f.whyAr) + "</p></div>";
    if (f.openConditionAr) h += '<div class="callout callout--open"><b>شرط لم يُحسم بعد</b>' + esc(f.openConditionAr) + "</div>";
    if (f.measure && f.measure.userInput) h += '<div class="callout callout--user"><b>القياس من تصورك</b>القيمة أدخلتها أنت في السيناريو التوضيحي؛ الحد من البند. غيّرها وشوف النتيجة تتحدث.</div>';
    if (f.relation) h += '<div class="callout callout--rel"><b>علاقة بين بندين: ' + esc(f.relation.kind) + "</b>" + esc(f.relation.explanationAr) + "</div>";
    if (f.change) h += '<div class="callout callout--gov"><b>وكيل الحوكمة: ' + esc(f.change.kind) + " بين الإصدارين</b>" + esc(f.change.summaryAr) + " " + esc(f.change.impactAr) + '<br><small>' + esc(f.change.runAr) + "</small></div>";
    if (f.missingAr && f.missingAr.length) h += '<div class="qa qa--missing"><h4>وش ينقص عشان نحسم؟</h4><ul>' + f.missingAr.map(function (m) { return "<li>" + esc(m) + "</li>"; }).join("") + "</ul></div>";
    h += '<div class="qa qa--src"><h4>وش المصدر؟</h4>' + renderSourceLine(f) + "</div>";
    return h + "</div></details>";
  }

  function renderSourceLine(f) {
    if (!f.key) {
      var sec = f.elementAr === "النطاق" ? "§7، الخطوة 2: تعيين الجزء المشمول" : "§6: فرعا حالة البناء";
      return '<div class="src-line">وثيقة النظام المعتمدة D1 · ' + esc(sec) + " " + ev("verified", "قاعدة إجرائية") + '</div><p class="note">قاعدة من وثيقة النظام تحدد تصرف بوصلة العمران، وليست بنداً من دليل عمراني.</p>';
    }
    var h = "";
    f.clauseKeys.forEach(function (k, i) {
      var ed = primaryEdition(k); if (!ed) return;
      var dv = D.documentVersions[ed.documentVersionId], c = D.clauses[k];
      var others = c.editions.filter(function (e) { return e !== ed; });
      h += '<div class="src-line"' + (i ? ' style="margin-top:8px"' : "") + "><b>" + esc(dv.titleAr) + "</b> · " + esc(dv.editionAr) + " · ص <span class=\"num\">" + ed.page + "</span> " + ev(ed.evidence) + "</div>";
      h += '<p class="note" style="margin-top:2px">' + esc(c.titleAr) + " — " + esc(ed.summaryAr) + "</p>";
      if (others.length) h += '<p class="note" style="margin-top:2px">إصدارات أخرى قرأناها: ' + others.map(function (o) { var d = D.documentVersions[o.documentVersionId]; return esc(d.editionAr) + " ص " + o.page; }).join("، ") + ".</p>";
      h += '<div class="src-actions">' + sourceLink(k);
      var u = pageUrl(ed);
      if (u) h += '<a class="linkbtn" href="' + esc(u) + '" target="_blank" rel="noopener">افتح صفحة الدليل ↗</a>';
      h += "</div>";
    });
    return h;
  }

  function renderResults(res) {
    var h = '<div class="p-block" id="resultsBlock"><div class="p-title"><h3><span class="p-step">٣</span>الاشتراطات اللي ظهرت</h3></div>';
    if (res.needs) {
      var ask = { main: "اختر وش تبي تبني", sub: "اختر النوع", status: "حدد وضع الأرض", action: "اختر وش تبي تسوي" }[res.needs];
      return h + '<p class="note">' + ask + " عشان نعرض الاشتراطات اللي تخص مشروعك.</p></div>";
    }
    var s = res.summary;
    h += '<div class="summary"><div class="s-ok"><b>' + s.ok + '</b><span>مستوفى</span></div><div class="s-fix"><b>' + s.fix + '</b><span>يحتاج تعديلاً</span></div><div class="s-info"><b>' + s.info + '</b><span>ينقصه بيان</span></div><div class="s-rev"><b>' + s.review + '</b><span>مراجعة مختص</span></div></div>';
    h += '<p class="conflict">بنود متأثرة بتعارض غير محسوم: <b>0 من ' + s.checked + "</b> بنداً منطبقاً. ما يحتاج بياناً أو مراجعة مذكور في بطاقته.</p>";
    if (res.assumptionAr) h += '<p class="note note--demo"><b>بيانات توضيحية:</b> ' + esc(res.assumptionAr) + "</p>";
    if (res.blockedAr) h += '<p class="note note--warn">' + esc(res.blockedAr) + "</p>";
    if (res.coverageAr) h += '<p class="note note--warn">' + esc(res.coverageAr) + "</p>";
    var groups = [
      { t: "نطاق مطبّق", f: function (x) { return x.applicability === "applies" && x.outcome === null; } },
      { t: "يحتاج انتباهك", f: function (x) { return x.applicability !== "not" && (x.outcome === "fix" || x.outcome === "review" || x.outcome === "info"); } },
      { t: "مستوفى في تصورك", f: function (x) { return x.applicability !== "not" && x.outcome === "ok"; } },
      { t: "لا ينطبق على مشروعك", f: function (x) { return x.applicability === "not"; } }
    ];
    var idx = 0;
    groups.forEach(function (g) {
      var list = res.findings.filter(g.f);
      if (!list.length) return;
      h += '<p class="group-title">' + g.t + " · " + list.length + "</p>";
      list.forEach(function (f) { h += renderFinding(f, idx++); });
    });
    return h + "</div>";
  }

  function render() {
    if (!state.parcelId) { panel.innerHTML = renderEmpty(); return; }
    var p = D.parcels.filter(function (x) { return x.id === state.parcelId; })[0];
    var res = E.evaluate(D, state);
    var h = renderParcelBlock(p, res) + renderScopes(p, res);
    if (res.kind === "no-data") {
      if (res.findings.length) {
        h += '<div class="p-block"><div class="p-title"><h3>أثر التداخل</h3></div>';
        res.findings.forEach(function (f, i) { h += renderFinding(f, i); });
        h += "</div>";
      }
      h += '<div class="p-actions"><button class="btn btn--teal" type="button" data-ready>جرّب القطعة 193</button><button class="btn btn--line backtomap" type="button" data-backtomap>اختر قطعة ثانية</button></div>';
    } else {
      h += renderProject() + renderResults(res);
      h += '<div class="p-actions"><button class="btn btn--line backtomap" type="button" data-backtomap>اختر قطعة ثانية</button>' +
        (res.needs ? "" : '<button class="btn btn--line" type="button" data-export>تجهيز حزمة المراجعة</button>') + "</div>";
    }
    panel.innerHTML = h;
    lastRes = res;
  }
  var lastRes = null;

  /* panel events (delegated) */
  panel.addEventListener("click", function (e) {
    var t = e.target.closest("button");
    if (!t) return;
    if (t.hasAttribute("data-set")) {
      var k = t.getAttribute("data-set"), v = t.getAttribute("data-val");
      state[k] = state[k] === v ? null : v;
      if (k === "main") { state.sub = null; state.status = null; state.action = null; }
      if (k === "sub") { state.status = null; state.action = null; }
      if (k === "status") state.action = null;
      render();
      if (k === "action" && state.action) { var rb = $("#resultsBlock"); if (rb) rb.scrollIntoView({ behavior: "smooth", block: "nearest" }); }
      var again = panel.querySelector('[data-set="' + k + '"][data-val="' + CSS.escape(v) + '"]');
      if (again) again.focus();
    } else if (t.hasAttribute("data-src")) openClauseSource(t.getAttribute("data-src"));
    else if (t.hasAttribute("data-parcel-src")) openParcelSource();
    else if (t.hasAttribute("data-ready")) runReady();
    else if (t.hasAttribute("data-backtomap")) {
      if (isMobile()) $("#map").scrollIntoView({ behavior: "smooth", block: "start" });
      else { state = freshState(null); drawSelection(gSel, null); render(); }
    } else if (t.hasAttribute("data-export")) exportPackage();
  });
  panel.addEventListener("toggle", function (e) {
    var d = e.target; if (d.matches && d.matches("details[data-card]")) state.open[d.getAttribute("data-card")] = d.open;
  }, true);
  panel.addEventListener("input", function (e) {
    var k = e.target.getAttribute("data-input"); if (!k) return;
    state.inputs[k] = e.target.value;
    if (e.target.tagName === "SELECT") { render(); return; }
    // keep focus while typing: re-render results only
    var res = E.evaluate(D, state);
    var rb = $("#resultsBlock");
    if (rb) { var tmp = document.createElement("div"); tmp.innerHTML = renderResults(res); rb.replaceWith(tmp.firstChild); }
    lastRes = res;
  });

  /* ready-made parcel */
  function runReady() {
    state = freshState("318872");
    state.main = "سكني"; state.sub = "فيلا"; state.status = "existing"; state.action = "add-floor";
    state.inputs.height = "3.6"; state.inputs.rearSetback = "1.5";
    selectParcel("318872", { fly: true, w: 300 });
    var first = panel.querySelector("details.card"); if (first) { first.open = true; state.open[first.getAttribute("data-card")] = true; }
    (isMobile() ? $("#map") : $(".demo__stage")).scrollIntoView({ behavior: "smooth", block: "start" });
    if (isMobile()) setTimeout(function () { var rb = $("#resultsBlock"); if (rb) rb.scrollIntoView({ behavior: "smooth", block: "start" }); }, 700);
  }
  $("#readyBtn").addEventListener("click", runReady);

  /* source modal */
  var modal = $("#sourceModal"), mbody = $("#sourceBody");
  function openModal(html) { mbody.innerHTML = html; if (modal.showModal) modal.showModal(); else modal.setAttribute("open", ""); }
  function openClauseSource(key) {
    var c = D.clauses[key];
    var h = '<h3 id="sourceTitle">' + esc(c.titleAr) + '</h3><p class="note" style="margin:0">' + esc(c.sectionAr) + "</p>";
    h += '<table class="srctable"><thead><tr><th>الإصدار</th><th>الصفحة</th><th>ملخص البند (إعادة صياغة)</th><th>الحالة</th></tr></thead><tbody>';
    c.editions.forEach(function (ed) {
      var dv = D.documentVersions[ed.documentVersionId], src = D.sources[ed.sourceId], u = pageUrl(ed);
      h += "<tr><td><b>" + esc(dv.editionAr) + "</b><br><small>" + esc(dv.issuerAr) + "</small></td><td class=\"num\">" + ed.page + "</td><td>" + esc(ed.summaryAr) +
        '<br><small>السجل: <a href="' + esc(src.url) + '" target="_blank" rel="noopener"><span class="num">' + esc(ed.record) + "</span></a>" + (u ? ' · <a href="' + esc(u) + '" target="_blank" rel="noopener">صفحة الدليل ↗</a>' : "") + "</small></td><td>" + ev(ed.evidence) + "</td></tr>";
    });
    h += "</tbody></table>";
    var dvs = {}; c.editions.forEach(function (e) { dvs[e.documentVersionId] = 1; });
    h += '<dl class="srcmeta">';
    Object.keys(dvs).forEach(function (id) { var d = D.documentVersions[id]; h += "<dt>" + esc(d.editionAr) + "</dt><dd>" + esc(d.statusAr) + "</dd>"; });
    h += "</dl>";
    D.relations.forEach(function (r) { if (r.clauseKeys.indexOf(key) > -1) h += '<div class="callout callout--rel"><b>علاقة: ' + esc(r.kind) + "</b>" + esc(r.explanationAr) + "</div>"; });
    D.changes.forEach(function (ch) { if (ch.key === key) h += '<div class="callout callout--gov" style="margin-top:8px"><b>وكيل الحوكمة: ' + esc(ch.kind) + "</b>" + esc(ch.summaryAr) + ' <a href="' + esc(D.sources[ch.sourceId].url) + '" target="_blank" rel="noopener">سجل المقارنة ↗</a></div>'; });
    h += '<p class="note">لا نعيد نشر نص الدليل؛ الملخص معاد الصياغة من الصفحة المذكورة. للتحقق افتح الصفحة الرسمية أو السجل في المستودع.</p>';
    openModal(h);
  }
  function openParcelSource() {
    var p = D.parcels[0], s = D.sources["riyadh-portal-card"];
    var h = '<h3 id="sourceTitle">مصدر بيانات القطعة 193</h3><dl class="srcmeta">' +
      "<dt>المصدر</dt><dd>" + esc(s.labelAr) + "</dd><dt>طريقة الوصول</dt><dd>" + esc(s.noteAr) + "</dd>" +
      "<dt>الحقول الموثقة</dt><dd>المعرّف 318872، المخطط 3164، القطعة 193، البلوك 47، الحي عرقة، الاستخدام سكني، الفئة T3.1، المساحة " + fmt(p.areaM2) + " م²</dd>" +
      "<dt>نقطة الملاحة</dt><dd><span class=\"num\">" + p.referencePoint.lat + ", " + p.referencePoint.lon + "</span> — " + esc(p.referencePoint.noteAr) + "</dd>" +
      "<dt>غير متوفر</dt><dd>" + p.missingEvidence.map(esc).join("، ") + "</dd></dl>" +
      '<p class="src-actions"><a class="linkbtn" href="' + esc(s.url) + '" target="_blank" rel="noopener">افتح بوابة الأمانة ↗</a><a class="linkbtn" href="' + esc(s.repoRef) + '" target="_blank" rel="noopener">سجل القطعة في المستودع ↗</a></p>' +
      '<p class="note">حدود القطعة الرسمية لا تُنشر هنا: شروط البوابة تمنع إعادة نشر محتواها دون إذن كتابي. الشكل على الخريطة توضيحي.</p>';
    openModal(h);
  }
  modal.addEventListener("click", function (e) { if (e.target === modal) modal.close(); });

  /* review package (local download) */
  function exportPackage() {
    var res = lastRes; if (!res || res.needs) return;
    var p = res.parcel;
    var pkg = {
      type: "urban-compass/review-package",
      noteAr: "فحص استرشادي على بيانات توضيحية من ديمو بوصلة العمران. ليس موافقة نظامية.",
      generatedAt: new Date().toISOString(),
      parcel: { id: p.id, planNumber: p.planNumber, parcelNumber: p.parcelNumber, district: p.districtAr, areaM2: p.areaM2, landUse: p.landUse.valueAr, classification: p.classification.value, geometryStatus: p.geometryStatus },
      project: { main: state.main, sub: state.sub, buildingStatus: state.status, action: state.action, assumptionAr: res.assumptionAr || null },
      designInputs: state.inputs,
      summary: res.summary,
      findings: res.findings.map(function (f) {
        return {
          title: f.titleAr, element: f.elementAr, applicability: E.APPLICABILITY[f.applicability], outcome: f.outcome ? E.OUTCOME[f.outcome] : null,
          why: f.whyAr, measure: f.measure, missing: f.missingAr,
          sources: f.clauseKeys.map(function (k) { var c = D.clauses[k]; return { key: k, editions: c.editions.map(function (e) { return { edition: D.documentVersions[e.documentVersionId].editionAr, page: e.page, record: e.record, evidence: e.evidence }; }) }; })
        };
      })
    };
    var json = JSON.stringify(pkg, null, 2);
    var url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    openModal('<h3 id="sourceTitle">حزمة المراجعة</h3>' +
      '<p class="note" style="margin-top:0">ملخص هذا الفحص كما يفتحه المراجع: القطعة، المشروع، قيم التصور، وكل بند بحالته ومصادره. يُحفظ محلياً فقط؛ لا يُرسل لأي جهة.</p>' +
      '<div class="src-actions"><a class="btn btn--teal btn--sm" href="' + url + '" download="urban-compass-review-318872.json" data-dl>تنزيل JSON</a><button type="button" class="btn btn--line btn--sm" data-copy>نسخ</button><span class="note" id="copyMsg" style="margin:0"></span></div>' +
      '<pre class="pkg" dir="ltr">' + esc(json) + "</pre>");
    var cp = mbody.querySelector("[data-copy]");
    cp.addEventListener("click", function () {
      var msg = $("#copyMsg");
      try { navigator.clipboard.writeText(json).then(function () { msg.textContent = "تم النسخ"; }, function () { msg.textContent = "تعذّر النسخ؛ حدّد النص وانسخه يدوياً"; }); }
      catch (err) { msg.textContent = "تعذّر النسخ؛ حدّد النص وانسخه يدوياً"; }
    });
  }

  /* misc */
  $("#team").textContent = "الفريق: " + D.meta.team.join(" · ");
  render();
})();
