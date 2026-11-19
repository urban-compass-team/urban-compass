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
- Team instructions: `CLAUDE.md`. Current five-track decision in this skill and GitHub TRACK issue bodies supersedes any obsolete four-person or optional-3D references in older docs.
- Project documentation and issue descriptions: English. User-facing Arabic explanations and RTL UI.
- Never guess the remaining time; use confirmed hackathon deadline. No background monitoring promised without a real automation.
- Keep one MVP scenario as baseline: **one primary Riyadh parcel/site, one user-proposed project/use, a small set of 3–5 official page-checked example clauses, cited uncertainty, both land selection methods, and a mandatory live 3D preview**.
- Al Olaya + hypothetical commercial building are **research candidates**, NOT an established zoning outcome. Old parcel P-03 has conflicting recorded area/block and is not automatically verified.

## 2. Exactly five selectable tracks (no people assigned)

Each participant selects one of these tracks; record their actual choice in the issue only **after** it is explicitly provided.

| Track | GitHub Issue | Core output |
| --- | --- | --- |
| **1 — Map UI and Parcel Selection** | [#11](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/11) | Map click **AND** plan + parcel number entry, one typed site/evidence flow and source-aware RTL results UI |
| **2 — Site Evidence and Guide Applicability** | [#20](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/20) | One source-backed parcel record, official guide shortlist and honest site-to-guide applicability matrix |
| **3 — Official Requirements and Rule Registry** | [#14](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/14) | 3–5 page-verified example clauses, category coverage checklist, versioned structured rule registry |
| **4 — AI Agent and Deterministic Tools** | [#16](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/16) | One tool-grounded, tested, citation-aware Arabic agent; mock fixtures before source integration |
| **5 — Interactive 3D Building Massing** | [#18](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/18) | **MANDATORY** interactive deterministic 3D from clearly labelled user/demo dimensions and validation |

**Shared gate:** [#19](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/19) is a **cross-track final integration and 2–3 minute demo checklist**, **NOT** a sixth selectable track.

**All five tracks are P0 for the demonstration.** Start work in parallel. Do not wait for real municipal data to build map/search UX, typed fixture-based agent tooling, or user-input 3D. Later integrate real source records when checked.

## 3. Mini-task discipline

Each of the five TRACK issues contains **five small, independently checkable mini-tasks**. Use its checked/unchecked boxes as the primary work breakdown; avoid one GitHub issue per checkbox.

For every mini-task, ensure:
- **Input:** exact file, type/schema or reference needed.
- **Action:** narrow change or research verification, preferably one short working session.
- **Deliverable:** file, fixture, test, PR, source log, reproducible screenshot or short demo.
- **Acceptance:** observable, tested and citation-backed where legal facts are involved.
- **Fallback:** explicit unknown/demo state when official data or access is unavailable.
- **Owner:** only assign to the team member who explicitly chose that track.

Do not create unrequested duplicate issues. Existing older task issues were superseded and closed without claiming completion; review their history only when useful.

## 4. Parallel architecture and shared contracts

Track 1 supplies UI selection and `SiteSelection / ParcelEvidence` types.
Track 2 supplies documented parcel/provenance and `ApplicabilityEvidence`.
Track 3 supplies source, version, page and `RuleRecord` plus `coverageStatus`.
Track 4 consumes these via deterministic `lookupParcel`, `findCandidateGuides`, `retrieveRules`, `checkApplicability` tools and explains the results in Arabic.
Track 5 independently supplies `GeometryInputs` + `createMassingPreview(inputs)` and visualizes user/demo constraints. It can later accept verified geometric constraints **only after** evidence checks.

**Integration contract to freeze early:** `SiteSelection`, `ParcelEvidence`, `GuideRecord`, `RuleRecord`, `ApplicabilityResult`, `Citation`, `GeometryInputs`, common statuses `verified | partial | unknown | conflicting | demo`.

Check naming and data types early; do not create separate apps or overengineered multi-agent frameworks. Contract consumers can work with explicitly marked demo fixtures while suppliers research.

## 5. Regulatory and data safety — non-negotiable

- A public PDF URL proves source availability, **not** application to a specific parcel.
- A map click identifies coordinates only unless an authorized mapping source proves parcel identity.
- User-supplied plan/parcel number is a search key, not official zoning evidence.
- Proposed commercial activity does NOT mean the site legally permits commercial use.
- Maintain separate `sourceAuthenticity`, `editionVerification`, `ruleTextVerification`, `parcelIdentityStatus`, `applicabilityStatus`, `coverageStatus`, `conflictStatus`.
- Missing official values are **unknown/null**, not filled by LLM or from typical construction practice.
- Guide overlap and legal precedence stay unresolved unless authoritative scoped evidence proves the rule.
- **Never** automatically treat cited 3–5 requirements as comprehensive. Show unreviewed categories.
- Official municipality Geoportal: manual public UI, accurate screenshot/time/source logging or expressly authorized sample ONLY. No undisclosed internal APIs, scraping, proxies/guest tokens, circumvention or bulk extraction without permission.
- **3D is mandatory, but regulation-compliance claims are forbidden without proof.** User/demo dimensions, setbacks, floors and building counts are labelled explicitly. Geometry mathematics is deterministic and validated; the LLM never invents numeric constraints.
- Do not publish entire copyrighted government PDFs or maps without confirmed rights.

## 6. Progress and coordination

When explicitly asked for status:
1. Fetch five TRACK issues + actual PRs and #19.
2. Report **completed with proof**, **in progress**, **blocked**, **next mini-task** by **track** (not person unless tracks have been chosen).
3. Identify one critical cross-track dependency and how to avoid blocking.
4. Provide a short Arabic summary and actual GitHub links.
5. Do not claim tests, merges or team activity that cannot be observed.

When asked to divide work:
- Use **exactly five** tracks above. List 5 mini-tasks per track rather than multiplying issue count.
- Do **not** assign or name participants until they self-select.
- Keep 3D and two location methods in core acceptance.
- Restrict expansion to one coherent test case; no blanket coverage claims.

When reviewing a PR:
- Compare actual diff and issue acceptance. Check failing or missing tests, Arabic RTL/UI, data correctness, uncertainty guards, citations and reuse rights.
- A human teammate must review meaningful PRs before merge.
- Do not claim tests ran unless actual logs or trustworthy CI prove them; never merge without authorization.

## 7. Definition of Done

An individual track is complete only when each required mini-task's deliverable exists, acceptance is independently verified, a reviewed PR/evidence handoff is linked, and unknowns are declared.

The hackathon MVP is complete only when [shared gate #19](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/19) demonstrates:
1. **Map click OR plan+parcel number** leading to the same site evidence flow.
2. Genuine official source references and page-cited sample requirements, with honest site applicability and **partial** coverage warning.
3. One tool-using agent response that never invents official conclusions.
4. **Interactive 3D** generated from visible explicit inputs, validated and labelled as illustrative unless backed by verified rules.
5. Successful actual tests/build, basic RTL/mobile checks, peer review and a 2–3 minute reproducible demo.

**Cut extra sites, styling sophistication, embeddings, unrelated features, and high-fidelity BIM first. Never cut basic 3D, citations, evidence honesty, both entry modes, or one end-to-end walkthrough.**

## 8. Commands

- `/urban-compass-pm status` — current live five-track GitHub status.
- `/urban-compass-pm next` — one smallest unblocked mini-task per track.
- `/urban-compass-pm review #<number>` — critical PR review and tests.
- `/urban-compass-pm scope` — prevent expansion and keep five tracks.
- `/urban-compass-pm demo` — evaluate cross-track integration gate #19.

This skill is a **delivery coordinator**, not an always-on autonomous manager and not a regulatory authority.
