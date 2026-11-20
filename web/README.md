# Urban Compass — web prototype (TASK-001)

Arabic, right-to-left web app with an interactive map of Riyadh. Clicking the map shows the
selected latitude/longitude in a side panel, together with the notice
«لم يتم التحقق من بيانات قطعة الأرض أو نظام البناء لهذا الموقع».

This is Milestone A groundwork only. It contains **no** parcel boundaries, zoning, permitted
uses, regulation citations, or numerical limits.

## Data and evidence status

- **A map click is a coordinate, not an identified cadastral parcel.** Every selection is
  modelled as `verification: "unverified"` (`src/lib/coordinates.ts`) and stays unverified
  until it is linked to a trusted parcel and zone record (future work).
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
- No parcel, zoning, regulation, AI, 3D, authentication, or deployment features (out of scope).

## Irqah parcel explorer

`src/data/irqah.ts` holds the neighborhood boundary and parcel records used by
the map and plan/parcel search. The current starter dataset has two synthetic
polygons and a null neighborhood boundary. The reference mockup supplies the
example details for 3164 / 193. To populate the district, replace the starter
dataset with the approved Track 2 export in WGS84 longitude/latitude order.
Give each parcel a unique ID and keep plan and parcel numbers as strings.
The map accepts Polygon and MultiPolygon boundaries and parcel geometries.
