# Urban Compass — Session & Decision Log

> Living record for team continuity. Update this file after major decisions, research, or implementation checkpoints.
> **Status:** Design discussion and preliminary external-repository review; not a verified implementation report.

## 2026-11-21 — Reuse research and simulation-first direction

### Product goal

**Turn coordinates into a site with a meaningful urban identity.**

Starting with a map click or plan/parcel identifiers, the intended system should resolve (when evidence exists) the parcel/site identity, intersect all potentially applicable geographic planning layers, identify relevant planning guides and rules, surface overlapping and conflicting provisions, cite sources, and visualize the implications in an optional 3D massing simulation.

A parcel can be affected by **multiple** guides and regulations simultaneously. Never collapse it into a single district-level rule by assumption.

### Active strategy — Option B

**Build an integrated, demonstrable simulation first.** Use an explicitly labeled, limited demonstration dataset for a small number of sites while the team verifies source availability and legal access. Replace sample/assumed values with official, attributable data over time.

All outcomes must carry an evidence status: `VERIFIED`, `PARTIAL`, `UNKNOWN`, `CONFLICTING`, or `DEMO`. Never present demo values or speculative rules as officially compliant.

### Reference open-source projects to investigate

| Project | Repository | What to learn | Assessment still needed |
| --- | --- | --- | --- |
| NYC Planning ZoLa | https://github.com/NYCPlanning/labs-zola | Parcel/site identity, map layers, zoning spatial lookup; New York's BBL model is conceptually analogous to a stable site ID | Source/data APIs, current implementation, license, maintainability, feasibility for Riyadh |
| PlanX | https://github.com/theopensystemslab/planx-new | Planning-service workflows, rules and user decision paths | Licensing, project applicability, operational complexity |
| UPZone | https://github.com/ssajedi/upzone | Natural-language zoning extraction and 3D massing; reportedly uses Rhino/Grasshopper/ShapeDiver | Validate repo contents, running demo, outputs and dependency costs; likely learn concept rather than integrate entire stack |
| 3D Land-use Planning research | https://github.com/mie-lab/3d-landuse-planning | Structured spatial rule knowledge / ontology patterns and 3D planning research | Confirm technical claims, code usability, licensing and effort |
| NYC Land Use Lookup | https://github.com/NYCPlanning/land-use-lookup | Spatial query and land-use classification lookup | Check source, coverage and compatibility |

**Important:** The comparisons above are *research leads*, not proof that these repositories were cloned, run, integrated, or fully audited. Do not copy code without checking its license and provenance.

### Technical direction

- Keep the current application direction: **Next.js + TypeScript, MapLibre GL JS, OpenFreeMap**.
- Proposed geospatial data representation: stable `parcel_id` plus parcel boundary GeoJSON and evidence/provenance metadata.
- Candidate spatial rules workflow: point-to-parcel lookup → parcel geometry → intersection with all regulation layers → applicable rule set → conflict identification → cited explanation → optional procedural 3D.
- Keep deterministic geometry and compliance calculations separate from probabilistic LLM extraction or interpretation. An agent can orchestrate tools and explain evidence; it should not silently invent geometry or rule values.
- Public Riyadh Geoportal is for source exploration; no assumed right to scrape internal ArcGIS services or undocumented APIs.
- The 3D view is an **illustrative massing demo**, not an approval or official compliance result.

### Proposed proof of concept — not yet implemented

1. Select one clearly identified **demo** parcel, with a synthetic/staged `parcel_id` and defined GeoJSON polygon unless official parcel data can be licensed and verified.
2. Map its spatial identity and intersect multiple regulations / sample overlays.
3. Retrieve all applicable example rules with provenance and evidence labels.
4. Display compatible, overlapping and conflicting rules distinctly; explicitly flag unresolved authority decisions.
5. Generate interactive 3D massing from user inputs and test setback and envelope constraints, without claiming official compliance.
6. Run checks/tests and document each proven vs. unproven assumption.

