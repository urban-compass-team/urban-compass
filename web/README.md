# Urban Compass — web prototype (TASK-001)

Arabic, right-to-left web app with an interactive map of Riyadh. Clicking the map shows the
selected latitude/longitude in a side panel, together with the notice
«لم يتم التحقق من بيانات قطعة الأرض أو نظام البناء لهذا الموقع».

The Irqah case below adds a municipal parcel card to the initial map prototype.

## Data and evidence status

- An arbitrary map click is an unverified coordinate. A case-study marker or an exact plan/parcel lookup can select a sourced parcel.
- **The basemap is visual context only.** It is not an authoritative source for parcel
  boundaries, zoning, or building regulations.
- No government Geoportal or GIS service is called. External data rights are not yet verified.

## Basemap and attribution

- Style: OpenFreeMap public instance, `liberty` style —
  `https://tiles.openfreemap.org/styles/liberty`. No API key or account.
- Attribution («OpenFreeMap © OpenMapTiles Data from OpenStreetMap») is rendered by MapLibre's
  attribution control and is kept expanded (`compact: false`).
- Map labels come from OpenStreetMap; MapLibre 6 shapes Arabic natively (no RTL plugin).

## Run locally

Requires Node.js 20.9+ (tested with Node 22.18, npm 10.9).

```bash
cd web
npm install
npm run dev        # http://localhost:3000
```

## Checks

```bash
npm run lint       # ESLint (next/core-web-vitals + TypeScript)
npm run typecheck  # next typegen (route types) + tsc --noEmit; works on a fresh clone
npm test           # Vitest + React Testing Library (jsdom)
npm run build      # production build
```

GitHub Actions runs the same four checks on every pull request and on pushes to `main`
(`.github/workflows/ci.yml`, Node 22). Every check runs even when an earlier one fails, so a PR
shows all problems at once.

## Structure

```
src/
  app/                    layout (lang="ar" dir="rtl", Arabic font), page, global theme tokens
  components/
    LocationExplorer.tsx  page shell: holds the selected location; panel + map layout
    LocationPanel.tsx     Arabic side panel: empty state, lat/lon, unverified notice, data source
    map/LazyMapView.tsx   client-only (ssr: false) wrapper for the map
    map/MapView.tsx       MapLibre map: loading / error / retry states, click → selection, marker
  content/ar.ts           Arabic UI copy in one place
  lib/coordinates.ts      validation, 6-decimal formatting, {lng, lat} → {latitude, longitude}
  lib/map-config.ts       basemap style URL, approximate Riyadh viewport centre
```

Tests sit next to the code (`*.test.ts(x)`). MapLibre is replaced with a small fake in tests
because jsdom has no WebGL.

## Implementation notes

- **Coordinate order:** MapLibre uses `[longitude, latitude]`; the UI always labels
  «خط العرض (Latitude)» and «خط الطول (Longitude)» explicitly.
- **MapLibre worker:** MapLibre 6 derives its web-worker URL from its own module URL, which does
  not survive bundling. `MapView.tsx` calls `setWorkerUrl(new URL(…, import.meta.url))` so
  Turbopack emits the worker as a static asset.
- **Map container sizing:** MapLibre's CSS sets `position: relative` on the container, so the
  container is sized with `h-full w-full` rather than absolutely positioned.
- `next dev` writes `AGENTS.md` (Next.js guidance for coding agents) into this folder.

## Known limitations

- The initial viewport centre is approximate and only positions the map.
- Depends on the public OpenFreeMap service being reachable; there is no offline fallback.
- The integrated demo covers one municipal record and a cited T3.1 reference. Authorized parcel geometry, the controlling edition, 3D, and reviewer authentication are pending.

## Irqah parcel explorer

Search for plan `3164` and parcel `193`, or select marker 193. Both routes use
`resolveSite` and show the same municipal record. The other two polygons are
synthetic UI samples in demo plan `0001`. The verified parcel has an interior
navigation point and no published perimeter in this dataset.
See [Track 2 evidence and demo](../docs/evidence/applicability-matrix.md).

Select **تحليل الاشتراطات** below the evidence card to run the Urban Compliance Agent. The answer links published T3.1 edition 3.0 (2024) reference clauses and marks applicability as uncertain. The server accepts only the documented parcel and the question; governance has no public route.
