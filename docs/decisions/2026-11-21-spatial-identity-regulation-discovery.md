# Urban Compass — Spatial Identity & Regulation Discovery
**Team briefing and decisions | 21 November 2026 | Design direction, not proof of implementation**

> **Core idea: "Turn coordinates into a place with a defensible urban identity."**
>
> **Approved MVP approach: Option B — demonstrate a complete, clearly labeled simulation first.**
> Do not present synthetic Riyadh zoning boundaries, invented rule values, or a generated map animation as official Saudi regulatory data.

## 1. Why we are building this

Riyadh sites can be affected by **multiple overlapping planning guides, geographic scopes, general requirements, use-specific rules, and exceptions**. Simply dropping a pin on a map or searching a PDF does not prove which legal requirements apply to a parcel.

The intended product answers:
1. **Where is the site?** Resolve a clicked coordinate or a plan/parcel-number query into a site identity, **when reliable source data exists**.
2. **Which geographic scopes may affect it?** Discover *all* intersecting or otherwise relevant coverage areas; never assume one code per neighborhood.
3. **What does the user intend to build or operate?** Ask for proposed activity/project use, then narrow *candidate* clauses without treating intended use as permission.
4. **Why does a particular rule appear?** Trace geographic evidence, rule scope/conditions, document edition, exact clause/page, and uncertainty.
5. **What are the implications?** Explain potential overlaps or conflicts without inventing legal priority. Optionally show an **illustrative 3D massing** driven by transparent constraints.

### Example user story — NOT a real regulatory finding
A prospective restaurant operator selects a point on the Riyadh basemap. A **synthetic** parcel `DEMO-P001` is found inside **two synthetic** geographic scopes A and B. The app asks for activity "restaurant", retains a general rule, retrieves candidate use-specific rules, and explains each link. Where activity permission, scope or controlling document edition is not supported, it displays **unknown**, not "permitted." One optional road-proximity rule is evaluated only if a defined road geometry and legally meaningful condition are supplied.

## 2. Architecture agreed in conversation

```mermaid
flowchart TD
  A["Map click: latitude / longitude OR plan + parcel ID"] --> B{"Can the site be resolved with valid evidence?"}
  B -->|Yes| C["Parcel/site record + geometry + provenance"]
  B -->|No or ambiguous| U["UNKNOWN / AMBIGUOUS: no invented identity"]
  C --> D["GIS: find all overlapping coverage polygons"]
  D --> E["Add general/non-spatial requirements"]
  E --> F["Ask for intended activity / project type"]
  F --> G["Rule engine: filter candidates, verify conditions, exceptions, edition and scope"]
  G --> H["Source-backed results: reasons + independent evidence statuses"]
  H --> I["Agent: explain results and unresolved questions"]
  H --> J["3D: illustrative constraints only"]
```

**Division of responsibility:**

| Component | Responsibility | Limits |
| --- | --- | --- |
| MapLibre + OpenFreeMap | Basemap, pin/selection and display | Map click provides coordinates, **not** legal parcel identity |
| GIS geometry layer (GeoJSON; optionally Turf/JSTS/PostGIS) | Point-in-polygon, polygon intersection, distances under defined units/thresholds | Geometry cannot decide legal enforceability |
| Parcel/coverage evidence store | Stable IDs, permitted geometries, coverage, sources, versions, timestamps, completeness | Missing geometry remains unknown |
| Regulation/conditions store | Rules, activities, geographic scopes, sources, clauses, editions, exceptions, link provenance | Avoid copying a PDF into every parcel record |
| Deterministic applicability logic | Candidate discovery, actual applicability checks when evidence is adequate; uncertainty and conflict candidates | Must not infer permissions or invent priority |
| AI/RAG agent | Source-grounded retrieval, explanation, questions and navigation | Not the authority for geometry, compliance or legal judgments |
| Optional Knowledge Graph | Explicit relationships between parcels, layers, documents, editions, clauses and dependencies | **Not required** for the first MVP; relational tables are enough initially |