A prior discussion mentioned a test parcel in Irqah (plan 3164, parcel 193, block 47); **these identifiers and their geometry/regulatory linkage have not been independently verified**. Do not treat them as official demo input without validation.

### Outstanding technical feasibility checklist

- [ ] Inspect actual code, dependency graph, test coverage and license of reference repositories.
- [ ] Run (at least) the most promising repo and evaluate the output rather than assuming capability from the README.
- [ ] Determine usable, permitted Riyadh spatial/parcel data sources and rule provenance.
- [ ] Implement the smallest end-to-end parcel-to-rule-to-3D demo.
- [ ] Validate with a planning/regulations specialist before any non-demo compliance claim.

### Existing milestone recalled from earlier discussion

- `TASK-001` previously reported as completed: Riyadh map renders, map-click reveals coordinates and an unverified-data notice; lint/typecheck/tests/build reportedly passed. Re-check repo state before treating this as newly verified.

### Next discussion entry

Append new decisions with the date, what was actually tested, and links to code/evidence. Separate *decision*, *hypothesis*, and *verified result*.


## 2026-11-21 — Spatial identity, layers, activity filtering and architecture decisions (team brief)

**Canonical team-facing summary:** [Spatial Identity & Regulation Discovery](decisions/2026-11-21-spatial-identity-regulation-discovery.md).

- **Spatial identity is evidence-backed:** a map click yields coordinates; official parcel ID, legal boundary, land-use and geographic applicability require authoritative source records or authorized geometry.
- **Multiple geographic layers may overlap one parcel.** Do not infer one planning system per district. General/non-spatial regulations remain candidates even without polygon coverage.
- **Two-stage discovery:** resolve site / spatial layers first, then ask for intended activity and filter candidate clauses. Activity is user intent, **not** proof of permission. Check conditions, exceptions, source edition and effective date separately.
- **Proposed enrichment:** road/wadi proximity and frontage only if data and rule definitions support it; a user answer does not become verified evidence.
- **MVP data approach:** combine an explicitly synthetic parcel and 2+ synthetic coverage polygons with properly identified demo/real clause references, **never conflating verified document text with verified site applicability**.
- **Knowledge Graph:** optional and deferred. Use typed records / relational links with GIS geometry operations and deterministic rule checks first. PDFs remain original reference sources.
- **Future change handling:** officials may publish newer guide editions, but automatic ingestion depends on licensed APIs/feeds and human verification. Not part of the demonstrated MVP.
- **Team priorities:** P0 Spatial Identity [#43](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/43) under Track 2 [#20](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/20); Track 3 [#14](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/14) reopened for T3.8 integration verification; full end-to-end acceptance remains [#19](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/19).

**Status of this entry:** conversation decisions recorded in GitHub; feature integration and official data access remain unverified until tested. See team brief for detailed data-flow diagram, ownership, constraints and acceptance checks.

## 2026-11-26 — Database, area-scoped RAG and soft-coded platform (PROPOSED)

**Record:** [Database, Area-Scoped RAG & Soft-Coded Platform](decisions/2026-11-26-database-rag-softcoded-platform.md). Status: proposed, awaiting approval from every track.

- **SQL, not NoSQL:** one PostgreSQL with PostGIS (spatial) and pgvector (retrieval). The graph database stays deferred.
- **Soft-coded:** areas, documents, clauses, conditions, activities and tunables become data and validated config. Status rules, "AI never verifies", "demo never promoted" and "no precedence by date" stay in code on purpose.
- **Area-scoped RAG:** deterministic spatial candidates first, retrieval only inside them, citation post-check after generation.
- **Rights:** document text only in an internal index until reuse permission is confirmed; the public surface stays citations and links.
- **Explicitly amends:** the TASK-002 "no database" non-goal, CLAUDE.md §4 GeoJSON/AI-ordering wording, and the 21 Nov "no PostGIS for the first demo" note (now justified). CLAUDE.md is not edited until approval.
