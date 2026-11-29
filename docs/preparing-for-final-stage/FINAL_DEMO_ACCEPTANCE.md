# Final-round demo acceptance

Companion to the [canonical scenarios](FINAL_DEMO_SCENARIOS.md) and the [shared integration gate #19](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/19). Every checkbox requires evidence from the integrated browser flow at a recorded commit. Earlier PR-level tests are supporting evidence.

## Baseline audit · 29 November 2026

| Capability | Observed state | Acceptance implication |
| --- | --- | --- |
| Map and layers | At [main 3f07982](https://github.com/KhaledWaleedAlkamel/urban-compass/commit/3f07982c96ac181451700368a51d23d60393d5a2), the home page renders DemoExplorer with a synthetic parcel. [Merged #64](https://github.com/KhaledWaleedAlkamel/urban-compass/pull/64) removed illustrative scopes from production. The GeoJSON registry is empty. /editor exports local tracing drafts. | Build on the current shell. Isolate the nested fixture from the public registry. |
| Spatial analysis and agents | Main contains deterministic polygon applicability and server-only compliance and governance code. Governance supplies authorization hooks and in-memory case handling. | Browser wiring, durable versioned cases, server-side reviewer authorization and real parcel evidence must be shown end to end. |
| Earlier implementation and tests | [#25](https://github.com/KhaledWaleedAlkamel/urban-compass/pull/25), [#28](https://github.com/KhaledWaleedAlkamel/urban-compass/pull/28), [#34](https://github.com/KhaledWaleedAlkamel/urban-compass/pull/34), [#36](https://github.com/KhaledWaleedAlkamel/urban-compass/pull/36) and [#37](https://github.com/KhaledWaleedAlkamel/urban-compass/pull/37) are open and unmerged at review. Their PR reports describe branch-level validations. | Reconcile changes against code already present on main. PR state alone does not establish code availability. |
| Edition comparison | [#41](https://github.com/KhaledWaleedAlkamel/urban-compass/pull/41) records the pinned runner and byte-matched rerun on structured T3.1 records. The package is on an open PR. | Replay the original JSON if browser wiring is unavailable. Identify it as recorded evidence and preserve possible impact. |
| 3D | Existing shell has a 3D path. [Villa asset #38](https://github.com/KhaledWaleedAlkamel/urban-compass/pull/38) is an unmerged DEMO asset. | 3D acceptance requires same-revision geometry and rule inputs or an explicitly illustrative example. |
| Final journeys | Planned integration targets. Hypothetical conflict and nested scope are DEMO exercises. | No live municipal service, citywide official coverage or verified end-to-end journey claimed. |

Reference inventories [#39](https://github.com/KhaledWaleedAlkamel/urban-compass/pull/39), [#52](https://github.com/KhaledWaleedAlkamel/urban-compass/pull/52), and [#60](https://github.com/KhaledWaleedAlkamel/urban-compass/pull/60) were open at review. Reconcile records and editions before importing them.

## Contracts and integration

| Producer → consumer | Existing contract or target extension |
| --- | --- |
| T1 map → T2 parcel resolver | Use SiteQuery/SiteResolution with match, none and ambiguous outcomes. Bind the selection to ParcelEvidence and field-level provenance. Keep source date, boundary method, geometry status and rights. |
| T1 proposal → T3/T4 | Validate a proposal containing project/parcel IDs, main and municipal subclassification, building condition and evidence, current use, target element, proposed activity/action, revision and evaluation time. Extend shared contracts only where needed. |
| T2/T3 → T4 deterministic analysis | Use CoverageArea, SourceDocument/Edition, Clause, ClauseRelationship, ApplicabilityResult and SiteAnalysis. Record direct registry linkage separately from a polygon test. Preserve rule/exception scope and gaps. Pin edition and clause IDs for reproducibility. |
| T4 → T5 and UI | Pass traceable GeometryInputs/GeometryConstraint when measurements are supported. Associate every finding with the element, measurement, units, source and design revision. Preserve unknowns in the Arabic results. |
| T4 → agents/reviewer | Compliance consumes a validated analysis and public evidence. Governance consumes versioned comparisons and authorized case records. Persist review packages and histories with server-side authorization and disclosure tests. Keep source monitoring independent. |

## Reviewer indicators

Calculate all metrics on the same pinned run, count unique clause IDs, show counts alongside percentages, and report **unavailable** for a zero or unsupported denominator. Record exclusions and make them inspectable.

| Indicator | Definition |
| --- | --- |
| Evidence completeness | Verified applicable requirements with evidence and inputs sufficient to check ÷ identified eligible requirements. Report the eligible population, exclusions and their reasons. Show missing documents and unresolved applicability separately and disclose any inventory gaps that limit the denominator. |
| Verified compliance | Show satisfied, violated and unknown counts for the applicable set. Evaluate satisfied/violated only with reliable inputs and applicable rules. If displaying a rate, show satisfied ÷ (satisfied + violated), with unknowns separately counted and excluded. |
| Unresolved conflict exposure (D1 §8) | Checked applicable clauses affected by an unresolved conflict ÷ all checked applicable clauses in that run. Count each clause once even if it has multiple relationships. Show the relationship count separately. Keep unresolved applicability and missing evidence separate. Report any synthetic exercise separately from official evidence. |

75% is never an authorization threshold. Indicators describe the analysis run.

## Acceptance checklist

- [ ] **T1 + T2:** From the map, pick both parcels and prefill supported facts. Verify source labels and status per field, and handle ambiguous/no-match or service failure. Hittin screenshot provenance and review flag remain visible. Irqah guide-family evidence does not prove official polygon availability.
- [ ] **T1 + T3:** Confirm main and sourced municipal subclassification, building condition, action, activity and target. Test restaurant candidates without implying permission and existing-villa assumptions without labeling them verified.
- [ ] **T2 + T4:** Toggle coverage layers and inspect the legend. Use controlled fixtures for inside, positive-area partial, outside, and boundary-only contact. Invalid/missing geometry returns unknown. The nested DEMO scope stays outside the production registry and does not create a conflict.
- [ ] **T3 + T4:** For A, separate general, spatial and activity candidates. For B, reproduce complementary/conditional findings and compare exact edition citations. Assert one modified annex clause, possible impact, and unverified comparison inventory without promoting either edition or inferring a conflict. Distinguish missing evidence, possible conflict, and an empty checked register.
- [ ] **T4:** Check Arabic grounding, citations and deterministic fallback with the model offline. Validate all indicator denominators, duplicate clause handling, exclusions, and zero-denominator UI. Confirm no clearance at 75%.
- [ ] **T4 + T1:** Open a pinned review package under reviewer credentials, verify source pair and explanations, and record a human follow-up. Test reviewer-only case access, history and escalation server-side, including unauthorized access. Verify applicant-visible outputs reveal only allowed fields. The hypothetical conflict is clearly marked and isolated.
- [ ] **T5 + T4:** Where supported, revise an affected design element and verify rechecking, before/after values, and stable prior records. Optional 3D falls back to measurements or clearly labeled illustration. Use no unsupported official dimensional claims.
- [ ] **T1 with all tracks:** Run web lint, typecheck, tests and production build on the integrated revision. Rehearse A and B in the browser and capture the commit, fixtures, links, counts and actual outcomes. Store screenshots and any fallback with provenance. No application smoke tests are implied by this documentation PR.

## Evidence blockers and walkthrough

**A blockers:** independent municipal record and geometry, review-status meaning, correct municipal subclassification, authoritative SB-T5.3 geographic linkage/edition and explicit restaurant permission, plus applicable restaurant and general sources. Keep unsupported results advisory.

**B blockers:** official parcel and coverage boundaries, controlling edition and applicability to an upper-floor addition, existing permit/building condition, frontage, target geometry, and neighbour evidence. Keep the real T3.1 change and synthetic conflict separate.

**Cross-cutting blockers:** reconcile UI and proposal contracts, authorized source access, versioned review-package storage and reviewer permissions. Validate browser wiring and runtime checks before presenting either demo as live.

**Walkthrough:** Start with Fahad’s selection, proposed shawarma restaurant and evidence gaps. Show a preliminary package. Switch to Sarah, toggle the labeled nested layer, show the topology result and conditional finding, then compare the real cited annex editions. Open Sarah’s pinned package as reviewer and show a human follow-up. Use the separate hypothetical case only if demonstrating escalation.

**Fallback:** Use the source-attributed parcel cards and pinned outputs if a service or runtime is unavailable. Use recorded or local labeled geometry tests if scope rendering fails. Use deterministic explanations if the model is offline. If 3D fails, show the cited tabular findings and design revisions where available. Disclose what was live, replayed, assumed or deferred at presentation.
