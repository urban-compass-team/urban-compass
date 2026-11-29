# Final-round demo scenarios

Status: Canonical implementation target adopted 29 November 2026. Applies to the existing web app. Read the [acceptance gate](FINAL_DEMO_ACCEPTANCE.md) before marking either journey ready.

Basis: municipal mentor feedback and team product requirements `D1.docx`, especially §§2–7 (journey and rule selection), §8 (overlap and conflict exposure), §9 (architecture), and §§10–11 (design revision and reviewer). These scenarios supersede the older synthetic-first UX and one-site scenario choice in the [readiness plan](NEXT_STAGE_READINESS.md) and [shared gate #19](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/19). Prior decisions and evidence remain historical records.

## Shared journey and boundaries

Urban Compass supports decisions before a building permit. Start from a municipal spatial portal-style map. Select the parcel and load available facts automatically. Then choose the main classification and its municipal subclassification, confirm building condition and proposed action, analyze, adjust the design if supported, and prepare a cited preliminary review package. Keep registered land use, land type, existing building/use, proposed classification/activity, action and target element separate. Persist the source of each field. Prefill known parcel facts and explain missing, ambiguous and unavailable values.

Applicant/designer output: Arabic evidence cards with why each rule appeared, applicable/not applicable/unresolved status, conditions and exceptions, citation, and measurement only where supported. Recheck affected rules on a new design revision and retain the earlier run. Package the parcel and proposal IDs, design revision and evaluation time, cited results, metrics with denominators, missing inputs, and public review referral. The package is advisory. «طلب نظام البناء» is a separate municipal process. The app issues no official certificate, approval or permit and submits no government application.

Authorized municipal reviewers open the same pinned case/run and compare revisions, source pairs and evidence gaps. Server-side authorization must protect the queue, case history, notes and escalation. Reviewers record rationale, request evidence, contact relevant authorities, and resolve cases within their authority. The AI makes no regulatory adjudication. Applicant output exposes public citations and permitted case status only.

## A · EASY · FINAL-A-FAHAD-HITTIN

**فهد — قبل الاستثمار في مطعم شاورما**

Fahad evaluates a shawarma restaurant before buying or developing the parcel.

- Hittin, Riyadh. Plan `2459/ب`, parcel `5`, municipal ID `14853835`, area `4628.73 m²`, recorded use `متعددة الاستخدام`, displayed building system `SB-T5.3`, municipal status review required.
- Provenance: user-provided municipal portal screenshots. Record these as screenshot-observed values. Independent parcel record, boundary, meaning of the review flag, and controlling system/edition need verification. Keep the screenshot reference separate from live lookup provenance.
- Select the parcel on the map and show the available fields. Confirm the main classification and source-backed municipal subclassification for the proposed restaurant. Capture shawarma activity, target part, building condition and action. Confirm new construction if that is Fahad’s proposal. Otherwise capture the actual action and evaluate that branch.
- Discover general, Sports Boulevard spatial and restaurant activity requirements. Verify parcel-to-scope linkage, source editions, legal land-use permission and rule-level applicability independently. Mixed-use is the recorded category. Restaurant permission requires its own evidence.
- The Urban Compliance Agent explains supported facts, what needs correction, and what cannot be evaluated. The Regulatory Governance & Impact Agent checks available relevant edition/change and unresolved-case records within their coverage. An empty register result conveys the scope checked, with no inference of completeness or absence of conflict. Surface available records to the authorized reviewer.
- Show a preliminary result and counts. Use optional illustrative 3D with a DEMO label where dimensions are assumptions. Prepare the review package when a reviewer is needed. If the official lookup is unavailable, use the supplied screenshot-backed card and identify the missing independent checks.

## B · COMPLEX · FINAL-B-SARAH-IRQAH

**سارة — إضافة دور في منطقة تتداخل فيها الاشتراطات**

Sarah, an architectural designer, examines an upper-floor addition in Irqah.

- Select plan `3164`, parcel `193`, municipal ID `318872`, Riyadh. The [municipal parcel evidence #28](https://github.com/KhaledWaleedAlkamel/urban-compass/pull/28) supports recorded residential use, category `T3.1` and guide-family association. Existing villa is a **scenario assumption**. Confirm residential/villa against the classification catalog, existing condition, upper-floor addition and target building/face. Permit history, existing geometry, frontage, neighbour evidence and controlling edition remain open.
- Show the parcel and its supported guide family. The nested secondary polygon belongs in a dedicated, visibly labeled **DEMO** scenario unless its authoritative boundary is verified. Use an explicitly synthetic parcel polygon for the geometry exercise if no authorized parcel geometry exists. Compute inside/partial/outside from polygon topology. Keep the official card and synthetic spatial result independently attributed.
- Use [the Track 3 audit #37](https://github.com/KhaledWaleedAlkamel/urban-compass/pull/37) to show the general left-side upper-floor rule (printed p. 9) and the conditional neighbour exception (printed p. 33). The relationship is complementary. Request proof of the neighbour condition. Show spatial overlap, complementary rules, conditional exceptions, missing evidence and potential conflicts distinctly. A conflict candidate needs incompatible rules that may govern the same element and circumstances. Spatial overlap by itself proves only a spatial relationship.
- Compare the upper-annex text below via the Governance Agent. The cited texts are verified as an edition modification. The recorded comparison found one `modified` clause, project impact `possible`, and comparison-level `unverified` because the inventories are incomplete. This rule concerns the upper annex. Its applicability to an upper-floor addition and the governing edition are unresolved. Review any newer candidate edition, including [the inventory proposed in #60](https://github.com/KhaledWaleedAlkamel/urban-compass/pull/60), separately.
- The Compliance Agent explains the evidence and stops where applicability is unresolved. Governance shows the reviewer the source pair, changed or conflicting clauses, classification reason, gaps and candidate impact. To demonstrate conflict referral, use a separately marked **DEMO — hypothetical conflict** with isolated case records. Keep the genuine edition change out of the conflict numerator. The human reviewer requests evidence or refers to the appropriate authority.
- Show existing and proposed geometry separately if supported. A labeled illustrative design adjustment can demonstrate recheck and version comparison. Prepare the same advisory package and show the reviewer the pinned run. If the scoped demo cannot render, show the recorded topology test and evidence package with their provenance.

| Edition | Printed page | Exact Arabic clause |
| --- | --- | --- |
| [Municipality-hosted T3.1 2.0 (2021)](https://mobapps.alriyadh.gov.sa/Documents/BuildingCodes/T3.1%20v2.2.pdf) | 9 | نسبة البناء في الملحق العلوي لا تتجاوز 50% من مساحة السطح. |
| [RCRC T3.1 3.0 (2024)](https://www.rcrc.gov.sa/static/app/uploads/2025/04/T3.1-2.pdf#page=9) | 9 | نسبة البناء في الملحق العلوي لا تتجاوز 50% من مساحة الدور الأرضي. |

The 2021 filename says v2.2. The cover identifies edition 2.0. Page callouts were read manually and entered as structured records. The original screenshots, runner and output are in [evidence PR #41](https://github.com/KhaledWaleedAlkamel/urban-compass/pull/41), open at the baseline review.

## Map and architecture

Use the existing MapLibre shell. Take inspiration from ZoLa’s layered reading of maps and use original styling. Use categorical parcel colors, separate translucent/outlined scope layers, toggles and a legend. Distinguish official verified boundaries, approximate digitization and synthetic DEMO geometry in legend and selection details. Use source, date/edition, CRS, accuracy and rights metadata. An interior point is navigation evidence. General and activity rules belong in the results panel. Keep DEMO fixtures out of the default public registry. The `/editor` exports approximate GeoJSON for review. Review digitization against the cited source and retain its uncertainty.

Maintain separate services: source monitoring records source events and candidate revisions for review, retrieval returns traceable text and exceptions, deterministic GIS/rules compute intersections, applicability and evaluations, and the two agents explain or route the resulting evidence. Source updates cannot silently change controlling editions or rerun a saved case in place.
