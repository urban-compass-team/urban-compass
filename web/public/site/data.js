/*
 * بوصلة العمران — بيانات الموقع والديمو
 *
 * Field names follow the records in D1 §13 (parcel, scope, parcel_scope, building,
 * classification, document_version, clause_version, clause_relation, clause_change).
 *
 * Provenance rules (CLAUDE.md §5):
 * - Parcel 318872 identity, use, class and area come from the municipal card logged
 *   in web/src/data/fixtures/parcel-001.json. Its polygon is NOT available: the shape
 *   drawn on the map is an illustrative 35 m × 30 m rectangle sized from the card's
 *   edge lengths (docs/evidence/applicability-matrix.md), placed at the navigation point.
 * - Every other parcel, every street and every scope polygon is synthetic (status "demo").
 * - Clause summaries are short paraphrases. Source PDFs are not reproduced.
 * - Clause values come from web/src/data/fixtures/irqah-clauses.json (T3.1 v3.0, audited)
 *   and Json_Wadi_Hanifa/*.json (T3.1 v4.0 and the existing-buildings guide, partial).
 */
(function () {
  "use strict";

  var REPO = "https://github.com/KhaledWaleedAlkamel/urban-compass";
  var JSON_BRANCH = REPO + "/blob/feat/json-wadi-hanifa-t21/Json_Wadi_Hanifa/";

  var sources = {
    "riyadh-portal-card": {
      labelAr: "بطاقة القطعة في بوابة أمانة منطقة الرياض",
      url: "https://mapservice.alriyadh.gov.sa/geoportal/geomap",
      noteAr: "سُجّلت في 20 نوفمبر 2026. للوصول: ابحث عن المخطط 3164، ثم تفاصيل، ثم الأراضي، ثم القطعة 193.",
      repoRef: REPO + "/blob/main/web/src/data/fixtures/parcel-001.json"
    },
    "irqah-clauses": {
      labelAr: "سجل بنود عرقة في المستودع (مطابقة بصرية للصفحات)",
      url: REPO + "/blob/main/web/src/data/fixtures/irqah-clauses.json"
    },
    "json-t31-v4": {
      labelAr: "Json_Wadi_Hanifa · T3.1_requirements.json",
      url: JSON_BRANCH + "T3.1_requirements.json"
    },
    "json-eb-v1": {
      labelAr: "Json_Wadi_Hanifa · ExistingBuildings_v1.0_requirements.json",
      url: JSON_BRANCH + "ExistingBuildings_v1.0_requirements.json"
    },
    "governance-run": {
      labelAr: "مخرجات وكيل الحوكمة — مقارنة حتمية محفوظة (طلب الدمج #37)",
      url: REPO + "/blob/docs/track4-t31-edition-comparison/docs/evidence/track4-t31-edition-comparison/README.md"
    },
    "applicability-matrix": {
      labelAr: "مصفوفة الانطباق لقطعة عرقة",
      url: REPO + "/blob/main/docs/evidence/applicability-matrix.md"
    }
  };

  /* ---------- document_version ---------- */
  var documentVersions = {
    "t31-v2.0": {
      documentId: "wadi-hanifa-t31",
      titleAr: "الكود العمراني لوادي حنيفة — T3.1 فلل كبيرة",
      issuerAr: "الهيئة الملكية لمدينة الرياض",
      editionAr: "الإصدار 2.0 (2021)",
      url: "https://mobapps.alriyadh.gov.sa/Documents/BuildingCodes/T3.1%20v2.2.pdf",
      statusAr: "تقرير الفريق يذكر أنه الإصدار المرتبط بالقطعة؛ لم يُؤكد أنه الحاكم",
      evidence: "partial"
    },
    "t31-v3.0": {
      documentId: "wadi-hanifa-t31",
      titleAr: "الكود العمراني لوادي حنيفة — T3.1 فلل كبيرة",
      issuerAr: "الهيئة الملكية لمدينة الرياض",
      editionAr: "الإصدار 3.0 (2024)",
      url: "https://www.rcrc.gov.sa/static/app/uploads/2025/04/T3.1-2.pdf",
      statusAr: "بنوده المستخدمة هنا طوبقت بصرياً مع الصفحات وسُجلت في المستودع",
      evidence: "verified"
    },
    "t31-v4.0": {
      documentId: "wadi-hanifa-t31",
      titleAr: "الكود العمراني لوادي حنيفة — T3.1 فلل كبيرة",
      issuerAr: "الهيئة الملكية لمدينة الرياض",
      editionAr: "الإصدار 4.0 (2025)",
      url: null,
      statusAr: "مُستخرج من نسخة PDF رفعها الفريق، وينتظر مراجعة بشرية؛ الرابط الرسمي لهذا الإصدار لم يُتحقق منه",
      evidence: "partial"
    },
    "eb-v1.0": {
      documentId: "wadi-hanifa-existing-buildings",
      titleAr: "دليل مواءمة المباني القائمة — كود وادي حنيفة",
      issuerAr: "الهيئة الملكية لمدينة الرياض",
      editionAr: "الإصدار 1.0 (2023)",
      url: null,
      statusAr: "مُستخرج من نسخة PDF رفعها الفريق، وينتظر مراجعة بشرية",
      evidence: "partial"
    },
    "momah-res-2024": {
      documentId: "momah-residential-2024",
      titleAr: "اشتراطات إنشاء المباني السكنية",
      issuerAr: "وزارة البلديات والإسكان",
      editionAr: "2024",
      url: "https://momah.gov.sa/sites/default/files/2024-07/ashtratat%20a%27nsha%20almbany%20alsknyt%20almnshwrt%20%60ly%20mwq%60%20alwzart%20.pdf",
      statusAr: "دليل وطني حسب الموضوع؛ لا يوجد إسناد مكاني للقطعة",
      evidence: "partial"
    }
  };

  /*
   * ---------- clause_version ----------
   * key = stable clause key across editions. editions[] lists each edition that was
   * actually read; value/summary per edition. record = id in the source registry.
   */
  function v(dv, page, record, src, summaryAr, evidence, extra) {
    var o = { documentVersionId: dv, page: page, record: record, sourceId: src, summaryAr: summaryAr, evidence: evidence };
    if (extra) for (var k in extra) o[k] = extra[k];
    return o;
  }
  var T31_SECTION_DEV = "اشتراطات التطوير وضوابط البناء — الفلل";
  var clauses = {
    "villa-use": {
      titleAr: "النمط المسموح: الفلل فقط", element: "use", sectionAr: "أنماط التطوير المتاحة",
      editions: [v("t31-v4.0", 7, "T31-USE-VILLA", "json-t31-v4", "يُسمح في المقطع T3.1 بالفلل السكنية فقط. الفلة مبنى سكني مستقل من وحدة سكنية واحدة، لا يُفرز ولا يُجزّأ.", "partial")]
    },
    "lot-area": {
      titleAr: "الحد الأدنى لمساحة الأرض", element: "lot", sectionAr: "أنماط التطوير المتاحة",
      editions: [v("t31-v4.0", 7, "T31-LOT-AREA", "json-t31-v4", "الحد الأدنى لمساحة الأرض 1,000 م².", "partial", { constraint: { comparator: "min", value: 1000, unit: "م²" } })]
    },
    "coverage-small": {
      titleAr: "نسبة التغطية — أرض حتى 2,500 م²", element: "footprint", sectionAr: T31_SECTION_DEV,
      editions: [v("t31-v4.0", 9, "T31-COV-SMALL", "json-t31-v4", "إذا كانت مساحة الأرض 2,500 م² أو أقل، فالتغطية 60% كحد أقصى شاملة الملاحق الأرضية.", "partial", { constraint: { comparator: "max", value: 60, unit: "%" } })]
    },
    "floors": {
      titleAr: "عدد الأدوار", element: "floors", sectionAr: T31_SECTION_DEV,
      editions: [v("t31-v4.0", 9, "T31-FLOORS", "json-t31-v4", "دوران، إضافة إلى ملحق علوي بنسبة 50%.", "partial", { constraint: { comparator: "max", value: 2, unit: "دور" } })]
    },
    "upper-annex": {
      titleAr: "مساحة الملحق العلوي", element: "annex", sectionAr: T31_SECTION_DEV,
      editions: [
        v("t31-v2.0", 9, "wadi-hanifa-t31-2021-v2.0-upper-annex-area", "governance-run", "نسبة البناء في الملحق العلوي لا تتجاوز 50% من مساحة السطح.", "verified", { constraint: { comparator: "max", value: 50, unit: "% من مساحة السطح" } }),
        v("t31-v3.0", 9, "wadi-hanifa-t31-2024-v3.0-upper-annex-area", "governance-run", "نسبة البناء في الملحق العلوي لا تتجاوز 50% من مساحة الدور الأرضي.", "verified", { constraint: { comparator: "max", value: 50, unit: "% من مساحة الدور الأرضي" } }),
        v("t31-v4.0", 9, "T31-ANNEX-UPPER", "json-t31-v4", "نسبة البناء في الملحق العلوي لا تتجاوز 50% من مساحة الدور الأرضي.", "partial", { constraint: { comparator: "max", value: 50, unit: "% من مساحة الدور الأرضي" } })
      ]
    },
    "setback-main-gf": {
      titleAr: "الواجهة الرئيسية — الدور الأرضي", element: "ground-frontage", sectionAr: T31_SECTION_DEV,
      editions: [
        v("t31-v3.0", 9, "wadi-hanifa-t31-2024-v3.0-setback-main-ground", "irqah-clauses", "ما لا يقل عن 30% من الواجهة الرئيسية في الدور الأرضي يكون ارتدادها بين صفر و2 م.", "verified"),
        v("t31-v4.0", 9, "T31-SB-MAIN-GF", "json-t31-v4", "ما لا يقل عن 30% من طول الواجهة الرئيسية ارتدادها بين صفر و2 م، والباقي بدون شروط.", "partial")
      ]
    },
    "setback-main-up": {
      titleAr: "الواجهة الرئيسية — الأدوار العلوية", element: "upper-frontage", sectionAr: T31_SECTION_DEV,
      editions: [v("t31-v4.0", 9, "T31-SB-MAIN-UP", "json-t31-v4", "لا توجد شروط ارتداد للأدوار العلوية على الواجهة الرئيسية.", "partial")]
    },
    "setback-rear-up": {
      titleAr: "ارتداد الواجهة الخلفية — الأدوار العلوية", element: "rear-upper", sectionAr: T31_SECTION_DEV,
      editions: [
        v("t31-v3.0", 9, "wadi-hanifa-t31-2024-v3.0-setback-rear-upper", "irqah-clauses", "الواجهة الخلفية: ارتداد 2 م كحد أدنى في الأدوار العلوية. الدور الأرضي له حكم منفصل.", "verified", { constraint: { comparator: "min", value: 2, unit: "م" } }),
        v("t31-v4.0", 9, "T31-SB-REAR-UP", "json-t31-v4", "الارتداد 2 م كحد أدنى للأدوار العلوية.", "partial", { constraint: { comparator: "min", value: 2, unit: "م" } })
      ]
    },
    "setback-side2-up": {
      titleAr: "ارتداد الواجهة الجانبية اليمنى — الأدوار العلوية", element: "right-upper", sectionAr: T31_SECTION_DEV,
      editions: [
        v("t31-v3.0", 9, "wadi-hanifa-t31-2024-v3.0-setback-right-upper", "irqah-clauses", "الواجهة الجانبية 2 (اليمنى): ارتداد 2 م كحد أدنى في الأدوار العلوية.", "verified", { constraint: { comparator: "min", value: 2, unit: "م" } }),
        v("t31-v4.0", 9, "T31-SB-SIDE2-UP", "json-t31-v4", "الارتداد 2 م كحد أدنى للأدوار العلوية.", "partial", { constraint: { comparator: "min", value: 2, unit: "م" } })
      ]
    },
    "setback-side1": {
      titleAr: "الواجهة الجانبية اليسرى — الحكم العام", element: "left-upper", sectionAr: T31_SECTION_DEV,
      editions: [
        v("t31-v3.0", 9, "wadi-hanifa-t31-2024-v3.0-setback-left-upper-general", "irqah-clauses", "لا يحدد الجدول العام شرط ارتداد للأدوار العلوية على الواجهة الجانبية 1، ويحيل إلى الحالات الخاصة في ص 33.", "verified"),
        v("t31-v4.0", 9, "T31-SB-SIDE1", "json-t31-v4", "بدون شروط ارتداد، والبناء على الصامت لكامل الأدوار، باستثناء الحالات الخاصة.", "partial")
      ]
    },
    "left-existing-neighbour": {
      titleAr: "جار قائم على الواجهة اليسرى (حالة خاصة)", element: "left-upper", sectionAr: "حالات خاصة — مبنى مجاور قائم على الضوابط السابقة",
      editions: [
        v("t31-v3.0", 33, "wadi-hanifa-t31-2024-v3.0-setback-left-upper-existing-neighbour", "irqah-clauses", "إذا واجهت الأدوار العلوية جاراً أيسر قائماً أكمل البناء بالضوابط السابقة، يلزم ارتداد 2 م، وتُسمح نوافذ الدور الأول بسترة 1.8 م.", "verified", { constraint: { comparator: "min", value: 2, unit: "م" } }),
        v("t31-v4.0", 33, "T31-SPEC-LEFT", "json-t31-v4", "ارتداد 2 م في الأدوار العلوية المواجهة لجار أيسر قائم بالضوابط القديمة، ونوافذ الدور الأول بسترة 1.8 م.", "partial", { constraint: { comparator: "min", value: 2, unit: "م" } })
      ]
    },
    "height-first": {
      titleAr: "ارتفاع الدور الأول", element: "height", sectionAr: "الارتفاعات",
      editions: [v("t31-v4.0", 15, "T31-H-FF", "json-t31-v4", "ارتفاع الدور الأول 4 م كحد أقصى.", "partial", { constraint: { comparator: "max", value: 4, unit: "م" } })]
    },
    "height-annex": {
      titleAr: "ارتفاع الملحق العلوي", element: "height", sectionAr: "الارتفاعات",
      editions: [v("t31-v4.0", 15, "T31-H-ANNEX", "json-t31-v4", "ارتفاع الملحق العلوي 4 م كحد أقصى.", "partial", { constraint: { comparator: "max", value: 4, unit: "م" } })]
    },
    "roof-parapet": {
      titleAr: "ارتفاع دروة السطح", element: "roof", sectionAr: "الارتفاعات",
      editions: [v("t31-v4.0", 15, "T31-H-ROOF-PARAPET", "json-t31-v4", "ارتفاع ستارة السطح (الدروة) 1.8 م.", "partial", { constraint: { comparator: "eq", value: 1.8, unit: "م" } })]
    },
    "eb-scope": {
      titleAr: "متى يُطبق دليل مواءمة المباني القائمة", element: "scope", sectionAr: "مواءمة الفلل",
      editions: [v("eb-v1.0", 7, "WHEB-SCOPE", "json-eb-v1", "معالجات تُطبق على المباني القائمة ضمن حدود كود وادي حنيفة عند إصدار رخصة ترميم.", "partial")]
    },
    "eb-projections": {
      titleAr: "إزالة البروزات خارج حد الملكية", element: "facade", sectionAr: "مواءمة الفلل",
      editions: [v("eb-v1.0", 8, "WHEB-V-PROJ", "json-eb-v1", "تُزال البروزات خارج حد الملكية كالمشربيات، عدا الدرج ومنحدر دخول السيارات.", "partial")]
    },
    "eb-facade-services": {
      titleAr: "عناصر الخدمات على الواجهات", element: "facade", sectionAr: "مواءمة الفلل",
      editions: [v("eb-v1.0", 8, "WHEB-V-FACADE-SERVICES", "json-eb-v1", "تُزال عناصر الخدمات (اللواقط والمكيفات والأسلاك) من الواجهات المطلة على الشوارع في المناطق الظاهرة.", "partial")]
    },
    "eb-roof-services": {
      titleAr: "ارتداد خدمات السطح عن دروة الشارع", element: "roof", sectionAr: "مواءمة الفلل",
      editions: [v("eb-v1.0", 8, "WHEB-V-ROOF-SB", "json-eb-v1", "تُوضع عناصر الخدمات على السطح بارتداد 4 م كحد أدنى من الدروة المطلة على الشارع.", "partial", { constraint: { comparator: "min", value: 4, unit: "م" } })]
    },
    "eb-parapet": {
      titleAr: "ارتفاع دروة السطح (مواءمة)", element: "roof", sectionAr: "مواءمة الفلل",
      editions: [v("eb-v1.0", 8, "WHEB-V-PARAPET-ROOF", "json-eb-v1", "ارتفاع سترة السطح (الدروة) 1.8 م.", "partial", { constraint: { comparator: "eq", value: 1.8, unit: "م" } })]
    }
  };

  /* ---------- clause_relation ---------- */
  var relations = [
    {
      clauseKeys: ["setback-side1", "left-existing-neighbour"],
      kind: "استثناء مشروط",
      evidence: "verified",
      explanationAr: "الحكم العام في ص 9 يحيل إلى الحالات الخاصة. البند في ص 33 يقيّد الحكم العام عند تحقق واقعة واحدة: جار أيسر قائم أكمل البناء بالضوابط السابقة. العلاقة موثقة في الإصدار 3.0، وانطباقها على القطعة يتوقف على إثبات الواقعة.",
      sourceId: "irqah-clauses",
      sourceUrl: "https://github.com/KhaledWaleedAlkamel/urban-compass/blob/main/web/src/data/fixtures/irqah-clause-relationships.json"
    },
    {
      clauseKeys: ["roof-parapet", "eb-parapet"],
      kind: "اشتراطات متكاملة",
      evidence: "partial",
      explanationAr: "الدليلان يحددان القيمة نفسها لدروة السطح (1.8 م)، فيمكن استيفاؤهما معاً.",
      sourceId: "json-eb-v1"
    }
  ];

  /* ---------- clause_change (governance agent, saved deterministic run) ---------- */
  var changes = [
    {
      key: "upper-annex",
      kind: "تعديل",
      fromEdition: "t31-v2.0",
      toEdition: "t31-v3.0",
      summaryAr: "بقي سقف الملحق العلوي 50%، وتغيّر أساس الحساب من مساحة السطح (2021) إلى مساحة الدور الأرضي (2024). الإصدار 4.0 (2025) يذكر مساحة الدور الأرضي أيضاً.",
      impactAr: "أثر محتمل على قطعة 318872: الإصدار الحاكم غير مؤكد، وتقرير الفريق يربط القطعة بالإصدار 2.0.",
      runAr: "تشغيل حتمي لوكيل الحوكمة · حالة الأدلة: غير مكتملة (حصر بنود الإصدارين غير مكتمل)",
      sourceId: "governance-run"
    }
  ];

  /* ---------- scope (all polygons synthetic, local metres: x = east, y = north) ---------- */
  var scopes = {
    "wh-code": {
      nameAr: "نطاق كود وادي حنيفة",
      shortAr: "كود وادي حنيفة",
      color: "wh",
      documentVersionIds: ["eb-v1.0"],
      geometry: [[-330, -175], [320, -175], [320, 160], [-330, 160]],
      noteAr: "حد توضيحي. الحد الرسمي للكود غير مدمج في المشروع."
    },
    "t31": {
      nameAr: "المقطع T3.1 — فلل كبيرة",
      shortAr: "مقطع T3.1",
      color: "t31",
      documentVersionIds: ["t31-v2.0", "t31-v3.0", "t31-v4.0"],
      geometry: [[-100, -150], [300, -150], [300, 140], [-100, 140]],
      noteAr: "حد توضيحي. ارتباط القطعة 193 بالمقطع ثابت من بطاقة الأمانة، لا من هذا الشكل."
    },
    "extra": {
      nameAr: "نطاق تنظيمي إضافي (توضيحي)",
      shortAr: "نطاق إضافي",
      color: "extra",
      documentVersionIds: [],
      geometry: [[-315, 61], [-5, 61], [-5, 150], [-315, 150]],
      noteAr: "نطاق اصطناعي لشرح التداخل الجزئي فقط. لا يمثل دليلاً حقيقياً ولا تُعرض له قيم."
    }
  };

  /* ---------- parcels ---------- */
  // Parcel 193: 35 m (north/south edges) × 30 m (east/west edges), per the card's edge lengths.
  var realParcel = {
    id: "318872",
    labelAr: "193",
    kind: "verified-identity",
    planNumber: "3164",
    parcelNumber: "193",
    blockNumber: "47",
    districtAr: "عرقة",
    areaM2: 1050.01,
    areaNoteAr: "قيمة التفاصيل في البطاقة 1050.005053 م²، مقرّبة لمنزلتين.",
    landUse: { valueAr: "سكني", evidence: "verified", sourceId: "riyadh-portal-card" },
    classification: { value: "T3.1", labelAr: "المقطع السكني (فلل كبيرة)", evidence: "verified", sourceId: "riyadh-portal-card" },
    edgesAr: "الضلعان الشمالي والجنوبي 35 م، والشرقي والغربي 30 م (من البطاقة). لم تُحدد الواجهة الرئيسية النظامية.",
    referencePoint: { lat: 24.6899, lon: 46.5741, noteAr: "نقطة ملاحة داخلية من تقرير الفريق، طوبقت مع رقم 193 على خريطة الأمانة." },
    geometry: [[-17.5, -15], [17.5, -15], [17.5, 15], [-17.5, 15]],
    geometryStatus: "illustrative",
    scopeLinks: [
      { scopeId: "t31", method: "سجل القطعة الرسمي", evidence: "verified", noteAr: "بطاقة الأمانة تسمي فئة البناء T3.1. لم يُحسب تقاطع هندسي لأن حدود القطعة الرسمية غير متاحة." },
      { scopeId: "wh-code", method: "ضمني من فئة المقطع", evidence: "partial", noteAr: "المقطع T3.1 جزء من كود وادي حنيفة؛ الحد الرسمي للكود غير مدمج." }
    ],
    candidateDocuments: [
      { documentVersionId: "momah-res-2024", method: "ترشيح حسب الموضوع", noteAr: "الاستخدام سكني. انطباق بند بعينه يتوقف على نوع الطلب واستثناءات النطاق، والانطباق المشترك مع الكود الخاص يحتاج مراجعة (مصفوفة الانطباق)." }
    ],
    building: { statusAr: "غير موثقة في المصادر", evidence: "unknown" },
    missingEvidence: [
      "الواجهة الرئيسية وعرض الشارع",
      "حدود القطعة المساحية (مضلع موثق)",
      "النظام الذي بُني عليه العقار المجاور",
      "الإصدار الساري على نوع الطلب وتاريخ الرخصة"
    ]
  };

  // Synthetic neighbourhood grid. Block = 5 parcels × 2 rows; parcel 35 × 30 m.
  var demoParcels = [];
  var PW = 35, PD = 30, ROAD_X = 20, ROAD_Y = 16;
  var blockW = 5 * PW, blockH = 2 * PD;
  var cols = [-1, 0, 1], rows = [-1, 0, 1];
  var n = 0;
  // Origin: real parcel is block (0,0), top row, middle slot → its centre sits at (0,0).
  var x0 = -2.5 * PW, y0 = -PD - 15; // bottom-left corner of block (0,0)
  rows.slice().reverse().forEach(function (r) {
    cols.forEach(function (c) {
      var bx = x0 + c * (blockW + ROAD_X), by = y0 + r * (blockH + ROAD_Y);
      for (var row = 1; row >= 0; row--) {
        for (var i = 0; i < 5; i++) {
          var px = bx + i * PW, py = by + row * PD;
          if (c === 0 && r === 0 && row === 1 && i === 2) continue; // real parcel slot
          n++;
          demoParcels.push({
            id: "demo-" + (n < 10 ? "0" + n : n),
            labelAr: "ت-" + (n < 10 ? "0" + n : n),
            kind: "no-data",
            geometry: [[px, py], [px + PW, py], [px + PW, py + PD], [px, py + PD]],
            geometryStatus: "demo"
          });
        }
      }
    });
  });

  // One synthetic parcel is used to demonstrate partial overlap (scope "extra" crosses it).
  var overlapDemoId = null;
  demoParcels.forEach(function (p) {
    var g = p.geometry;
    if (!overlapDemoId && g[0][0] === -17.5 && g[0][1] === 61) overlapDemoId = p.id;
  });

  var streets = [];
  cols.concat([2]).forEach(function (c) {
    var x = x0 + c * (blockW + ROAD_X) - ROAD_X;
    streets.push({ geometry: [[x, -175], [x + ROAD_X, -175], [x + ROAD_X, 160], [x, 160]], dir: "v" });
  });
  rows.concat([2]).forEach(function (r) {
    var y = y0 + r * (blockH + ROAD_Y) - ROAD_Y;
    streets.push({ geometry: [[-330, y], [320, y], [320, y + ROAD_Y], [-330, y + ROAD_Y]], dir: "h" });
  });

  /* ---------- classification (D1 §4) ---------- */
  var classification = {
    main: ["سكني", "تجاري", "صحي", "خدمات تعليمية", "حكومي", "زراعي", "مساجد", "صناعي وحرفي", "سكني – تجاري", "أعمال خيرية", "مصنع"],
    sub: { "سكني": ["فيلا", "دبلكس", "شقق سكنية", "سكن (عزاب–أفراد)"] },
    noteAr: "الترتيب والأسماء كما في قائمة «طلب نظام البناء» بالأمانة (وثيقة النظام D1، §4). الفرعيات مدرجة لـ«سكني» فقط في هذه النسخة."
  };

  var buildingStatuses = [
    { id: "existing", labelAr: "مبنى قائم", actions: ["add-floor", "renovation", "extension", "change-use"] },
    { id: "vacant", labelAr: "أرض فضاء", actions: ["new-build"] },
    { id: "unknown", labelAr: "لست متأكداً", actions: [] }
  ];
  var actions = {
    "add-floor": "إضافة دور",
    "renovation": "ترميم",
    "extension": "توسعة",
    "change-use": "تغيير استخدام",
    "new-build": "بناء جديد"
  };

  window.UC_DATA = {
    meta: {
      titleAr: "بوصلة العمران",
      taglineAr: "وضوح يبدأ من الموقع",
      team: ["ليان الشاهين", "تركي الحربي", "خالد الكامل", "ريناد العوفي", "رهف الشمري"],
      dataNoteAr: "هوية القطعة 193 واستخدامها وفئتها ومساحتها من بطاقة الأمانة. الشكل المرسوم لها وبقية القطع والشوارع وحدود النطاقات بيانات توضيحية.",
      repo: REPO
    },
    sources: sources,
    documentVersions: documentVersions,
    clauses: clauses,
    relations: relations,
    changes: changes,
    scopes: scopes,
    parcels: [realParcel].concat(demoParcels),
    overlapDemoId: overlapDemoId,
    streets: streets,
    classification: classification,
    buildingStatuses: buildingStatuses,
    actions: actions
  };
})();