**Technology choice:** Retain existing **Next.js + TypeScript + MapLibre GL JS + OpenFreeMap**. Start with shared typed contracts and small GeoJSON/JSON fixtures. Do **not** require Neo4j or a full PostGIS deployment just to show the first complete demo. Evaluate PostGIS if persistent geometry and spatial-query scale justify it.

## 3. The most important data rule: source truth and demo geometry are different

We explicitly agreed that some **source-checked real clauses** may be combined in a **demo scenario with synthetic geographic polygons**, but only while preserving *separate statuses*:

| Evidence item | Example state | What it does **not** establish |
| --- | --- | --- |
| Actual official clause, checked against original page and edition | `verified` *as clause text* | Applicability to a particular parcel |
| Synthetic scope polygon A or B | `demo` | Official spatial jurisdiction |
| Synthetic parcel geometry / ID | `demo` | Official parcel identity, boundaries or land use |
| Clause linked to a demo zone | `demo` applicability | A binding Riyadh planning decision |
| Genuine parcel card, but no authorized boundary/edition | `partial` / `unknown` by field | Citywide coverage, controlling edition or numeric entitlement |

No overall result can become `verified` merely because its PDF clause is verified. Every result needs separate evidence for **identity, geometry/coverage, source edition, clause text, conditions, and applicability**. We retain existing `verified | partial | unknown | conflicting | demo` labels and surface the unresolved component.

**Failure behavior to demonstrate:** click outside fixture data → `unknown` / "not covered by our dataset", **not** "no regulations"; overlapping/ambiguous parcels → `ambiguous`; prose-only guide scope → candidate with unknown geographic applicability rather than an invented official polygon.

## 4. Spatial context beyond polygons: a candidate, not a promised feature

A site may have relations to a **road, wadi, protected area, frontage or special district**. This could matter *only* if the source rule actually defines how that relation changes applicability.

- GIS can measure distance or intersect official buffers **if authorized geometries and thresholds exist**.
- `NEAR` does **not** equal `FRONTS_ON`, and neither proves being inside a statutory wadi protection zone.
- Ask the user about nearby features only to resolve missing context; user answers are **unverified inputs**, not legal facts.
- Add proximity relations to the data model only when a real use case and source-backed rule require them.

## 5. Knowledge Graph decision

The team asked whether every regulation/PDF should be converted into a graph. **Decision: No, not for MVP.**

A graph can be a good representation of relationships such as `Parcel → intersects → CoverageArea`, `Clause → belongs_to → Edition`, `Clause → references/excepts → Clause`, and `Clause → supported_by → Source`. But those same relationships can initially be modeled with relational tables / foreign keys and tested with deterministic queries.

**Revisit graph storage** only if cross-document dependencies, version impact analysis, exception chains, or relationship queries become complex enough to demonstrate a concrete advantage. GIS remains the authority for geometry calculations, and source evidence remains the authority for what a rule says.

## 6. Regulatory authority updates — long-term possibility, not MVP capability

A regulatory body might publish an amended guide. The future system could detect a new edition **only with a legitimate integration or permitted update feed**, compare changed clauses, calculate which *candidate* geographic scopes/sites might be affected, and queue changed interpretations for **human review** before publishing new outcomes.

Store **document IDs and editions once**, link them to coverage and rules, and preserve historical versions. **Do not generate a different PDF per parcel**, and never silently replace applicable rules without verifying effective date, geographic scope, conditions and authority.

We have **not established** that Riyadh regulatory bodies expose permissioned change feeds or usable GIS APIs. Avoid suggesting these integrations are already live.

## 7. Real data vs synthetic demo — current strategy

**Primary judged demo (Option B):** one reproducible, artificial parcel on a Riyadh basemap; two or more overlapping **synthetic** scopes; a small sourced/illustrative ruleset with source and scope clearly distinguished; user activity selection; at least one rule-condition change; uncertainty states; agent explanation; interactive 3D. Every synthetic legal/geometry result is visually labeled **DEMO** in map, report, agent and 3D.

