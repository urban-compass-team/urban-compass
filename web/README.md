# Urban Compass — web prototype (TASK-001 + public spatial-identity demo)

Arabic, right-to-left web app with an interactive map of Riyadh, plus a fully **synthetic,
clearly labelled public demo** of the "spatial identity" idea approved in
`docs/decisions/2026-11-21-spatial-identity-regulation-discovery.md` (Option B):

- **Map scopes are data, not code** (`src/data/scopes/scopes.json`, the `/editor` GeoJSON export format).
  On 28 Nov 2026 the six hand-drawn illustrative scopes were **removed** because they did not match
  actual boundaries, so the file is currently empty: the map shows no scopes, no demo clauses and no
  3D envelope, and says so. Traced scopes are added by exporting from `/editor` and opening a PR.
- Synthetic parcels: `DEMO-P001` plus twenty neighbours `DEMO-P002`…`P021` in the Hittin district (since 30 Nov), placed where the two approximate regions drawn on the map cross: `DEMO-P001` inside both, `P002`…`P007` inside the Sports Boulevard region only, `P008`…`P021` inside the Wadi Hanifah region only. All are invented shapes, not real parcels, and are not fitted to the streets under them; the neighbours also carry invented land use, building status and street width for variety, labelled demo. A parcel's card opens on the map under the clicked point. `DEMO-P001` keeps land use «غير معروف».
- Residential-only MVP (30 Nov): there is no activity selector. The land use on the parcel card decides what the panel offers. For a parcel classified «سكني» it shows the candidate requirements, the villa 3D model button and the project check; for any other or unknown land use (including mixed «سكني – تجاري» and `DEMO-P001`) these are hidden and the card says so. The ten residential demo parcels carry an **invented** building system (T3.1 or T4.1, labelled demo) so the check has a guide to run against; it is not a zoning record for Hittin. The `/irqah` page was removed on 30 Nov (team request); its components and data remain in the code.
- Candidate requirements by authority region (30 Nov): `src/data/requirements/authorityLinks.ts` links the catalog's requirement sets to the authority regions on the map, exclusively by issuer and authority id. For a residential parcel the panel lists, under each authority whose region contains it, the sets of that authority (same catalog as «البنود المستخرجة», served by `/api/candidate-requirements`). The project check runs on that list: each record is applicable / not applicable / unresolved (region relation, the guide's section vs the parcel's building system, the record's development types vs the project type, the rule's own condition), and two ratios are shown: applicability (applicable ÷ candidates) and match (matched ÷ applicable records actually checked); a zero denominator reads «النسبة غير متاحة». Prepared checks exist for the Royal Commission T3.1 villa and T4.1 apartment guides only. `DEMO-P001` is now residential (invented) as the parcel inside both regions, and `DEMO-P022` was added outside both.
- Project check, parcel facts (30 Nov): land area and frontage are facts of the parcel, not design choices. They are read from the parcel card (read-only; asked for only when the card lacks them), compared with the lot limits of the chosen type in their own «بيانات القطعة» block, and kept out of the match ratio, which now counts design rules only. Four of the seven demo parcels with an assumed T3.1 are below its 1,000 m² villa minimum and say so.
- An explanation agent (`/api/explain`, DeepSeek server-side) answers questions about the
  displayed results only, with a deterministic Arabic fallback when no key is configured.
- Clicks outside any scope show "not covered", never "no regulations".
- The previous scenario (three fictional authorities, demo clauses, 3 m / 8 m envelope) now lives only
  in `src/test/demoScenario.ts`, so UI, agent and 3D behaviour stay tested.

It contains **no** official parcel boundaries, zoning, permitted uses, regulation citations,
or numerical limits. Every record carries `status: "demo"` and demo provenance, and the UI
says so prominently.

The Irqah case further below (Track 4, integrated in AG-1) adds a municipal parcel card and the
Urban Compliance Agent on its own page, `/irqah`.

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
node --test scripts/check-site.mjs   # static presentation site in public/site (no install needed)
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

