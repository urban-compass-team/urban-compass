# Track 1 — Irqah map, zone editor and overlap analysis (reference prototype)

Refs #11 · Author: Rahaf (with Claude) · Date: 2026-11-20/21
Status: **reference prototype, not the app.** It is a standalone static page (MapLibre GL JS 4.7.1, vanilla JS) built and tested before the Next.js baseline was on `main`. The repo rule is "no separate web app", so it is documented here for the team to port pieces into the Next.js app. It is not meant to be deployed alongside it.

## What it does (verified in a real browser with real MapLibre, 2026-11-20)

| Feature | Result |
|---|---|
| Street basemap (OpenFreeMap vector tiles, OSM data, ODbL) with pan/zoom, Arabic labels shaped via `mapbox-gl-rtl-text@0.2.3` | Works. `@0.3.0` fails with MapLibre 4 (status `error`); use 0.2.3 |
| Opens on Irqah with parcel **318872 / plot 193** highlighted | Works |
| Click parcel → plot no., parcel ID, area, planning classification (FLGBLDCODE `T3.1 المقطع السكني (فلل كبيرة)`, status `الكود العمراني`), source | Works (real mouse click) |
| Planning-guide link shown **only** where the parcel↔guide link is verified (portal building-code report for 318872) | Works; demo parcels show "no verified guide" |
| Draw polygon zone (click vertices, click first vertex/double-click to close, Esc/Backspace), vertex snapping | Works (real mouse) |
| Edit vertices: drag vertex, drag midpoint to insert, right-click/Alt-click to delete; self-intersection rejected | Works (real mouse) |
| Zone attributes: name, type, colour, planning-guide title + URL (http/https validated), notes | Works |
| Delete zone (two-step confirm) | Works |
| Persistence across reload (`localStorage`) | Works |
| GeoJSON export (download + copyable text) | Works; download triggered, file landing on disk not confirmed |
| GeoJSON import (Polygon/MultiPolygon, unclosed rings, skips non-polygons) | Covered by automated test only, not tried through a real file picker |
| Parcel ↔ zone **spatial overlap**: % of parcel, m², boundary-only touch (shared-edge length), highlighted on map | Works; demo: 318872 overlaps two zones at 50.0% each and touches a third along its 35 m north edge |

Results are described as a **spatial overlap**, never a regulatory conflict; the UI says a conflict needs verified applicable provisions.

## Geometry engine (portable, no dependencies) — `src/js/geo-overlap.js`
- Intersection area = triangulate parcel (ear clipping) × Sutherland–Hodgman clip of the zone per triangle; exact for simple polygons incl. concave zones and holes.
- Touch = intersection area ≤ 0.01 m² and min boundary distance ≤ 0.05 m; reports shared-boundary length.
- Local planar projection on the WGS84 ellipsoid. Parcel 318872 → 1,050.19 m² vs portal `SHAPE.AREA` 1,050.005 m² (0.02%, consistent with UTM scale). A spherical radius gave 0.23% error.
- 19 unit tests (`node --test tests/unit.test.mjs`), incl. Monte-Carlo cross-check. This module can replace Turf for the parcel-polygon intersection, or be used to validate Turf results.

## Data sources (tested with real requests 2026-11-20)

| Layer | Source | Status |
|---|---|---|
| Parcels | Geoportal `maps.alriyadh.gov.sa/gprtl/rest/services/WebMercator/WMParcelsLayerOne/MapServer/2` | `499 Token Required` directly. Single-feature query works only through the portal's own proxy, which blocks other origins (CORS). A bulk query was refused as unauthorized. **Only parcel 318872 is real**; 20 neighbours are DEMO |
| Districts | Geoportal `GeoPortal/DISTRICTS_RYD_GMRA/MapServer/0` | Token required. Replaced with SPL National Address polygons republished on GitHub (homaily/Saudi-Arabia-Regions-Cities-and-Districts, GPL-2.0 repo; underlying SPL rights **unverified**) → labelled approximate |
| Roads / buildings / names | OpenStreetMap via OpenFreeMap (`tiles.openfreemap.org/styles/liberty`) | CORS OK, no key. Irqah has ~65 road ways in OSM; buildings almost absent; no parcels |
| Urban boundary 1440 | Geoportal `gprtl/rest/services/TEST/URBANLIMIT1440ALLRIYADHREG_test/MapServer/0` | Tokenless + CORS OK + geoJSON. TEST service, no published licence → optional toggle, off by default. Not exercised live in the final session |
| Reuse terms | Portal terms: personal non-profit use; no modification/republication without written permission | Copy-to-editable-zone is blocked for portal and SPL features; allowed for DEMO/user-imported data |

Per CLAUDE.md §5: no protected service was scraped. Only the single verified parcel record (already in project notes) is embedded. This repo is private; do not publish that record publicly without Municipality permission. Path to real data: Municipality open-data request (`opendata@alriyadh.gov.sa`) or an authorized extract → the app's GeoJSON parcel import.

## Bugs found and fixed while testing with a real mouse
1. `.panel{display:flex}` overrode the `hidden` attribute → the parcel panel never closed and blocked the zone form's Save button. Fixed with `[hidden]{display:none!important}`.
2. Zone name labels (HTML markers) captured clicks during drawing. Now they are click-through while drawing or editing.
3. Zone flyout covered the map while drawing on narrow screens. Draw/edit controls moved to a floating bar.
4. Interrupted `fitBounds` left the camera at NaN zoom (seen in a background tab). Added a guard that jumps without animating and recovers.

## Mapping to Track 1 mini-tasks (#11)
- **T1.2**: plan+parcel search exists (simple). `resolveSite()` should follow PR #25's resolver; this prototype adds no resolver contract.
- **T1.4**: source / verified / demo badges on every parcel, zone and layer, and an "only show guide link if verified" rule — reusable UI patterns.
- **T1.5**: the zone layer + overlap engine is a candidate implementation for drawing `CoverageArea` polygons and computing parcel applicability geometry. "Show 3D" slot exists (simple envelope extrusion).
- **T1.6**: the "basemap unavailable" fallback is implemented (offline banner + embedded layers).

## Overlap with other work
- PR #25 (Renad, `feat/track-1-irqah-parcels`) already centres the Next.js app on Irqah with a resolver. The suggestion is to keep #25 as the app path and port only `geo-overlap.js` (+ tests), the zone editor interactions and the source-badge patterns from here.
- PR #28 (Track 2) covers verifying parcel 193 evidence. The data-source findings above should be reconciled with it.

## Run / test (local prototype, kept on Rahaf's PC)
- Windows: double-click `start-map.bat` → http://localhost:8765/ (PowerShell static server, no install). Elsewhere: `cd dist && python3 -m http.server 8765`.
- `node --test tests/unit.test.mjs` (19 tests) · `python3 tests/e2e.py` (50 headless checks with a MapLibre mock; logic/DOM only, not WebGL).

## Not verified
- Real-file-picker GeoJSON import; exported file landing on disk.
- Wide desktop layout by hand (tested at 685 px width; the wide layout was tested headless only).
- The live urban-boundary layer in the final session.
- The Claude-hosted artifact copy cannot load the basemap (its content-security policy blocks it); use the local run.
