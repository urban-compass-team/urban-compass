# Preparing for the Next Stage — Urban Compass

**Project:** Urban Compass (بوصلة العمران) / Agentic X
**Document type:** Final-stage preparation and team execution checklist
**Last reviewed:** 24 November 2026
**Status:** Preparation plan — **not** a certification that the demo is ready or that official regulatory coverage is implemented
**Repository:** [KhaledWaleedAlkamel/urban-compass](https://github.com/KhaledWaleedAlkamel/urban-compass) (currently private)

## 1. Our objective

Move from parallel feature work and architectural discussion to a **single, reliable, demonstrable and easily judged project**.

**One-sentence value proposition:** Turn a map coordinate into an evidence-backed site context, discover overlapping planning scopes and potentially relevant requirements, explain the sources and uncertainty, and optionally illustrate constraints in 3D.

Our current agreed strategy is **Option B: integrated, explicitly labeled simulation first**. We do not need citywide official parcel geometries to prove the end-to-end product concept. We **must** visibly distinguish demonstration fixtures from authoritative records throughout the experience.

### What a judge should understand in the first minute

1. **Problem:** A single Riyadh site may be affected by several overlapping planning guides and requirements, published across multiple sources and revisions.
2. **Approach:** Urban Compass resolves a site's identity when evidence supports it, finds all candidate geographic scopes and non-spatial rules, filters by proposed activity and conditions, and explains its result.
3. **Proof:** A clickable demo shows a reproducible, end-to-end flow, not only a promotional video or static mockups.
4. **Honesty:** Synthetic layers, invented boundaries and numeric examples are labeled **DEMO — illustrative, not official Riyadh rules**.

## 2. Scope and anti-scope

### Must demonstrate (P0)

- [ ] One **synthetic parcel** selected by clicking on the Riyadh basemap, initially receiving only latitude and longitude.
- [ ] The *same parcel* found via plan/parcel identifier search (synthetic identifiers are visibly marked).
- [ ] **At least two overlapping synthetic geographic regulatory coverage layers**, plus a general/non-spatial requirement or use-specific candidate where applicable.
- [ ] Proposed activity selection (for example, restaurant versus office); deterministic filtering changes the candidate rule explanation **without implying that the use is allowed**.
- [ ] A traceable result card: source/document reference, edition/status, rule condition, layer/parcel relationship, and **why this rule appeared**.
- [ ] At least one deliberately **ambiguous/unknown** input and one rule-condition toggle. Missing GIS data must never be interpreted as proof that no regulation applies.
- [ ] A usable **interactive 3D massing example** driven by the same synthetic parcel and explicitly identified demo geometry constraints. Invalid setbacks or excessive massing should be visibly identified.
- [ ] The agent explains the evidence and unknowns but does not fabricate spatial data, legal clauses, effective editions or compliance decisions.
- [ ] One repeatable end-to-end walkthrough on the integrated `main` branch, with lint, typecheck, tests, build and browser smoke-test evidence.

### Not required for the final-stage prototype

- Exhaustive citywide zoning or legal compliance coverage.
- Scraping undocumented GIS services or bypassing permitted use restrictions.
- Automatically approving land use or guaranteeing building permits.
- A mandatory Knowledge Graph, Neo4j deployment or multi-agent architecture.
- Full-scale integration with municipal/royal commission data sources before rights, API availability and source authority are verified.
- Converting marketing videos into evidence for official regulatory boundaries.

## 3. Current repository status — checked 24 November 2026

These are **GitHub issue/PR states**, not a claim that all checked features work in the deployed app.

| Workstream | Reference | Observed status | What must be proven next |
| --- | --- | --- | --- |
| Track 1 — Map, Site Search & App Shell | [Issue #11](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/11) | Open | Both input modes, states and responsive end-to-end UI on `main` |
| Track 2 — Site Evidence, Land Use & Applicability | [Issue #20](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/20) | Open | Source-permitted geometry/identity audit and demo coverage fixtures |
| P0 Spatial Identity research | [Issue #43](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/43) | Open | Point → supported parcel → overlapping scopes → activity-filtered candidate rules, with source/permission gaps |
| Track 3 — Official Requirements, Editions & Relationships | [Issue #14](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/14) | Open; integration pending | Review contracts and source editions; verify data on `main` |
| Track 4 — Contracts, Deterministic Pipeline & AI Agent | [Issue #16](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/16) | Open | Deterministic multi-match pipeline, independent evidence states, agent groundedness |
| Track 5 — Interactive 3D Building Massing | [Issue #18](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/18) | Open; issue describes in-progress work | Integrated same-site 3D with labelled setbacks and failure feedback |
| Shared end-to-end acceptance | [Issue #19](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/19) | Open | Fully integrated browser demonstration and evidence |

**Relevant PR review:** [#24](https://github.com/KhaledWaleedAlkamel/urban-compass/pull/24), [#28](https://github.com/KhaledWaleedAlkamel/urban-compass/pull/28), and [#37](https://github.com/KhaledWaleedAlkamel/urban-compass/pull/37) are **open draft, unmerged** at the time checked. Do not infer these features are in `main`. [CI PR #40](https://github.com/KhaledWaleedAlkamel/urban-compass/pull/40) is **merged**, but the latest integrated build and walkthrough still need to be checked at final review.

**Real-evidence sidebar (optional, not the demo foundation):** Work around Irqah plan 3164 / parcel 193 is documented in PR #28. Treat reported parcel-card observations as a specific evidence case, not proof of official polygon access, controlling guide edition, frontage, or citywide generalization. Never silently mix this case with synthetic parcel rules.

## 4. Team handoffs — preserve the existing five tracks

| Track | Primary final-stage handoff | Depends on |
| --- | --- | --- |
| **1 — UI** | Single entry point: map click and ID search → selected site → regulation cards → 3D → source/evidence view; clear DEMO/UNKNOWN styling and mobile fallback | Typed contracts from 4; fixtures from 2/3; component from 5 |
| **2 — Spatial identity** | Synthetic parcel GeoJSON and two overlapping coverage features; permission/source audit; `resolved/ambiguous/unknown` evidence examples | Shared contract from 4 |
| **3 — Regulation evidence** | Small, versioned and source-aware rule fixture; real citation only when verified; explicit demo numeric values; clause applicability remains independently evidenced | Coverage proof from 2; contract from 4 |
| **4 — Pipeline + Agent** | Typed `resolveSite`, layer discovery, conditions filter, candidate rule/exception checks, no-data handling, source-grounded explanation | Tracks 2/3; UI integration with 1 |
| **5 — 3D** | Responsive illustrative massing tied to the selected demo parcel; constraints, geometry validation and clear model limitations | Geometry from 2; rule constraints from 3/4 |

**Ownership note:** Issues use “choose an owner” wording in several tracks. Do not invent assignments. Record the actual responsible teammate and a backup in the respective issues before final integration.

## 5. Demo flow: one script every team member can repeat

1. **Start:** Show the problem in one sentence: overlapping, changing and geographically scoped requirements are hard to trace.
2. **Select:** Click a clearly marked **DEMO** site on the Riyadh map. Show that the incoming input is just `{lat, lon}`.
3. **Resolve:** Convert the point into `DEMO-P001` using a synthetic polygon fixture. Show the source of the synthetic identity.
4. **Discover:** Reveal two overlapping simulated planning scopes, simultaneously; show that neither is an official Riyadh boundary.
5. **Filter:** Select a proposed activity. Explain why certain candidate clauses appear and why activity selection does **not** establish permission.
6. **Explain:** Display rule/reference, any edition evidence, geographic condition, and uncertainty separately; explain a potential conflict as **unresolved**, not adjudicated.
7. **Visualize:** Render the same site in interactive 3D; change one demo setback or floor input and show a deterministic outcome.
8. **Fail safely:** Click an unsupported site or force ambiguous parcel coverage. Result: `UNKNOWN` or `AMBIGUOUS`, **never** a fictional parcel or “no regulations.”
9. **Fallback:** If live demo fails, switch immediately to a recorded **real product walkthrough**. Do not substitute cinematic marketing shots for evidence of implemented features.

## 6. Technical quality gates

### P0 — Release-blocking checks

- [ ] Code review is complete; required PRs merged safely, or remaining blockers are named.
- [ ] TypeScript typecheck, lint, automated tests and production build pass on the **actual chosen demo commit**.
- [ ] The demo is accessible without team-only credentials, or judges receive valid documented access.
- [ ] Test in a clean/incognito browser and from a second device; check Arabic RTL, main mobile layout and map loading.
- [ ] A click outside fixture coverage shows insufficient data, rather than a false legal claim.
- [ ] All labels persist through map, rule cards, agent messages and 3D.
- [ ] Activity and condition changes produce consistent, repeatable results; do not rely on an LLM to calculate legal setbacks.
- [ ] Sources and links open; referenced PDFs and page numbers are accurate where claimed.
- [ ] No leaked credentials, tokens, secrets, private customer data or unauthorized third-party geodata in repo or public submission.
- [ ] Demo remains usable with a prepared fallback if video/audio/network services fail.

### P1 — Nice to have *after* P0

- [ ] Better transitions and a polished opening visual for the GIS overlays.
- [ ] Real-source evidence sidebar with independently checked provenance.
- [ ] Shareable read-only site analysis summary.
- [ ] More than one plot/configuration and polished 3D controls.
- [ ] Instrumented usage/trace events for judging and debugging.

**Freeze rule:** Close P0 failures before adding a new architectural framework, more regulations or animation effects. A small working, auditable system outranks a broader non-functional prototype.

## 7. Submission and first-impression design

**Goal:** The reviewer understands the product and opens the proof within the **first 60 seconds**. More files do not automatically mean a better submission.

Preferred bundle, **only if the competition platform permits multiple files**:

| Order | Asset | Purpose |
| --- | --- | --- |
| 01 | `START_HERE.html` or a hosted landing page | One-screen product story, **Live Demo** link, **Watch Walkthrough**, **Read Pitch**, and a DEMO/official-data disclaimer |
| 02 | `Pitch_Deck.pdf` | 8 concise slides: title, problem, scope overlap, solution, pipeline, evidence/AI, live demonstration, impact/next steps |
| 03 | `Real_Demo_Walkthrough.mp4` | Screen capture of **actual app behavior**, including at least one uncertainty path |
| 04 | `Product_Story.mp4` | Optional promotional film: problem → spatial layers → activity-based results → illustrative 3D |
| 05 | `DEMO_LINK.md` | Live URL, access requirements, sample input/steps, backup link and support contact (only verified URLs) |
| 06 | `TECHNICAL_README.md` | Architecture, sources, data licenses, supported features, limitations and link to the private GitHub repo (judge access required) |

**Important:** A local HTML file may be blocked, display inconsistently, or lose external assets when extracted. Prefer a hosted page if allowed; also ensure the PDF is a fully navigable fallback with working links. Verify the competition platform's actual format/size/URL rules before packaging. No official submission-format constraint is asserted in this document.

**GitHub access:** The repo is currently **private**. For technical judging, provide explicit reviewer access or an approved alternate evidence package. Do not make the repository public simply to simplify the submission without reviewing source/data rights.

**Marketing assets already placed in repo:** [Marketing folder — الملف التسويقي](https://github.com/KhaledWaleedAlkamel/urban-compass/tree/main/%D8%A7%D9%84%D9%85%D9%84%D9%81%20%D8%A7%D9%84%D8%AA%D8%B3%D9%88%D9%8A%D9%82%D9%8A) contains an illustrative spatial-layer preview. It is **not** equivalent to a real app walkthrough or an official map.

## 8. Pitch and storytelling: recommended judge journey

1. **Opening (one sentence):** “A location in Riyadh can belong to more than one planning scope.”
2. **Pain:** Sources are fragmented, revised and geographically conditional; manual checking is slow and error-prone.
3. **Product distinction:** **Coordinates → site identity with provenance → multi-layer discovery → activity-conditioned candidate rules → cited explanation → illustrative 3D**.
4. **Live proof:** Show the integrated synthetic scenario and why two different regulations were considered.
5. **Trust demonstration:** Show a missing-data outcome and a provenance label, not only the “happy path”.
6. **Limitations:** State what is simulated and what requires authorized official parcel/coverage data.
7. **Value and future:** Faster early-stage understanding for designers/investors; future official integrations and impact-of-update analysis subject to authorization.

### Suggested slide outline (8 slides)

1. Title and promise
2. User pain and fragmented regulations
3. Overlapping spatial zones
4. End-to-end product journey
5. Architecture: GIS + deterministic rules + source-grounded AI (Knowledge Graph optional)
6. Live demo: activity filter, evidence, 3D, unknown case
7. Value and user personas; no fabricated impact percentages
8. Readiness, transparency and roadmap for authoritative deployment

## 9. Reviewers' questions we must be able to answer

- Who issues an official parcel identity? **The authoritative data owner**, not our LLM.
- Where do the polygons come from? **A named permitted source**, or they are DEMO fixtures.
- If the map has no overlay, are there no regulations? **No — our coverage may be incomplete.**
- If a verified PDF says something, is it enforceable on this parcel? **Not unless geographic/temporal/use applicability is established.**
- What happens if two rules differ? **Flag a potential conflict and show the source/version/conditions; do not invent legal precedence.**
- Why use AI? **Source-grounded extraction, retrieval and explanation; deterministic geometry and eligibility remain code/data driven.**
- Why not deploy a Knowledge Graph immediately? **Relational links and GIS solve the minimal demo; revisit only if real graph queries require it.**
- Is the 3D model official compliance? **No, unless every specific constraint has authoritative, independently verified support; current MVP is illustrative.**
- Can updates be tracked automatically? **Only when legitimate official update feeds/APIs and human validation exist. Not a current guarantee.**

## 10. Final-stage execution sequence

**Phase A — Align (P0):** Confirm one demo story, a single parcel fixture, rule fixtures, shared types, owners and interface handoffs; link evidence in issues.

**Phase B — Integrate (P0):** Prioritize the smallest complete path on `main`. Review draft PRs without assuming they are production-ready; avoid broad rewrites.

**Phase C — Prove (P0):** Execute every acceptance test in [#19](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/19), include a negative case, capture screenshots/actual walkthrough video, and log exact tested commit.

**Phase D — Package (P0):** Build the judge-facing navigation bundle, PDF and live-demo instructions; verify links and permissions. Clearly separate **promotional imagery** from **real functional evidence**.

**Phase E — Rehearse (P0):** Run the full presentation and failure recovery on an unfamiliar device; have someone outside the implementation team try the experience. Address confusing labels before visual polish.

### Exit criteria — ready for final judging

Do not mark this checklist “ready” until:
- [ ] The end-to-end demo reliably works from the submitted link.
- [ ] The synthetic scenario is understandable and repeats consistently.
- [ ] Relevant P0 requirements in Issue #19 have supporting test/browser evidence.
- [ ] All demo/unknown claims are clear and no official permissions are fabricated.
- [ ] A working walkthrough video and backup are packaged.
- [ ] The pitch deck and start page lead to the live proof within one click.
- [ ] Submission format, accessibility, privacy and licensing are verified.
- [ ] Each of the five track leads has reviewed the integrated result.
- [ ] A named person owns the final submission action, with a verified deadline/timezone from the organizers.

### Open information — do not guess

- ~~Official deadline~~ **Resolved 26 Nov from the organiser agenda:** presentations are submitted **30 Nov 2026, 12:00**; judging panel **14:00–17:00** ([agenda](../references/competition/AgentX-Al-Riyadh-R2-agenda.md)). Still open: allowed file types/size/number, submission channel, and whether private GitHub access can be provided to judges.
- ~~Actual deployed live-demo URL~~ **Resolved:** public at https://urban-compass-khpdry-7974.vercel.app (no login; checked 26 Nov). Note: the explain agent currently answers from the deterministic fallback because no model key is configured.
- Owners of currently unassigned tracks and final submission.
- Status/results of end-to-end browser testing on the current integrated commit.
- Authorization status and completeness of Riyadh geographic datasets.

## 11. Useful project references

- [**Round 2 Criteria Alignment Map**](R2_CRITERIA_ALIGNMENT.md): the official 8 judging criteria → evidence, gaps, owners

- [Spatial Identity & Regulation Discovery decision brief](../decisions/2026-11-21-spatial-identity-regulation-discovery.md)
- [Session & Decision Log](../SESSION_AND_DECISION_LOG.md)
- [Shared end-to-end acceptance gate #19](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/19)
- [P0 spatial-identity research #43](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/43)

---
**Maintenance rule:** Update this document whenever a P0 gate is verified, the submission requirements are confirmed, a demo link is established, or a PR becomes integrated. Distinguish `DECIDED`, `DEMO`, `VERIFIED`, `UNKNOWN` and `BLOCKED`. Never use unchecked boxes or draft PRs as completion evidence.
