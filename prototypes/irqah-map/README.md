# بوصلة العمران — Riyadh map + regulatory zone editor

A MapLibre GL JS map of Riyadh, centred on Irqah and parcel 318872, with:
- Layer panel: project zones, parcel overlap highlight, parcels (1 verified + DEMO), building-system colouring, parcel numbers, 3D envelope, district boundaries (SPL National Address, approximate), OSM roads / buildings / names, and the official Urban Boundary 1440 (live, TEST service). Every layer shows a source badge.
- Parcel click: attributes, requirements and proposal check (unchanged from the prototype), plus a new **المناطق** tab. It lists the project zones that overlap the parcel (area in m² and % of the parcel), the zones that only touch its boundary (length of the shared edge, or "a single point"), and their linked planning guides.
- Zone editor (toolbar ▸ polygon icon): draw polygons (with snapping to parcel and zone vertices), drag vertices, insert vertices by dragging midpoints, delete vertices with Alt+click or right-click, delete zones (two-step confirm). Each zone has a name, type, colour, planning-guide title and source URL, and notes. Self-intersecting shapes are rejected.
- GeoJSON import and export. Zones are saved in `localStorage` and survive reloads. Three DEMO zones are seeded once around parcel 318872: two split it in half, one touches its north edge.
- "Copy parcel as project zone": makes an independent, editable copy. It is only allowed where the source licence permits. It is blocked for the Geoportal parcel and for SPL districts.

## Run

**Windows (no install needed):** double-click `start-map.bat`. It starts a small PowerShell web server for `dist/` and opens **http://localhost:8765/**. Keep the black window open while presenting; closing it stops the map.

Other options:
```bash
python3 build.py                    # rebuild dist/index.html after editing src/
cd dist && python3 -m http.server 8765
```
It needs internet for MapLibre (unpkg), fonts, and the OpenFreeMap basemap. Without the basemap the app still runs on its embedded layers and says so. Zones are saved in the browser's localStorage for `http://localhost:8765`, so use the same browser and port to keep them.

## Tests

```bash
node --test tests/unit.test.mjs     # 19 geometry/store tests (no deps)
pip install playwright && python3 tests/e2e.py   # 50 end-to-end checks in headless Chrome
```
`tests/e2e.py` serves `dist/` and replaces MapLibre with `tests/mock-maplibre.js`, so it tests the app's logic and DOM (drawing, editing, persistence, import/export, toggles, overlap) but not WebGL rendering. It runs twice: once offline, and once with a fake OpenMapTiles style.

## Files

| Path | What |
|---|---|
| `src/body.html`, `src/css/app.css` | Markup and styles (prototype + new layer panel, zone flyout, zones tab, modal) |
| `src/data/parcels.js` | Parcel 318872 (verified) + 20 DEMO parcels. DEMO-193 was renumbered to 180 because it duplicated real plot 193 |
| `src/data/districts.js` | **New.** Irqah + 4 neighbouring districts (SPL via GitHub, simplified) |
| `src/data/rules.js`, `src/js/rules-engine.js`, `src/js/geo-basic.js` | Unchanged from the prototype |
| `src/js/config.js` | Basemaps (OpenFreeMap vector, Carto, Esri imagery, none), source/licence registry, live layer URLs |
| `src/js/geo-overlap.js` | **New.** Intersection area (parcel triangulation × Sutherland–Hodgman), touch detection, shared-edge length, WGS84 local projection. Parcel 318872 computes as 1,050.19 m² against the portal's 1,050.005 m² |
| `src/js/zones-store.js` | **New.** Zone CRUD, persistence, GeoJSON import/export, licence-checked copy |
| `src/js/zone-editor.js` | **New.** Draw/edit UI on MapLibre, attribute form, zones list, parcel-overlap tab |
| `src/js/app.js` | Prototype app, changed for: async vector basemap with offline fallback, HTML-marker labels (no glyph server needed), new layer toggles, basemap switcher, editor hooks |
| `build.py`, `dist/index.html` | Build script and single-file output (also published as the Claude artifact) |
| `DATA_SOURCES.md` | Verified sources, URLs, layer IDs, access results, licences, example requests |

## Adding real parcels
Ask the Municipality for a GeoJSON extract in EPSG:4326 with the fields `PARCELID, PARCELNO, BLOCKNO, PLANNO, DISTRICT, PARCELSUBTYPE, FLGBLDCODE, IS_LABEL_DISPLAY` (see DATA_SOURCES.md), then use toolbar ▸ "استيراد بيانات القطع". `FLGBLDCODE` is mapped to the zone code automatically. Alternatively, with permission, set `UC_CONFIG.liveParcels.url` to your own proxy that returns GeoJSON for a bbox.
