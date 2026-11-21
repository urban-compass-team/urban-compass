// إعدادات التطبيق
window.UC_CONFIG = {
  center: [46.5741, 24.6899],   // عرقة — القطعة 318872
  zoom: 17,
  maxZoom: 21,

  // خريطة الأساس المتجهة (طرق، مبانٍ، أسماء) من OpenFreeMap — بيانات OpenStreetMap (ODbL). لا تحتاج مفتاحاً وتسمح بـ CORS.
  // إذا تعذر تحميلها (مثلاً داخل صفحة Claude المستضافة التي تمنع الطلبات الخارجية) يعمل التطبيق بطبقاته المضمّنة فقط.
  vectorStyle: "https://tiles.openfreemap.org/styles/liberty",
  rtlPlugin: "https://unpkg.com/@mapbox/mapbox-gl-rtl-text@0.2.3/mapbox-gl-rtl-text.min.js",

  basemaps: [
    { id: "vector", name: "الشوارع (OSM)", kind: "vector", thumb: "linear-gradient(135deg,#e8e4dc 0 45%,#fff 45% 52%,#cfe5c8 52%)",
      attribution: "© OpenStreetMap contributors · OpenFreeMap · OpenMapTiles" },
    { id: "light", name: "فاتحة", kind: "raster", thumb: "linear-gradient(135deg,#f3f1ea 0 55%,#f7dfa8 55% 60%,#f3f1ea 60%)",
      tiles: ["a","b","c","d"].map(s => `https://${s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png`), tileSize: 512,
      attribution: "© OpenStreetMap contributors © CARTO", maxzoom: 20 },
    { id: "imagery", name: "صور فضائية", kind: "raster", thumb: "linear-gradient(135deg,#6b6a52,#a39a7a 50%,#4f5a46)",
      tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"], tileSize: 256,
      attribution: "Imagery © Esri, Maxar, Earthstar Geographics", maxzoom: 19 },
    { id: "none", name: "بدون خلفية", kind: "none", thumb: "linear-gradient(135deg,#f2efe6,#f2efe6)" }
  ],

  // سجل المصادر: يُعرض في لوحة الطبقات ويحدد ما إذا كان يسمح بنسخ العناصر وتعديلها كنسخ للمشروع.
  sources: {
    "geoportal-parcel": {
      id: "geoportal-parcel", label: "البوابة المكانية — أمانة منطقة الرياض", status: "verified-single",
      url: "https://maps.alriyadh.gov.sa/gprtl/rest/services/WebMercator/WMParcelsLayerOne/MapServer/2",
      license: "شروط استخدام بوابة الأمانة: للاستخدام الشخصي غير الربحي؛ يُمنع التعديل أو إعادة النشر دون إذن كتابي",
      allowCopy: false,
      copyBlockedReason: "شروط استخدام بوابة الأمانة تمنع تعديل محتواها أو إعادة نشره دون إذن كتابي مسبق. اطلب الإذن أو مستخرج بيانات من الأمانة.",
      attribution: "أمانة منطقة الرياض — البوابة المكانية"
    },
    "demo": { id: "demo", label: "بيانات تجريبية (DEMO) من إعداد المشروع", license: "ملك المشروع", allowCopy: true, attribution: "DEMO" },
    "imported": { id: "imported", label: "ملف مستورد من المستخدم", license: "على مسؤولية المستخدم", allowCopy: true, attribution: null },
    "spl-github": {
      id: "spl-github", label: "حدود الأحياء — العنوان الوطني (نسخة GitHub، تقريبية)",
      url: "https://github.com/homaily/Saudi-Arabia-Regions-Cities-and-Districts",
      license: "المستودع: GPL-2.0؛ مصدر البيانات الأصلي maps.address.gov.sa — حقوقه غير متحقق منها",
      allowCopy: false,
      copyBlockedReason: "حقوق بيانات الأحياء الأصلية (سبل/العنوان الوطني) غير متحقق منها، لذا لا يُسمح بنسخها كمنطقة قابلة للتعديل.",
      attribution: "SPL National Address via homaily/Saudi-Arabia-Regions-Cities-and-Districts"
    },
    "osm": {
      id: "osm", label: "OpenStreetMap عبر OpenFreeMap", url: "https://openfreemap.org",
      license: "ODbL 1.0 — يسمح بالنسخ والتعديل مع ذكر المصدر ومشاركة قاعدة البيانات المشتقة بنفس الرخصة",
      allowCopy: true, attribution: "© OpenStreetMap contributors (ODbL)"
    },
    "urbanlimit-test": {
      id: "urbanlimit-test", label: "النطاق العمراني 1440 — خدمة الأمانة (مجلد TEST)", status: "live-unauthenticated",
      url: "https://maps.alriyadh.gov.sa/gprtl/rest/services/TEST/URBANLIMIT1440ALLRIYADHREG_test/MapServer/0",
      license: "لا توجد شروط منشورة للخدمة؛ تنطبق شروط بوابة الأمانة العامة. خدمة اختبارية قد تتغير أو تُغلق.",
      allowCopy: false, copyBlockedReason: "طبقة رسمية بدون ترخيص منشور يسمح بالتعديل.",
      attribution: "الهيئة العليا لتطوير مدينة الرياض / أمانة منطقة الرياض"
    }
  },

  // طبقات حيّة اختيارية (تُحمّل عند التفعيل فقط، وتعمل في التطبيق المحلي؛ صفحة Claude تمنع الطلبات الخارجية)
  live: {
    urbanLimit: "https://maps.alriyadh.gov.sa/gprtl/rest/services/TEST/URBANLIMIT1440ALLRIYADHREG_test/MapServer/0/query?where=1%3D1&outFields=*&outSR=4326&maxAllowableOffset=0.0002&f=geojson",
    districtsFull: "https://raw.githubusercontent.com/homaily/Saudi-Arabia-Regions-Cities-and-Districts/master/geojson/districts.geojson"
  },

  // ربط مباشر بخدمة قطع الأراضي (معطّل).
  // الخدمة تتطلب رمز دخول (Token Required)، ووكيل البوابة لا يسمح بالطلب من مواقع أخرى (CORS)، والاستعلام الجماعي رُفض كدخول غير مصرّح.
  // لا تفعّله إلا بعد موافقة الأمانة، عبر خادم وسيط خاص بكم يعيد GeoJSON لنطاق الخريطة:
  liveParcels: { enabled: false, url: "" /* "https://your-proxy.example/parcels?bbox={minx},{miny},{maxx},{maxy}" */ },

  overlap: { areaEps: 0.01, touchTol: 0.05 }   // م² ، م
};