## Authority layers (`/editor` → `/`)

One map layer per authority, each with its document references and hand-drawn
regions. Team editors sign in on `/editor`, press **+** to add an authority (its
documents can be picked from the document register), draw regions into the active
layer and save them. The public map (`/`) loads every region from the API and,
on hover (or tap), names the authorities whose regions cover that point. Saving a
region updates the map without a redeploy. Boundaries are always labelled
approximate and can never be marked verified. Decision note:
`docs/decisions/2026-11-29-authority-layers.md`.

Setup (once):

1. Create a Supabase project and copy its **Transaction pooler** connection string.
2. In Vercel, set `DATABASE_URL` (the whole `postgresql://…` string, not the
   password alone), `EDITOR_PASSCODE` and `EDITOR_SESSION_SECRET`
   (see `.env.example`), then redeploy.
3. Apply the schema: put `DATABASE_URL` in `web/.env.local` and run
   `npm run db:migrate` (safe to repeat), or paste
   `db/migrations/0001_authority_layers.sql` into Supabase's SQL editor.

Server functions run in Sydney (`web/vercel.json`, `"regions": ["syd1"]`), next to the
Supabase database (ap-southeast-2). Running them in the default US region made every
database request cross the Pacific several times (14–50 s per request on 29 Nov).
If the database ever moves, move this region with it.

Without `DATABASE_URL`, `npm run dev` uses an in-memory store (lost on restart);
production shows no layers and refuses edits with a clear message. A
`DATABASE_URL` that is not a `postgres://` connection string is treated the same
way, and the server logs that it was ignored (never its value).

API (handlers and tests: `src/server/layers/api.ts`, `api.test.ts`):

| Method | Path | Who |
|---|---|---|
| GET | `/api/layers` | public: authorities, documents, register suggestions |
| POST | `/api/layers` | editor: new authority layer |
| POST | `/api/layers/:authorityId/documents` | editor: add a document reference |
| GET | `/api/regions[?authority=id]` | public: regions with all attributes |
| POST | `/api/regions` | editor: new region |
| PATCH / DELETE | `/api/regions/:regionId` | editor: update (send the current `version`) / delete |
| GET | `/api/authorities-at?lon=&lat=` | public: authorities covering a point |
| GET | `/api/requirements-at?lon=&lat=` | public: … plus each covering region's documents and the requirement set behind each |
| GET | `/api/requirement-sets` | public: every requirement set (no records) |
| GET | `/api/requirement-sets/:setId[?type=]` | public: one set's records, optionally for one development type |
| GET | `/api/map/authority-regions` | public: GeoJSON for the map |
| GET / POST / DELETE | `/api/editor/session` | editor sign-in state / sign in / sign out |

Each part is tested on its own: the data contract (`src/lib/layers/model.test.ts`),
the spatial lookup (`spatial.test.ts`), one behavioural contract run against both
stores (`src/server/layers/storeContract.ts`: memory locally, PostGIS in CI), the
editor session, every API handler, the route wiring, the browser client against the
real handlers, and the map and editor components.

### Requirement sets (the PDFs' extracted requirements)

The team's structured requirement files (`Json_Wadi_Hanifa/`, `Urban_Code/`,
`RCRC_Design_Guidelines/` at the repository root: one file per PDF, with page
numbers, all `partial`) are compiled into `src/data/requirements/catalog.json`.
Each document gets a stable register id (`RQ-001`…, kept in `set-ids.json`), so a
layer document can point at it through its `registerId`, with no database change.

- In `/editor`, **+** offers each authority's requirement sets (code and record
  count shown); tick the ones that apply to a region.
- On `/`, clicking a point inside a region shows "what applies here (candidate)":
  authority → region → documents → requirement set, linking to
  `/requirements/RQ-…`, which lists the records with their page numbers.
- After adding or changing a `*_requirements.json` file, run
  `npm run requirements:build` and commit the result. CI fails if the catalog is
  out of date (`src/lib/requirements/catalog.test.ts`).

