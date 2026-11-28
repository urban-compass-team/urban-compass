# بوصلة العمران — موقع العرض والديمو

A static Arabic (RTL) page for the judging panel and for citizens: landing, problem, solution, an interactive Irqah demo, and the data status. It needs no build step and no network, and has no dependencies.

## Run

```bash
cd web/public/site
python3 -m http.server 8765        # then open http://localhost:8765/
```

When the Next app runs (`npm run dev` or on Vercel), the same files are served at `/site/index.html`. Opening `index.html` straight from the disk also works.

Checks (Node 22, no install):

```bash
cd web
node --test scripts/check-site.mjs
```

## Files

| File | Role |
|---|---|
| `index.html`, `styles.css` | Page and visual identity: navy `#101B2C`, teal `#22B8A8`, Noto Sans Arabic. The colours and logo come from `docs/brand`. |
| `data.js` | Parcels, scopes, document editions, clause versions, clause relations and the governance change. Record names follow D1 §13. |
| `engine.js` | Deterministic check. Returns the scopes and one finding per clause, using D1 §7 statuses: منطبق / غير منطبق / لم يُحسم, then مستوفى / يحتاج تعديلاً / ينقصه بيان / يحتاج مراجعة مختص. |
| `app.js` | SVG map (pan, zoom, pinch), the panel, the source dialog and the local review-package download. |
| `assets/` | Font (OFL, licence included) and the compass mark. |

## Demo journey

1. Press «جرّب قطعة جاهزة», or click parcel **193** on the map.
2. Choose the project. The order is the one D1 §2 sets: parcel → main class → sub class → building status → action. The 11 main classes and the residential sub-classes are taken from D1 §4.
3. Each finding answers three questions: **وش يعني؟**, **ليش ينطبق على هالقطعة؟** and **وش المصدر؟**. The source line gives the document, edition, page, record id and evidence status. It also links to the official page where one exists.
4. Change the scenario values (height, rear distance, left neighbour, annex). The affected findings update immediately.
5. Click another parcel. A synthetic parcel shows «بيانات هذه القطعة غير متوفرة في النسخة التجريبية». Parcel ت-13 shows a computed partial overlap (36%), which is left unresolved per D1 §7, step 2.

## What is real and what is illustrative

| Item | Status |
|---|---|
| Parcel 318872: plan 3164, plot 193, block 47, Irqah, residential, T3.1, 1,050.01 m² | Verified, from `src/data/fixtures/parcel-001.json` (municipal card, 20 Nov 2026) |
| Parcel 193's shape | **Illustrative**: a 35 × 30 m rectangle sized from the card's edge lengths, placed at the navigation point. The official polygon cannot be redistributed. |
| All other parcels, streets, and the three scope polygons | **Demo**, labelled on the map and in the legend |
| T3.1 v3.0 setback clauses and the p. 9 ↔ p. 33 relationship | Verified, from `src/data/fixtures/irqah-clauses.json` and `irqah-clause-relationships.json` |
| Upper-annex basis change, 2021 → 2024 | Saved deterministic governance run (branch `docs/track4-t31-edition-comparison`) |
| T3.1 v4.0 and existing-buildings guide clauses | Partial: extracted to `Json_Wadi_Hanifa` (PR #60), not yet human-reviewed |
| Building status, action and design values | Scenario assumptions or visitor input, labelled «بيانات توضيحية» or «تصور توضيحي» |

## Cross-check against D1 (the approved system document)

D1 is a product and implementation document. It defines the journey, statuses, conflict handling, data records and the Irqah status. It quotes **no clause text or value** from the planning guides. Its only numbers are the training example in §10, which D1 itself marks as not a requirement for plot 193. The values shown here therefore come from the repo's audited fixtures and from `Json_Wadi_Hanifa`. D1 governs how they are applied and displayed.

| Topic | D1 | Deck or code | What the site does |
|---|---|---|---|
| Journey order | §2: parcel → main → sub → building status and action → requirements | The deck's journey slide uses persona steps | Follows D1 |
| Governing edition | §14: team report says 2.0; 3.0 used for comparison; governing edition to be confirmed | Repo fixtures cite 3.0; `Json_Wadi_Hanifa` adds 4.0 | Shows every edition read, and marks the governing edition as unresolved |
| Setback values | Not given (training example only) | 3.0 verified, 4.0 partial; the five setback values match | Cites 3.0 first, lists 4.0 alongside |
| Upper annex | Not given | 2.0: 50% of **roof** area; 3.0 and 4.0: 50% of **ground floor** area | «يحتاج مراجعة مختص», with the governance callout |
| Conflict percentage | §8 formula | — | «0 من N»: no unresolved conflict among the applicable findings |
| Parcel card fields | §3.1 lists sector and building-system code | Not in the municipal record fixture | Not shown, because no data is available |
| 3D viewer | §10 | Villa model on `/` (demo geometry) | Not part of this page |
| Compliance agent (RAG + model) | §9 | `/api/compliance` in the Next app | Not connected. Findings come straight from the clause registry, and the page says so. |
| Review package | §11, local in the hackathon build | — | Downloads a local JSON file |

## Limitations

- No real basemap or parcel layer for Irqah is available in the project. The map is a schematic around one verified point.
- The engine covers «إضافة دور» and «ترميم» for an existing villa, and «بناء جديد» on vacant land, for the clauses listed in `data.js`. «توسعة» and «تغيير استخدام» show a coverage notice instead of results.
- A finding marked مستوفى is a guidance check on the visitor's own values. It is not an approval.
