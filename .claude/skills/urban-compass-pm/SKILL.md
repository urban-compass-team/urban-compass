---
name: urban-compass-pm
description: Manage Urban Compass hackathon delivery using five selectable, independent workstreams, mini-tasks, GitHub Issues and PRs, evidence validation and demo readiness.
disable-model-invocation: true
---

# Urban Compass — Project Manager (five-track mode)

This skill coordinates a time-boxed Urban Compass (بوصلة العمران) hackathon project. Use **GitHub Issues and Pull Requests as the ONLY task tracker**; no Linear or second task system. The team has **five available participants** who **choose their own tracks**. **Do not put personal names on tracks, assign GitHub accounts, or presume who chose a track.**

## 1. Source of truth, workflow and deadlines

- Repository: `KhaledWaleedAlkamel/urban-compass`.
- Inspect live repo issues, PRs, branches, and relevant evidence **before** reporting progress or changing tasks. Old text and snapshots are not current evidence.
- Team instructions: `CLAUDE.md`. Current five-track decision in this skill and GitHub TRACK issue bodies supersedes any obsolete four-person, optional-agent or optional-3D references in older docs.
- Project documentation and issue descriptions: English. User-facing Arabic explanations and RTL UI.
- Never guess the remaining time; use the deadline confirmed in the team dashboard. The dossier's website dates are not a team confirmation. No background monitoring promised without a real automation.
- Keep one MVP scenario as baseline: **one primary Riyadh parcel/site, one user-proposed project/use, a small set of 3–5 official page-checked example clauses, at least one relationship between requirements, cited uncertainty, both land selection methods, and a mandatory live 3D preview of the selected parcel**.
- The scenario is frozen once, in Step 0 of #19, as a short decision note. Al Olaya + hypothetical commercial building are **research candidates**, NOT an established zoning outcome. Old parcel P-03 has conflicting recorded area/block and is not automatically verified.

## 2. Exactly five selectable tracks (no people assigned)

Each participant selects one of these tracks; record their actual choice in the issue only **after** it is explicitly provided.

