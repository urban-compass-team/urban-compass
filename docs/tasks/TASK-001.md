# TASK-001 — Bootstrap Urban Compass and an interactive Riyadh map

**Status:** Ready for Claude Code  
**Owner:** Unassigned  
**Priority:** P0  
**Objective:** Deliver the smallest working user interaction before any government integration or AI functionality.

## Read first
1. `CLAUDE.md` (the shared engineering rules)
2. `docs/references/بوصلة العمران.pdf` (official challenge brief)
3. `docs/references/Urban_Compass_Project_Discovery_v1.3_EN.docx` (living project discovery dossier)

Do not confuse the challenge requirements with verified regulatory data. This task must not claim to establish parcel-level planning rules.

## Scope
1. Initialize a **Next.js App Router / TypeScript / Tailwind** web app in `web/`. Do not overwrite the repository-root documents.
2. Render an interactive, pan/zoom map centered approximately on Riyadh with **MapLibre GL JS**.
3. For the initial prototype, use the OpenFreeMap `liberty` basemap style (`https://tiles.openfreemap.org/styles/liberty`) with required OpenStreetMap/map provider attribution. Do not require a Google Maps API key or a commercial subscription for this task. Follow the provider's published use guidance.
4. Implement a clean Arabic **RTL** page with a side panel next to the map on desktop and beneath/over the map on small screens.
5. Clicking anywhere on the map updates the side panel with the selected coordinates (latitude, longitude). Display 6 decimal places for readability. A map click represents a **coordinate**, NOT an identified cadastral parcel.
6. Display a prominent Arabic message: `لم يتم التحقق من بيانات قطعة الأرض أو نظام البناء لهذا الموقع`.
7. Show clear loading/error states if map tiles or initialization fail. Do not show made-up parcel boundaries, zoning, law citations, regulatory numerical limits, or permitted uses.
8. Keep the code modular and easy for a second team member to extend.

## Explicit non-goals
- No government Geoportal scraping, reverse-engineering, or unapproved GIS API requests.
- No real parcel/zoning layer or claim of legal applicability.
- No RAG, LLM runtime, agent framework, database, or 3D generation.
- No login, authentication flow, cloud deployment, or analytics in TASK-001.

## Acceptance criteria
- [ ] From repo root, web app is under `web/`, root project docs remain intact.
- [ ] `cd web && npm run dev` starts without errors.
- [ ] The Riyadh basemap loads and is interactive with visible attribution.
- [ ] A user click shows the new latitude/longitude and the explicit unknown-data notice, never a fabricated plot ID or rule.
- [ ] Arabic RTL labels and map/side-panel layout are usable on desktop and mobile.
- [ ] Appropriate focused tests cover coordinate formatting / selected-location logic, written before the main implementation when feasible.
- [ ] Relevant lint, typecheck, tests and production build are run and reported accurately.
- [ ] End with: files changed, screenshots/manual checks completed or not completed, known limitations, and the smallest sensible TASK-002.

## Implementation approach
Start by giving a **plan of at most 5 steps**. Implement only this task, and stop. Do not automatically start TASK-002. Before editing, check current repository state so you avoid deleting existing files. Use small, separate components for the map and sidebar; account for MapLibre being browser-only in Next.js. Use a coordinate order of `[longitude, latitude]` for MapLibre, but clearly label lat/lon for the user.

## Evidence requirements
The basemap is visual context, not an authoritative parcel or regulation source. External API/service access and government data rights are not yet verified. Any city map click remains `unverified` until linked to a trusted parcel and zone record. Keep this distinction visible in the UI and README.
