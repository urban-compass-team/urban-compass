# Urban Compass — web prototype (TASK-001 + public spatial-identity demo)

Arabic, right-to-left web app with an interactive map of Riyadh, plus a fully **synthetic,
clearly labelled public demo** of the "spatial identity" idea approved in
`docs/decisions/2026-11-21-spatial-identity-regulation-discovery.md` (Option B):

- Three fictional authorities publish three overlapping DEMO coverage areas on the basemap.
- One synthetic parcel `DEMO-P001` sits inside two of them and partially intersects the third
  (computed with JSTS polygon topology, on the server).
- Choosing an activity (residential / restaurant) narrows the candidate DEMO clauses without
  ever treating the activity as permitted; land use stays «غير معروف».
- A "Show 3D" toggle extrudes an illustrative buildable envelope (3 m front setback, 8 m max
  height — both demo values) on the map itself.
- An explanation agent (`/api/explain`, DeepSeek server-side) answers questions about the
  displayed results only, with a deterministic Arabic fallback when no key is configured.
- Clicks outside the fixtures show "not covered by the demo dataset", never "no regulations".

It contains **no** official parcel boundaries, zoning, permitted uses, regulation citations,
or numerical limits. Every record carries `status: "demo"` and demo provenance, and the UI
says so prominently.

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

## Deploying the public demo (Vercel)

1. In Vercel, **Add New → Project** and import the `urban-compass` GitHub repository
   (a private repo works; the deployed site is still public).
2. Set **Root Directory** to `web`. The Next.js preset needs no other build settings.
3. Under **Settings → Environment Variables**, add `DEEPSEEK_API_KEY` (server-side only;
   see `.env.example`). Skip it to run with the deterministic fallback.
4. Under **Settings → Git**, pick the branch to deploy as Production (e.g. `main`, or the
   demo branch while it is under review).

The explain route is rate-limited per address and per instance, but the limits are
best-effort; rotate the key if usage looks wrong.

## Structure

```
src/
  app/                    layout (lang="ar" dir="rtl", Arabic font), page (server: demoViewModel), theme
  app/api/explain/        DeepSeek-backed explanation agent (server-only key, rate limits, fallback)
  components/
    demo/DemoExplorer.tsx public demo shell: click resolution, activity, 3D and camera state
    demo/DemoPanel.tsx    Arabic sidebar: disclaimer, parcel card, spatial identity, clauses, 3D
    demo/ExplainBox.tsx   question box calling /api/explain
    demo/StatusChip.tsx   the five evidence statuses as Arabic pills
    LocationExplorer.tsx  TASK-001 coordinate explorer (kept for reference; no longer the home page)
    LocationPanel.tsx     TASK-001 Arabic side panel
    map/LazyMapView.tsx   client-only (ssr: false) wrapper for the map
    map/MapView.tsx       MapLibre map: states, click → selection, demo overlay + 3D extrusion, camera
  content/ar.ts           Arabic UI copy in one place
  contracts/              shared Track 4 zod contracts (statuses, provenance, geometry, analysis)
  data/spatialIdentityDemo.ts  synthetic scenario: 3 scopes, parcel, clauses, envelope, agent context
  data/fixtures/          versioned synthetic geometries (NOT official boundaries)
  lib/applicability.ts    JSTS polygon applicability (server-side in the demo)
  lib/demoGeometry.ts     local-metres helpers: area, point-in-ring, convex inset (illustration only)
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
