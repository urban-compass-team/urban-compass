/*
 * بوصلة العمران — محرك فحص حتمي للديمو
 *
 * evaluate(data, state) returns the scopes linked to a parcel and one finding per
 * clause, with the status vocabulary of D1 §7:
 *   applicability: "applies" (منطبق) | "not" (غير منطبق مع السبب) | "open" (لم يُحسم)
 *   outcome:       "ok" (مستوفى في التصور) | "fix" (يحتاج تعديلاً) | "info" (ينقصه بيان)
 *                  | "review" (يحتاج مراجعة مختص) | null
 * No language model is involved. Numbers come only from data.js and from values the
 * visitor types into the scenario form (labelled as such in the UI).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.UC_ENGINE = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var APPLICABILITY = { applies: "منطبق", not: "غير منطبق", open: "لم يُحسم" };
  var OUTCOME = { ok: "مستوفى في التصور", fix: "يحتاج تعديلاً", info: "ينقصه بيان", review: "يحتاج مراجعة مختص" };

  /* ---------- geometry (local metres) ---------- */
  function area(poly) {
    var a = 0;
    for (var i = 0; i < poly.length; i++) {
      var p = poly[i], q = poly[(i + 1) % poly.length];
      a += p[0] * q[1] - q[0] * p[1];
    }
    return Math.abs(a) / 2;
  }
  // Sutherland–Hodgman: clip subject by a convex clip polygon (both counter-clockwise).
  function clip(subject, clipPoly) {
    var out = subject.slice();
    for (var i = 0; i < clipPoly.length && out.length; i++) {
      var a = clipPoly[i], b = clipPoly[(i + 1) % clipPoly.length];
      var input = out; out = [];
      var inside = function (p) { return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) >= 0; };
      var cross = function (p, q) {
        var x1 = p[0], y1 = p[1], x2 = q[0], y2 = q[1], x3 = a[0], y3 = a[1], x4 = b[0], y4 = b[1];
        var d = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
        var t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / d;
        return [x1 + t * (x2 - x1), y1 + t * (y2 - y1)];
      };
      for (var j = 0; j < input.length; j++) {
        var cur = input[j], prev = input[(j + input.length - 1) % input.length];
        if (inside(cur)) { if (!inside(prev)) out.push(cross(prev, cur)); out.push(cur); }
        else if (inside(prev)) out.push(cross(prev, cur));
      }
    }
    return out;
  }
  function overlapShare(parcelPoly, scopePoly) {
    var inter = clip(parcelPoly, scopePoly);
    if (inter.length < 3) return 0;
    return area(inter) / area(parcelPoly);
  }

  /* ---------- helpers ---------- */
  function fmt(n, d) {
    if (n === null || n === undefined || isNaN(n)) return "—";
    return Number(n).toLocaleString("en-US", { maximumFractionDigits: d === undefined ? 2 : d });
  }
  function finding(o) {
    return {
      key: o.key, clauseKeys: o.clauseKeys || (o.key ? [o.key] : []),
      titleAr: o.titleAr, elementAr: o.elementAr,
      applicability: o.applicability, outcome: o.outcome || null,
      meaningAr: o.meaningAr, whyAr: o.whyAr, missingAr: o.missingAr || [],
      measure: o.measure || null, openConditionAr: o.openConditionAr || null,
      relation: o.relation || null, change: o.change || null, inputsUsed: o.inputsUsed || []
    };
  }
  function num(x) { var v = parseFloat(x); return isNaN(v) ? null : v; }

  /* ---------- scopes for a parcel ---------- */
  function parcelScopes(data, parcel) {
    if (parcel.kind === "verified-identity") {
      return parcel.scopeLinks.map(function (l) {
        var s = data.scopes[l.scopeId];
        return { scopeId: l.scopeId, nameAr: s.nameAr, color: s.color, method: l.method, evidence: l.evidence, share: null, noteAr: l.noteAr };
      });
    }
    var res = [];
    Object.keys(data.scopes).forEach(function (id) {
      var s = data.scopes[id], share = overlapShare(parcel.geometry, s.geometry);
      if (share > 0.0005) res.push({ scopeId: id, nameAr: s.nameAr, color: s.color, method: "تقاطع هندسي على حدود توضيحية", evidence: "demo", share: share, noteAr: s.noteAr });
    });
    return res;
  }

  /* ---------- main evaluation ---------- */
  function evaluate(data, state) {
    var parcel = null;
    for (var i = 0; i < data.parcels.length; i++) if (data.parcels[i].id === state.parcelId) parcel = data.parcels[i];
    if (!parcel) return { kind: "none" };
    var scopes = parcelScopes(data, parcel);

    if (parcel.kind !== "verified-identity") {
      var partial = scopes.filter(function (s) { return s.share !== null && s.share < 0.999; });
      var findings = partial.map(function (s) {
        return finding({
          key: null, titleAr: "تداخل جزئي مع «" + s.nameAr + "»", elementAr: "النطاق",
          applicability: "open", outcome: "review",
          meaningAr: "حد النطاق يمر داخل القطعة، فلا يغطيها كلها.",
          whyAr: "التقاطع المحسوب على الحدود التوضيحية يغطي " + fmt(s.share * 100, 0) + "% من القطعة. وثيقة النظام (D1 §7، تعيين الجزء المشمول) تحفظ الجزء المتقاطع، ولا تطبق حكماً على كامل القطعة دون ما يسنده.",
          missingAr: ["حدود معتمدة للقطعة وللنطاق", "سند يحدد هل يطبق حكم النطاق على كامل القطعة أو على الجزء المتقاطع"]
        });
      });
      return { kind: "no-data", parcel: parcel, scopes: scopes, findings: findings, partialOverlap: partial.length > 0 };
    }

    var res = { kind: "parcel", parcel: parcel, scopes: scopes, findings: [], blockedAr: null, coverageAr: null };
    if (!state.main) { res.needs = "main"; return res; }
    var subs = data.classification.sub[state.main];
    if (subs && !state.sub) { res.needs = "sub"; return res; }
    if (!state.status) { res.needs = "status"; return res; }
    if (state.status !== "unknown" && !state.action) { res.needs = "action"; return res; }

    var F = res.findings;
    var inp = state.inputs || {};
    var isVilla = state.main === "سكني" && state.sub === "فيلا";
    var proposalAr = state.main + (state.sub ? " ← " + state.sub : "");

    // 1) Use first (D1 §4.3): the land must allow the proposed use before details are checked.
    if (!isVilla) {
      F.push(finding({
        key: "villa-use", titleAr: "هل المشروع مسموح في المقطع؟", elementAr: "الاستخدام",
        applicability: "applies", outcome: "review",
        meaningAr: "دليل المقطع T3.1 يسمح بنمط واحد فقط: فلة سكنية من وحدة واحدة.",
        whyAr: "اخترت «" + proposalAr + "». بطاقة القطعة تربطها بالمقطع T3.1، وهذا المقطع يقصر النمط على الفلل. لذلك لا نعرض مشروعك كاستخدام مسموح.",
        missingAr: ["تحقق مستقل من السماح بالاستخدام المقترح لدى الجهة المختصة", "تأكيد الإصدار الحاكم للمقطع"]
      }));
      res.blockedAr = "توقف الفحص عند الاستخدام: لا نفحص تفاصيل البناء لمشروع لا يثبت السماح به على هذه القطعة.";
      return finish(res);
    }
    F.push(finding({
      key: "villa-use", titleAr: "هل المشروع مسموح في المقطع؟", elementAr: "الاستخدام",
      applicability: "applies", outcome: "ok",
      meaningAr: "دليل المقطع T3.1 يسمح بالفلل السكنية فقط، والفلة وحدة سكنية واحدة لا تُفرز.",
      whyAr: "اخترت «سكني ← فيلا»، والاستخدام المسجّل في بطاقة القطعة سكني وفئتها T3.1. المشروع يطابق النمط المسموح.",
      openConditionAr: "الإصدار الحاكم للمقطع غير مؤكد."
    }));

    if (state.status === "unknown") {
      F.push(finding({
        key: null, titleAr: "حالة البناء على القطعة", elementAr: "المبنى",
        applicability: "open", outcome: "info",
        meaningAr: "اشتراطات المبنى القائم تختلف عن اشتراطات البناء الجديد، فنحتاج نعرف الحالة أولاً.",
        whyAr: "لا يوجد في المصادر المتاحة سجل يثبت هل القطعة فضاء أو عليها مبنى.",
        missingAr: ["تأكيد حالة البناء أو مستند مؤرخ يخص القطعة (شهادة أو مخطط أو رخصة)"]
      }));
      return finish(res);
    }

    var areaM2 = parcel.areaM2;
    var lotOk = areaM2 >= 1000;
    var lotFinding = finding({
      key: "lot-area", titleAr: "الحد الأدنى لمساحة الأرض", elementAr: "الأرض",
      applicability: "applies", outcome: lotOk ? "ok" : "fix",
      meaningAr: "أرض الفلة في هذا المقطع لا تقل عن 1,000 م².",
      whyAr: "مساحة القطعة في بطاقة الأمانة " + fmt(areaM2) + " م².",
      measure: { labelAr: "مساحة القطعة", value: areaM2, limitAr: "≥ 1,000", unit: "م²", resultAr: lotOk ? "أعلى من الحد بـ " + fmt(areaM2 - 1000) + " م²" : "أقل من الحد" }
    });

    var coverageFinding = function (applicability, why) {
      return finding({
        key: "coverage-small", titleAr: "نسبة التغطية", elementAr: "مسقط الدور الأرضي",
        applicability: applicability, outcome: "info",
        meaningAr: "المساحة المبنية في الدور الأرضي، مع الملاحق الأرضية، لا تتجاوز 60% من مساحة الأرض.",
        whyAr: "اختير بند «أرض حتى 2,500 م²» لأن مساحة القطعة " + fmt(areaM2) + " م². " + why,
        missingAr: ["مساحة مسقط الدور الأرضي والملاحق الأرضية"]
      });
    };

    var floorsFinding = function (why, missing) {
      return finding({
        key: "floors", titleAr: "عدد الأدوار", elementAr: "عدد الأدوار",
        applicability: "applies", outcome: "info",
        meaningAr: "الفلة دوران فقط، ويضاف لها ملحق علوي بنسبة 50%.",
        whyAr: why, missingAr: missing
      });
    };

    var leftFinding = function () {
      var n = inp.leftNeighbour || "unknown";
      var relation = data.relations[0];
      if (n === "old") {
        return finding({
          key: "left-existing-neighbour", clauseKeys: ["setback-side1", "left-existing-neighbour"],
          titleAr: "ارتداد الجهة اليسرى — جار قائم", elementAr: "الأدوار العلوية · الواجهة اليسرى",
          applicability: "applies", outcome: "info",
          meaningAr: "الأصل أن الجهة اليسرى بلا ارتداد، لكن إذا كان جارك الأيسر مبنياً بالضوابط القديمة، فالأدوار العلوية تبعد عنه 2 م على الأقل.",
          whyAr: "ذكرت أن الجار الأيسر قائم ومبني بالضوابط السابقة، فينطبق الاستثناء في ص 33 بدلاً من الحكم العام في ص 9.",
          missingAr: ["مستند يثبت أن المبنى المجاور أكمل البناء بالضوابط السابقة", "تحديد الواجهة اليسرى النظامية", "المسافة المقترحة للدور المضاف من الحد الأيسر"],
          relation: relation, inputsUsed: ["leftNeighbour"]
        });
      }
      if (n === "no") {
        return finding({
          key: "setback-side1", clauseKeys: ["setback-side1", "left-existing-neighbour"],
          titleAr: "ارتداد الجهة اليسرى — الحكم العام", elementAr: "الأدوار العلوية · الواجهة اليسرى",
          applicability: "applies", outcome: "ok",
          meaningAr: "الجهة اليسرى في هذا المقطع بلا شرط ارتداد، والبناء فيها على الصامت.",
          whyAr: "ذكرت أن الجار الأيسر ليس مبنى قائماً بالضوابط السابقة، فيبقى الحكم العام في ص 9.",
          openConditionAr: "هذه إفادتك. يبقى الحكم معلقاً إلى أن يتوفر ما يثبت وضع الجار.",
          relation: relation, inputsUsed: ["leftNeighbour"]
        });
      }
      return finding({
        key: "setback-side1", clauseKeys: ["setback-side1", "left-existing-neighbour"],
        titleAr: "ارتداد الجهة اليسرى", elementAr: "الأدوار العلوية · الواجهة اليسرى",
        applicability: "open", outcome: "info",
        meaningAr: "الحكم يتغير حسب جارك الأيسر: بلا ارتداد عادةً، أو 2 م إذا كان الجار مبنياً بالضوابط القديمة.",
        whyAr: "بندان مترابطان يحكمان الجهة نفسها، والفرق بينهما واقعة تخص الجار. ما نقدر نختار بينهما قبل ما نعرفها.",
        missingAr: ["هل الجار الأيسر مبنى قائم أكمل البناء بالضوابط السابقة؟"],
        relation: relation, inputsUsed: ["leftNeighbour"]
      });
    };

    var side2Finding = function () {
      return finding({
        key: "setback-side2-up", titleAr: "ارتداد الجهة اليمنى للأدوار العلوية", elementAr: "الأدوار العلوية · الواجهة اليمنى",
        applicability: "applies", outcome: "info",
        meaningAr: "الأدوار العلوية تبعد 2 م على الأقل عن الحد الأيمن.",
        whyAr: "البند يخص الأدوار العلوية، ومشروعك يتضمن دوراً علوياً.",
        missingAr: ["تحديد الواجهة اليمنى النظامية", "المسافة المقترحة من الحد الأيمن"]
      });
    };

    var rearFinding = function () {
      var d = num(inp.rearSetback);
      var f = {
        key: "setback-rear-up", titleAr: "ارتداد الواجهة الخلفية للأدوار العلوية", elementAr: "الأدوار العلوية · الواجهة الخلفية",
        applicability: "applies",
        meaningAr: "الدور العلوي يبعد مترين على الأقل عن الحد الخلفي للأرض.",
        whyAr: "البند يخص الأدوار العلوية على الواجهة الخلفية، ومشروعك يضيف دوراً علوياً.",
        openConditionAr: "الواجهة الخلفية النظامية لم تُحدد بعد، لأن الواجهة الرئيسية وحدود القطعة غير موثقة.",
        inputsUsed: ["rearSetback"]
      };
      if (d === null) { f.outcome = "info"; f.missingAr = ["المسافة المقترحة للدور المضاف من الحد الخلفي"]; }
      else {
        var diff = d - 2;
        f.outcome = diff >= 0 ? "ok" : "fix";
        f.measure = { labelAr: "المسافة في تصورك", value: d, limitAr: "≥ 2", unit: "م", resultAr: diff >= 0 ? "مستوفى بهامش " + fmt(diff) + " م" : "يحتاج تعديلاً بمقدار " + fmt(-diff) + " م", userInput: true };
      }
      return finding(f);
    };

    var heightFinding = function (annex) {
      var h = num(inp.height);
      var f = {
        key: annex ? "height-annex" : "height-first",
        titleAr: annex ? "ارتفاع الملحق العلوي" : "ارتفاع الدور الأول", elementAr: annex ? "الملحق العلوي" : "الدور الأول",
        applicability: "applies",
        meaningAr: (annex ? "ارتفاع الملحق العلوي" : "ارتفاع الدور الأول") + " لا يزيد عن 4 م.",
        whyAr: "اخترت إضافة " + (annex ? "ملحق علوي" : "دور أول") + "، والبند يحدد ارتفاعه.",
        inputsUsed: ["height"]
      };
      if (h === null) { f.outcome = "info"; f.missingAr = ["ارتفاع الدور المضاف في التصور"]; }
      else {
        var diff = 4 - h;
        f.outcome = diff >= 0 ? "ok" : "fix";
        f.measure = { labelAr: "الارتفاع في تصورك", value: h, limitAr: "≤ 4", unit: "م", resultAr: diff >= 0 ? "مستوفى بهامش " + fmt(diff) + " م" : "يحتاج تعديلاً بمقدار " + fmt(-diff) + " م", userInput: true };
      }
      return finding(f);
    };

    var annexFinding = function (applies) {
      if (!applies) {
        return finding({
          key: "upper-annex", titleAr: "مساحة الملحق العلوي", elementAr: "الملحق العلوي",
          applicability: "not",
          meaningAr: "الملحق العلوي لا يتجاوز نصف مساحة مرجعية يحددها الإصدار.",
          whyAr: "اخترت إضافة دور أول كامل، والبند يخص الملحق العلوي فقط."
        });
      }
      var a = num(inp.annexArea), g = num(inp.groundArea);
      var change = data.changes[0];
      var f = {
        key: "upper-annex", titleAr: "مساحة الملحق العلوي", elementAr: "الملحق العلوي",
        applicability: "applies", outcome: "review",
        meaningAr: "الملحق العلوي لا يتجاوز 50% من مساحة مرجعية، لكن الإصدارات تختلف في هذه المساحة: السطح أو الدور الأرضي.",
        whyAr: "اخترت إضافة ملحق علوي. وكيل الحوكمة رصد تعديلاً في أساس الحساب بين إصداري 2021 و2024، والإصدار الحاكم للقطعة غير مؤكد. لهذا يُرفع البند للمختص بدل الحسم.",
        missingAr: ["تأكيد الإصدار الحاكم للطلب", "مساحة السطح (للحساب وفق إصدار 2021)"],
        change: change, inputsUsed: ["annexArea", "groundArea"]
      };
      if (a !== null && g !== null && g > 0) {
        var share = a / g * 100;
        f.measure = { labelAr: "الملحق ÷ الدور الأرضي (إصداري 2024 و2025)", value: share, limitAr: "≤ 50", unit: "%", resultAr: share <= 50 ? "ضمن الحد وفق هذا الأساس" : "يتجاوز الحد وفق هذا الأساس", userInput: true };
      } else {
        f.missingAr = ["مساحة الملحق المقترح ومساحة الدور الأرضي"].concat(f.missingAr);
      }
      return finding(f);
    };

    var parapetFinding = function (withRelation) {
      return finding({
        key: "roof-parapet", clauseKeys: withRelation ? ["roof-parapet", "eb-parapet"] : ["roof-parapet"],
        titleAr: "ارتفاع دروة السطح", elementAr: "السطح",
        applicability: "applies", outcome: "info",
        meaningAr: "السور الذي يحيط بالسطح (الدروة) ارتفاعه 1.8 م.",
        whyAr: withRelation ? "الترميم يشمل السطح، ودليل المقطع ودليل المباني القائمة يحددان القيمة نفسها." : "إضافة دور تعني سطحاً جديداً تُطبق عليه الدروة.",
        missingAr: ["ارتفاع الدروة في التصور"],
        relation: withRelation ? data.relations[1] : null
      });
    };

    var mainGfNot = function (whyAr) {
      return finding({
        key: "setback-main-gf", titleAr: "الواجهة الرئيسية في الدور الأرضي", elementAr: "الدور الأرضي · الواجهة الرئيسية",
        applicability: "not",
        meaningAr: "30% على الأقل من الواجهة الرئيسية في الدور الأرضي تكون قريبة من حد الأرض (بين صفر و2 م).",
        whyAr: whyAr
      });
    };

    var ebNot = function (whyAr) {
      return finding({
        key: "eb-scope", titleAr: "دليل مواءمة المباني القائمة", elementAr: "نطاق الدليل",
        applicability: "not",
        meaningAr: "دليل يحدد معالجات لواجهات وأسطح المباني القائمة داخل كود وادي حنيفة.",
        whyAr: whyAr
      });
    };

    if (state.status === "existing") {
      res.assumptionAr = "السيناريو يفترض فيلا قائمة على القطعة. حالة المبنى الفعلية وتاريخ رخصته غير موثقين في المصادر.";
      if (state.action === "add-floor") {
        var annex = inp.addType === "annex";
        F.push(lotFinding);
        F.push(floorsFinding("اخترت «إضافة دور». البند يحدد كم دوراً يُسمح به، وعدد أدوار المبنى القائم يحدد هل الإضافة ممكنة.", ["عدد أدوار المبنى القائم", "هل الإضافة دور أول أم ملحق علوي؟"]));
        F.push(heightFinding(annex));
        F.push(annexFinding(annex));
        F.push(rearFinding());
        F.push(side2Finding());
        F.push(leftFinding());
        F.push(finding({
          key: "setback-main-up", titleAr: "الواجهة الرئيسية للأدوار العلوية", elementAr: "الأدوار العلوية · الواجهة الرئيسية",
          applicability: "applies", outcome: "ok",
          meaningAr: "لا يوجد شرط ارتداد للأدوار العلوية على الواجهة الرئيسية.",
          whyAr: "البند يخص الأدوار العلوية، ولا يضع حداً يمكن مخالفته.",
          openConditionAr: "الواجهة الرئيسية النظامية لم تُحدد."
        }));
        F.push(parapetFinding(false));
        F.push(coverageFinding("open", "يُفحص إذا غيّرت الإضافة مسقط الدور الأرضي أو أضافت ملاحق أرضية."));
        F.push(mainGfNot("البند يخص الدور الأرضي، وإجراؤك إضافة دور علوي."));
        F.push(ebNot("يُطبق عند إصدار رخصة ترميم لمبنى قائم، وإجراؤك إضافة دور."));
      } else if (state.action === "renovation") {
        F.push(finding({
          key: "eb-scope", titleAr: "دليل مواءمة المباني القائمة", elementAr: "نطاق الدليل",
          applicability: "applies", outcome: null,
          meaningAr: "عند ترميم مبنى قائم داخل كود وادي حنيفة تُطبق معالجات على الواجهات والأسطح.",
          whyAr: "اخترت «مبنى قائم ← ترميم»، والقطعة في المقطع T3.1 التابع لكود وادي حنيفة حسب بطاقتها.",
          openConditionAr: "الحد الرسمي لكود وادي حنيفة غير مدمج؛ الارتباط مستنتج من فئة المقطع."
        }));
        F.push(finding({ key: "eb-projections", titleAr: "إزالة البروزات خارج حد الملكية", elementAr: "الواجهة", applicability: "applies", outcome: "info", meaningAr: "أي بروز يتعدى حد الأرض، مثل المشربيات، يُزال عند الترميم. الدرج ومنحدر السيارات مستثنيان.", whyAr: "البند من معالجات الفلل القائمة عند رخصة الترميم.", missingAr: ["هل توجد بروزات خارج حد الملكية؟"] }));
        F.push(finding({ key: "eb-facade-services", titleAr: "عناصر الخدمات على الواجهات", elementAr: "الواجهة", applicability: "applies", outcome: "info", meaningAr: "المكيفات واللواقط والأسلاك الظاهرة على الواجهات المطلة على الشارع تُزال أو تُخفى.", whyAr: "البند من معالجات الفلل القائمة عند رخصة الترميم.", missingAr: ["عناصر الخدمات الظاهرة على الواجهات المطلة على الشارع"] }));
        F.push(finding({ key: "eb-roof-services", titleAr: "ارتداد خدمات السطح", elementAr: "السطح", applicability: "applies", outcome: "info", meaningAr: "خزانات ومكيفات السطح تبعد 4 م على الأقل عن الدروة المطلة على الشارع.", whyAr: "البند من معالجات الفلل القائمة عند رخصة الترميم.", missingAr: ["مواقع عناصر الخدمات على السطح", "تحديد الدروة المطلة على الشارع"] }));
        F.push(parapetFinding(true));
        F.push(finding({ key: "floors", titleAr: "عدد الأدوار", elementAr: "عدد الأدوار", applicability: "not", meaningAr: "الفلة دوران فقط، ويضاف لها ملحق علوي بنسبة 50%.", whyAr: "الترميم لا يضيف أدواراً. إذا شمل العمل إضافة دور، اختر «إضافة دور»." }));
        res.coverageAr = "معالجات الترميم في الدليل أكثر من البنود المعروضة هنا؛ تعرض النسخة التجريبية أربعة منها.";
      } else {
        F.push(lotFinding);
        if (state.action === "extension") F.push(coverageFinding("applies", "التوسعة تغيّر مسقط المبنى، فتُفحص التغطية."));
        res.coverageAr = "قواعد «" + data.actions[state.action] + "» غير مجهزة كاملة في هذه النسخة. عدم ظهور ملاحظات لا يعني أن المشروع اجتاز الفحص.";
      }
    } else if (state.status === "vacant") {
      F.push(lotFinding);
      F.push(coverageFinding("applies", "البناء الجديد يحدد مسقط الدور الأرضي."));
      F.push(floorsFinding("اخترت بناء فيلا جديدة، والبند يحدد الحد الأقصى للأدوار.", ["عدد الأدوار في التصور"]));
      F.push(finding({
        key: "setback-main-gf", titleAr: "الواجهة الرئيسية في الدور الأرضي", elementAr: "الدور الأرضي · الواجهة الرئيسية",
        applicability: "applies", outcome: "info",
        meaningAr: "30% على الأقل من الواجهة الرئيسية في الدور الأرضي تكون قريبة من حد الأرض (بين صفر و2 م).",
        whyAr: "البناء الجديد يتضمن دوراً أرضياً على الواجهة الرئيسية.",
        missingAr: ["تحديد الواجهة الرئيسية وعرض الشارع", "طول الجزء من الواجهة الذي ارتداده بين صفر و2 م"]
      }));
      F.push(rearFinding());
      F.push(side2Finding());
      F.push(leftFinding());
      F.push(heightFinding(false));
      F.push(parapetFinding(false));
      F.push(ebNot("يُطبق على المباني القائمة فقط، وحالتك أرض فضاء."));
      res.assumptionAr = "السيناريو يفترض أرضاً فضاء. حالة القطعة الفعلية غير موثقة في المصادر.";
    }
    return finish(res);
  }

  function finish(res) {
    var order = { fix: 0, review: 1, info: 2, ok: 3 };
    res.findings.sort(function (a, b) {
      var A = a.applicability === "not" ? 9 : (a.outcome === null ? -1 : order[a.outcome]);
      var B = b.applicability === "not" ? 9 : (b.outcome === null ? -1 : order[b.outcome]);
      return A - B;
    });
    var checked = res.findings.filter(function (f) { return f.applicability === "applies"; });
    res.summary = {
      checked: checked.length,
      ok: checked.filter(function (f) { return f.outcome === "ok"; }).length,
      fix: checked.filter(function (f) { return f.outcome === "fix"; }).length,
      info: res.findings.filter(function (f) { return f.outcome === "info"; }).length,
      review: res.findings.filter(function (f) { return f.outcome === "review"; }).length,
      notApplicable: res.findings.filter(function (f) { return f.applicability === "not"; }).length,
      unresolvedConflicts: 0
    };
    return res;
  }

  return { evaluate: evaluate, overlapShare: overlapShare, area: area, APPLICABILITY: APPLICABILITY, OUTCOME: OUTCOME, fmt: fmt };
});