**Secondary real-evidence lane (only if useful):** the repository documents municipal parcel-card observations for Irqah plan 3164, parcel 193, block 47, parcel code 318872, including recorded residential classification and a guide-family label in [PR #28](https://github.com/KhaledWaleedAlkamel/urban-compass/pull/28). This does **not** prove authorized parcel geometry, frontage, controlling guide edition or enforceable numeric limits. Keep it separate from the synthetic scenario.

**Illustrative video/images:** generated visual storytelling may show colorful zones over Riyadh, but its boundaries **must never be used as GIS evidence**.

## 8. Who identifies the site and who benefits?

- **Official data-owning bodies** establish parcel records and the geographic extent of regulations under their actual mandates; we must verify the specific authoritative sources and reuse rights, rather than assume one body defines all boundaries.
- **Urban Compass** performs supported lookup, intersection, rule selection and source citation. The AI does **not** issue official parcel identities or approve land uses.
- Potential user groups: **architects and planning consultants** (evaluate candidate rules and sources), **landowners/investors** (early screening, clearly non-binding), and **municipal/regulatory reviewers** (evidence comparison, possible future update-impact workflows). These are **proposed personas**, not validated stakeholder interviews.

## 9. Team ownership and links

Keep the existing **five tracks**, not a sixth one:

| Responsibility | GitHub |
| --- | --- |
| Track 1 — Map, point or plan+parcel search, UI | [#11](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/11) |
| Track 2 — Parcel evidence, coverage-area data, legal applicability provenance | [#20](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/20) |
| **P0 CRITICAL Spatial Identity research spike** (within Track 2) — AI-assisted example, data audit, unknowns | [#43](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/43) |
| Track 3 — Source-checked clauses, editions, relationships, geometry handoff | [#14](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/14) |
| Track 4 — Contracts, deterministic matching, grounded agent | [#16](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/16) |
| Track 5 — Interactive 3D massing, with constraints labeled | [#18](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/18) |
| Shared integration acceptance | [#19](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/19) |

**Track 3 status note (checked 21 Nov):** #14 was reopened because T3.1–T3.7 are checked complete but [PR #24](https://github.com/KhaledWaleedAlkamel/urban-compass/pull/24) and [PR #37](https://github.com/KhaledWaleedAlkamel/urban-compass/pull/37) were still **draft/unmerged** when inspected. T3.8 requires review, contract reconciliation, tests and visibility on `main`. Do not equate checked tasks with integrated functionality.

## 10. Next action / decision gate

1. **Track 2 / #43 (P0):** produce the synthetic point → parcel → 2 scopes → activity → candidate clauses walkthrough, plus a concrete data availability/licensing audit and 3 failure cases.
2. **Tracks 1 and 4:** agree typed inputs/outputs; render all matching scopes and independent uncertainty states, not a single arbitrarily chosen guide.
3. **Track 3:** reconcile clause and edition data with the shared contracts; provide source-linked examples *without* claiming site applicability.
4. **Track 5:** accept only explicit demo constraints or fully evidenced numeric constraints; show illustration vs compliance clearly.
5. **Whole team / #19:** integrate and demonstrate the complete flow on `main`; test unknown coordinate, overlapping scopes, changed activity/condition, citations, 3D, and CI/build/browser behavior. No "done" status until end-to-end review passes.

### Open decisions / blockers
- Can we obtain **licensed/authorized polygon boundaries** and a stable official parcel lookup for Riyadh?
- Are there **authoritative coverage maps or parcel-to-guide records** for each chosen regulation, not just PDFs containing text?
- Where do source **versions, effective dates, exceptions and precedence** come from?
- Which proposed business-use classifications are official, and how are exceptions represented?
- What specific rule, if any, makes road/wadi proximity legally relevant?
- Which government sites support permitted change detection? (This is future scope.)
- Does a graph database materially improve a tested real query? (Default: no.)

---
**Document discipline:** This file records **team design decisions, assumptions and verification needs**; it is not an audit of a finished implementation. Update evidence only after checking actual source files, branch state, approvals and end-to-end tests. For chronological discussion notes, see [Session & Decision Log](../SESSION_AND_DECISION_LOG.md).