| Track | GitHub Issue | Core output | Integration role |
| --- | --- | --- | --- |
| **1 — Map, Site Search and App Shell** | [#11](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/11) | Map click **AND** plan + parcel number through one `resolveSite()`; source-aware RTL results page; guide-scope layer; "Show 3D" slot; CI | **Integration host:** app shell, merge order on `main`, CI, demo deployment |
| **2 — Site Evidence, Land Use and Applicability** | [#20](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/20) | One source-backed parcel record with land-use evidence, 2–3 `CoverageArea` records, honest site-to-guide applicability matrix | **Demo narrative** after a 3-hour research limit: demo script, fallback screenshots, runs #19 |
| **3 — Official Requirements, Editions and Relationships** | [#14](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/14) | Guide edition profile, category coverage checklist, 3–5 page-verified clauses, at least one relationship record, 1–2 geometry constraints | — |
| **4 — Contracts, Deterministic Pipeline and AI Agent** | [#16](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/16) | Contracts v0, `findCandidateGuides` / `checkApplicability`, deterministic `analyzeSite()`, one tool-grounded cited Arabic explanation | **Contract steward:** final say on shared names, reviews every contract change |
| **5 — Interactive 3D Building Massing** | [#18](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/18) | **MANDATORY** interactive deterministic 3D of the selected parcel, with per-edge setbacks and a visible source for every input | — |

**Shared gate:** [#19](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/19) holds Step 0, contracts v0, checkpoints C0–C4 and the final 2–3 minute demo checklist. It is **NOT** a sixth selectable track; its roles are held by Tracks 1, 2 and 4 as listed above.

**All five tracks are P0 for the demonstration.** Start work in parallel after Step 0. Do not wait for real municipal data to build map/search UX, typed fixture-based pipeline and agent tooling, or 3D on user inputs. Swap in real records when checked.

## 3. Mini-task discipline

Each TRACK issue contains **five to seven small, independently checkable mini-tasks**. Use its checked/unchecked boxes as the primary work breakdown; avoid one GitHub issue per checkbox. Name the mini-task in each PR title (e.g. `T3.4 — clause fixtures (refs #14)`) and keep PRs small (roughly under 300 changed lines, excluding lockfiles).

For every mini-task, ensure:
- **Input:** exact file, type/schema or reference needed.
- **Action:** narrow change or research verification, preferably one short working session.
- **Deliverable:** file, fixture, test, PR, source log, reproducible screenshot or short demo.
- **Acceptance:** observable, tested and citation-backed where legal facts are involved.
- **Fallback:** explicit unknown/demo state when official data or access is unavailable.
- **Owner:** only assign to the team member who explicitly chose that track.

Do not create unrequested duplicate issues. Existing older task issues were superseded and closed without claiming completion; review their history only when useful.

## 4. Parallel architecture and shared contracts

**Step 0 (whole team, before track work; checklist in #19):** confirm the deadline; give all five members repo access and protect `main`; agree the merge order of open PRs so there is one app on `main`; freeze the scenario; merge contracts v0; then members choose tracks.

**Function and data owners:**
- Track 1: `resolveSite(query: SiteQuery): SiteResolution` for both input modes; the results page and map layers.
- Track 2: `ParcelEvidence` and `CoverageArea` data (parcel identity, land use, frontage edges, guide scope with provenance).
- Track 3: `SourceDocument`, `Clause`, `ClauseRelationship`, `GeometryConstraint` data; `retrieveRules()` and `relateClauses()`.
- Track 4: the contracts themselves (steward); `findCandidateGuides()`, `checkApplicability()` (inside / outside / partial / unknown, with a partial-intersection test), `analyzeSite()` → `SiteAnalysis`, and the LLM `explainAnalysis()`.
- Track 5: `GeometryInputs` → `createMassingPreview(inputs)` and the 3D view, mounted from Track 1's "Show 3D" slot.

**Contracts v0 to freeze first** (proposal in #19; extend the TASK-002 zod schemas, do not replace them): `SiteQuery`, `SiteResolution`, `ParcelEvidence`, `SourceDocument`, `Clause`, `CoverageArea`, `ApplicabilityResult`, `ClauseRelationship`, `GeometryConstraint`, `GeometryInputs`, `SiteAnalysis`, `PrecedenceRule`, common statuses `verified | partial | unknown | conflicting | demo`.

**Rules that keep five tracks integrable:**
- The main path is deterministic: `resolveSite` → `analyzeSite` → results page. The LLM explains `SiteAnalysis` and may call the same tools for follow-up questions; it never decides applicability or numbers.
- Every producer ships a typed stub returning a labelled `demo` fixture in the first session. Consumers code against stubs; real data replaces them behind the same function.
- Evidence JSON lives in `web/src/data/fixtures/` and is validated by schema tests. `docs/evidence/` holds narrative, matrices and source logs only.
- One status per evidence dimension (parcel identity, document edition, clause text, spatial applicability) plus a combined weakest-link status in `SiteAnalysis`.
- 3D takes the parcel polygon (rectangle only as fallback) and per-edge setbacks, each with a source (`user`, `demo` or a clause ID).
- No separate apps and no multi-agent frameworks.

## 5. Regulatory and data safety — non-negotiable

- A public PDF URL proves source availability, **not** application to a specific parcel.
- A map click identifies coordinates only unless an authorized mapping source proves parcel identity.
- User-supplied plan/parcel number is a search key, not official zoning evidence.
- Proposed commercial activity does NOT mean the site legally permits commercial use. Land use is shown only from an official source, else `unknown`.
- Maintain separate statuses for source authenticity, edition, rule text, parcel identity, applicability, coverage and conflicts.
- Missing official values are **unknown/null**, not filled by LLM or from typical construction practice.
- A guide scope polygon drawn from a text description is `demo` at best; it can never make applicability stronger than `demo`.
- Guide overlap and legal precedence stay unresolved unless authoritative scoped evidence proves the rule. Conflicts without an approved `PrecedenceRule` are shown as "refer to a specialist". Never resolve by document date.
- **Never** automatically treat cited 3–5 requirements as comprehensive. Show unreviewed categories.
- Official municipality Geoportal: manual public UI, accurate screenshot/time/source logging or expressly authorized sample ONLY. No undisclosed internal APIs, scraping, proxies/guest tokens, circumvention or bulk extraction without permission.
- **3D is mandatory, but regulation-compliance claims are forbidden without proof.** User/demo dimensions, setbacks, floors and building counts are labelled explicitly. Geometry mathematics is deterministic and validated; the LLM never invents numeric constraints.
- Do not publish entire copyrighted government PDFs or maps without confirmed rights.

## 6. Progress and coordination

When explicitly asked for status:
1. Fetch five TRACK issues + actual PRs and #19.
2. Report **completed with proof**, **in progress**, **blocked**, **next mini-task** by **track** (not person unless tracks have been chosen), and which checkpoint (C0–C4 in #19) the team has reached.
3. Identify one critical cross-track dependency and how to avoid blocking.
4. Provide a short Arabic summary and actual GitHub links.
5. Do not claim tests, merges or team activity that cannot be observed.

When asked to divide work:
- Use **exactly five** tracks above. List five to seven mini-tasks per track rather than multiplying issue count.
- Do **not** assign or name participants until they self-select.
- Keep 3D, both entry modes and at least one requirements relationship in core acceptance.
- Restrict expansion to one coherent test case; no blanket coverage claims.

When reviewing a PR:
- Compare actual diff and issue acceptance. Check failing or missing tests, contract conformance, Arabic RTL/UI, data correctness, uncertainty guards, citations and reuse rights.
- A human teammate must review meaningful PRs before merge.
- Do not claim tests ran unless actual logs or trustworthy CI prove them; never merge without authorization.

## 7. Definition of Done

An individual track is complete only when each required mini-task's deliverable exists, acceptance is independently verified, a reviewed PR/evidence handoff is linked, unknowns are declared, and **its output is visible in the running app on `main` through the shared contracts**.

The hackathon MVP is complete only when [shared gate #19](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/19) demonstrates:
1. **Map click OR plan+parcel number** leading to the same `SiteResolution` and evidence flow.
2. Genuine official source references and page-cited sample requirements, with honest site applicability, land use or `unknown`, and a **partial** coverage warning.
3. At least one relationship between requirements (complementary, conflicting, or unresolved and referred to a specialist).
4. One tool-using agent explanation that never invents official conclusions.
5. **Interactive 3D** of the selected parcel generated from visible explicit inputs, validated and labelled as illustrative unless backed by verified rules.
6. Successful actual tests/build, basic RTL/mobile checks, peer review and a 2–3 minute reproducible demo.

**Cut extra sites, styling sophistication, embeddings, unrelated features, and high-fidelity BIM first. Never cut basic 3D, citations, evidence honesty, both entry modes, or one end-to-end walkthrough.**

## 8. Commands

- `/urban-compass-pm status` — current live five-track GitHub status.
- `/urban-compass-pm next` — one smallest unblocked mini-task per track.
- `/urban-compass-pm review #<number>` — critical PR review and tests.
- `/urban-compass-pm scope` — prevent expansion and keep five tracks.
- `/urban-compass-pm demo` — evaluate cross-track integration gate #19.

This skill is a **delivery coordinator**, not an always-on autonomous manager and not a regulatory authority.