Nothing here proves that a requirement applies to a parcel: regions are
approximate, records are unreviewed, and the original PDFs are never re-hosted.

**Agents.** Both agents use the same point lookup (`src/server/layers/requirementsAt.ts`):

- `/api/explain` (point flow) adds `authorityLayers` to the model context: covering
  regions, their documents and, per requirement set, a capped sample of numeric
  requirements with ids and pages (36 in total at most; `src/server/agents/layerContext.ts`).
  The prompt tells the model they are candidates to cite, not findings. The
  scripted fallback lists them too.
- `/api/compliance` returns `authorityLayers` for the parcel's reference point
  **beside** its answer; the answer itself stays built only from reviewed evidence
  fragments. The Irqah page shows them as "candidate, unreviewed".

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
- The integrated demo covers one municipal record and a cited T3.1 reference. Authorized parcel geometry, the controlling edition, 3D, and reviewer authentication are pending.

## Presentation site

`public/site/` holds the Arabic presentation page with the interactive Irqah demo (served at `/site/index.html`). It runs with no build and no network. See [its README](public/site/README.md) for the journey, what is real versus illustrative, and the cross-check against D1.

## Irqah parcel explorer

Search for plan `3164` and parcel `193`, or select marker 193. Both routes use
`resolveSite` and show the same municipal record. The other two polygons are
synthetic UI samples in demo plan `0001`. The verified parcel has an interior
navigation point and no published perimeter in this dataset.
See [Track 2 evidence and demo](../docs/evidence/applicability-matrix.md).

Select **تحليل الاشتراطات** below the evidence card to run the Urban Compliance Agent. The answer links published T3.1 edition 3.0 (2024) reference clauses and marks applicability as uncertain. The server accepts only the documented parcel and the question; governance has no public route.

## Project proposal check (`/irqah`)

Below the parcel card, **فحص مشروع على هذه القطعة** lets the applicant pick an activity from a
dropdown (فيلا، عمارة سكنية، هنجر). The inputs change with the activity, each input is compared with
a requirement record as it is typed, and two indicators are shown: the **match ratio**
(satisfied ÷ rules actually checked, always with counts) and **check completeness**.

- `src/data/proposal/registry.ts`: activities, fields and rule bindings, all as data. Adding an
  activity or a rule is a new entry there; the form and the evaluator have no activity branches.
- `src/data/proposal/rule-records.json`: verbatim copies of 21 records from `Json_Wadi_Hanifa/`
  (T3.1 edition 4.0 for the villa, T4.1 edition 3.0 for the apartment building).
  `ruleRecords.parity.test.ts` fails if a copy drifts from its source file.
- `src/lib/proposal/evaluate.ts`: the deterministic check (no model). Statuses follow D1 §7.

Limits and assumptions:

- Land use is not an input; it comes from the parcel card. Typed values are the applicant's
  declaration, not verified evidence.
- All records are `partial` (machine-extracted, not human-reviewed) and the controlling edition
  for parcel 193 is unresolved. The agent below the form still cites edition 3.0. The result is
  advisory and says so; an empty list of remarks is not a pass.
- هنجر has no residential guide record, so it shows "no basis, refer to the reviewer" and no
  ratio. An apartment building is not a T3.1 development type, so parcel 193 does not offer that
  check. Demo parcel `0001/002` carries an **assumed** T4.1 system (labelled DEMO) to try it.
- `T31-SB-SIDE1` is never auto-evaluated: the source records inconsistent wording on p. 9.
- Not built yet: sending the request to a reviewer, saved design revisions, and 3D from these inputs.

## Reference apartment preview

On the home map, select a residential DEMO parcel and open **«عمارة تفاعلية — تغيير عدد الأدوار»**. This lazy-loaded popup offers 2–10 total floors, orbit/zoom and automatic roof placement, while preserving the existing villa preview. Its controls are illustrative and independent of the project-check form. See [the source, manifest contract and verification notes](../assets/reference-building/README.md).
