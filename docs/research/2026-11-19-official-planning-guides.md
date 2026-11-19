# Urban Compass — Official Planning Guide Research (Rapid Evidence Audit)

**Research date:** 2026-11-19 (Asia/Riyadh)
**Purpose:** Help the four active hackathon members identify *which authoritative guides exist* and *how to test whether each applies to one chosen parcel*. This is a research shortlist, **NOT** a certified catalogue of current controlling rules for any parcel.
**Source policy:** Only official public pages and PDFs have been used as guide references. No municipal Geoportal internal APIs, proxy endpoints, guest tokens, scraping, or bulk datasets were used. Full PDF texts are NOT reproduced here. Reuse/indexing and licensing permissions remain unverified.
**Review limitation:** Official site search/parsed PDF text could be inspected, but full manual visual verification of original numeric tables and full legal-version reconciliation were **not** completed. No numeric values below are approved for user-facing compliance results without page-level visual review by Layan and parcel-specific applicability proof.

## 1. Fundamental finding

There are at least **four independent matching dimensions**, not just geographic location:
1. **Place**: parcel/plan identifier and evidence of coverage (zone, street frontage, overlay, special boundary, etc.).
2. **Project/use**: subdivision vs construction vs existing building vs commercial activity vs specific development program.
3. **Time/version**: edition, effective date, amendments, transitional provisions, whether an older document has been superseded.
4. **Conditions/exceptions**: project stage, use, street adjacency, plot geometry, overlay, authority decisions and other approvals.

**Finding an official PDF does not establish that it applies to a specific parcel.** When the parcel/source linkage is absent, `applicabilityStatus` must be `unknown`. A cited clause can be genuine while site applicability remains unproved.

## 2. Source register — evidence-rich official references

| ID | Official source | Publisher / date or edition observed | Scope described by publisher | Right MVP use | Missing proof |
|---|---|---|---|---|---|
| SRC-01 | [RCRC central-commercial-spine architectural/design guidance, Vol. I](https://www.rcrc.gov.sa/static/app/uploads/2026/06/Artery_Manual_Volume1_20260619.pdf) | Royal Commission for Riyadh City, 2026 | Within the *central commercial spine* extending from Al-Orouba Road (south) to Northern Ring Road (north); Vol. II contains regulating plan / Green Spine guidance | Strong candidate for explaining site-specific and street-specific conditions with cited passages | Official parcel-in-boundary confirmation and any Vol. II sub-zone/frontage assignments |
| SRC-02 | [Central spine Vol. II (publisher catalogue)](https://www.rcrc.gov.sa/publications/) | RCRC, published as companion to Vol. I | Regulatory plan and Green Spine design guidance | Potentially highest-value map/coverage proof for SRC-01 | Obtain current original, verify map boundaries, plot match, edition and permission for extracts |
| SRC-03 | [Wadi Hanifah T2.2 applied code, 2025 edition 4.0 observed](https://hanifaurbancode.rcrc.gov.sa/wp-content/uploads/2024/10/T2.2.pdf) | RCRC, PDF cover states edition 4.0 / 2025 | T2.2 urban-farm section under Wadi Hanifah urban code | Useful conditional-use and building-parameter examples after authoritative T2.2 assignment | Prove selected parcel is T2.2; verify current controlling revision and page/table visually |
| SRC-04 | [Wadi Hanifah applied code catalogue — e.g. T4.2](https://www.rcrc.gov.sa/publications/t-4-2/) | RCRC, publication page dated 2025-04-17 | Section-dependent development typologies and architecture in the Wadi Hanifah code's area | Demonstrates that different segment codes have different provisions | Official T-code for selected parcel; exact version of each applied document. **Do not substitute T4.2 for T2.2.** |
| SRC-05 | [Riyadh Land Subdivision Planning Regulations and Guidelines Manual](https://www.rcrc.gov.sa/en/publications/land-subdivision-guidelines/) and [PDF](https://www.rcrc.gov.sa/static/app/uploads/2026/11/Land_Subdivision_Manual.pdf) | RCRC, 2026-11-09; PDF states v1.0 / 2026 | Land subdivisions/replanning in the Riyadh urban boundary. PDF printed p. 8 says areas with special codes are excluded, including Wadi Hanifah, Sports Boulevard, southern industrial area and historical/heritage areas | Explicit demonstration of **project-type match plus geographical exceptions** | Confirm urban boundary and absence/presence of special-code exception for a particular site; this is NOT a per-lot building-rule certificate |
| SRC-06 | [Riyadh Municipality — Building Regulations Request](https://www.alriyadh.gov.sa/ar/services/40?mainServiceCode=2) | Riyadh Municipality, official service page | Service for issuing a building-regulations result for an identified parcel; official page describes choosing land and entering ownership data; published service duration 5 working days | Potentially BEST primary evidence if a permissioned, redacted real response can be obtained from organizer or consenting owner | Actual sample output and legitimate reuse consent; current service accessibility; **not guaranteed in two-day event** |
| SRC-07 | [Riyadh Municipality Geoportal service overview](https://rmp.alriyadh.gov.sa/ar/gis-portal) | Riyadh Municipality | Public map, parcel-use/status searches and context | Manual screenshot-based plot evidence and search identifiers | No documented/public API, approved automated reuse, or confirmed official parcel polygon dataset for team |
| SRC-08 | [Balady — Activity Conditions Search](https://apps.balady.gov.sa/LicenseStandard/Default) | Ministry of Municipalities and Housing / Balady | Activity category, location, general and special activity conditions | SECONDARY stage after land-use/activity are established for the selected site | An activity's licence conditions alone do not establish it is an allowable land use on a given plot |
| SRC-09 | [Saudi Building Code, SBC 201 (2024)](https://www.sbc.gov.sa/ar/BC/Pages/BuildingCode/BCDetails.aspx?codeId=201&year=2024) and [official update index](https://www.sbc.gov.sa/ar/CodeUpdates/Pages/CodeUpdates.aspx) | Saudi Building Code authority, 2024 edition and updates | National building safety/design/occupancy requirements | Background technical layer once project occupancy/type is known | Reconcile updates and access rights; do not treat the national building code as proof of parcel zoning or permitted land use |
| SRC-10 | [Real Estate Balance Program villa design guides A–D](https://www.rcrc.gov.sa/publications/real-estate-balance-program-design-guide-villa-type-a-2/) | RCRC, publication pages dated 2026-10-14 | Program-specific residential design guides for villa types | Optional program-specific use case | Proof of program/plot eligibility and type assignment; do not generalize to all villas in Riyadh |
| SRC-11 | [Riyadh construction-dust control guidance](https://www.rcrc.gov.sa/publications/mitigating-fugitive-dust-emissions-from-construction-activities-in-riyadh-2/) | RCRC, publication dated 2026-02-19 | Construction-phase environmental dust mitigation | Secondary cross-document illustration | Project phase, exact requirements and exceptions; not a substitute for zoning |

**Version caution:** Older Wadi Hanifah T2.2 PDFs appear with an observed 2024 edition 3.0 as well as 2025 edition 4.0. Never mix clauses across editions or silently assume which currently controls. The current publication/custodian must confirm.

## 3. Particularly useful source passages to audit manually

- **SRC-01 Vol. I, front matter:** The guide states it must be read with Vol. II. It directs applicants to verify scope, land classification, street-frontage type and relationship to Green Spine/pedestrian corridors through approved official channels. Vol. I explicitly says it is not itself a building permit or survey/boundary attestation.
- **SRC-05 printed p. 8, section 1.2:** City urban-boundary scope for **subdivision projects**, with enumerated exceptions for special urban-code areas. This is unusually good explicit *scope + exclusion* evidence.
- **SRC-03 cover and detailed tables:** A bounded T2.2-specific guide with examples of allowed development typologies and numeric development controls. Its numbers must not be assigned to a plot without verified T2.2 status, use, and edition.
- **SRC-06 official municipality service:** A parcel-specific result is potentially more decisive for a demo than a broad code manual, provided authenticity, privacy and permission are secured.
- **SRC-08 Balady activity conditions:** Activity licensing conditions are distinct from whether a parcel allows that activity.

PDF **text extraction** is not a sufficient validation of map figures, Arabic tables, dimensions or legends. A second person should open original PDF pages and compare each value to visual content.

## 4. Decision: strongest 48-hour pilot options (ranked by evidence feasibility, not legal superiority)

**Option A — One permissioned official parcel response (first priority).**
Obtain from Urban LAB / municipality / consenting engineering office: plot identifier, dated building-regulations output, source references, and a permitted de-identified screenshot. Manually link to the official guide and extract 3–5 cited clauses. This is the strongest real-world evidence chain if available.

**Option B — Central-commercial-spine sample.**
Use a parcel in the corridor **only if** a permissioned official lookup or governing plan identifies the plot's precise zone and any frontage/Green Spine conditions. The broad statement "between Orouba and Northern Ring" is **not** enough to assign all plots or all provisions.

**Option C — Wadi Hanifah T-coded sample.**
Select a sample **only if** an official source assigns T2.2, T4.2 or another specified code to the plot. Then extract 3–5 clauses from the matching edition. Wadi Hanifah's exact class cannot be inferred from a district name or hand-drawn polygon.

**Fallback — Transparent demo.**
If none of the above is proven, show one synthetic or manually drawn, clearly **unverified** plot; cite authentic example clauses while reporting `appliesToParcel: "unknown"`. Demonstrate the agent's uncertainty behavior, not a fabricated compliance verdict.

The product can support both entry points—map click and plan+parcel-number lookup—against the **same local evidence fixture**. Map clicks only resolve a parcel when permissioned, evidenced mapping data is available.

## 5. Required evidence chain and statuses

```text
Parcel / plan reference and capturedAt
  -> Official source describing the site (source + visible fields)
  -> Official source naming the applicable area / urban code (with scope proof)
  -> Guide title + publisher + revision/effective-date evidence
  -> Clause page/section + use/building conditions
  -> Cross-source overlaps / unknown priority / exceptions
  -> UI result (with each item's proven vs unknown status)
```

Separately track:
- `sourceAuthenticity`: official URL + issuer confirmed / partial / unknown.
- `ruleTextVerification`: confirmed against original page or pending visual verification.
- `parcelIdentityStatus`: verified / partial / unknown / conflicting / demo.
- `applicabilityStatus`: verified / partial / unknown / conflicting / demo.
- `legalPriorityStatus`: confirmed from authoritative provision / unknown / conflicting.
- `republicationPermission`: explicit permission / unknown. Avoid publishing entire texts or maps in the repository without permission.

**Never let a source citation promote an `unknown` applicability match to `verified`.** Do not assume newest guide wins across different legal instruments; document-specific supersession language must be scoped appropriately and its legal interpretation reviewed.

## 6. Smallest handoff contract

```json
{
  "siteId": "P-001",
  "planNumber": null,
  "parcelNumber": null,
  "capturedAt": null,
  "locationSource": null,
  "parcelIdentityStatus": "unknown",
  "guideId": "SRC-01",
  "officialSourceUrl": "https://www.rcrc.gov.sa/static/app/uploads/2026/06/Artery_Manual_Volume1_20260619.pdf",
  "guideEdition": "2026",
  "guideScopeAsPublished": "Riyadh central commercial spine, Al-Orouba Road to Northern Ring Road",
  "siteToScopeProof": null,
  "applicabilityStatus": "unknown",
  "clausePage": null,
  "clauseTextReviewed": false,
  "missingEvidence": [
    "parcel-specific code / coverage",
    "exact clause and page",
    "applicability verification"
  ]
}
```

The example above is **schema/example data only**, not a finding for an actual plot.

## 7. Roles and mini deliverables

| Team member | Next deliverable (parallel, no one waits) | Stop condition |
|---|---|---|
| **Rahaf — official sources and applicability research** | `docs/evidence/parcel-001.json` and `applicability-matrix.md` for **ONE** case; capture visible official fields with source/timestamp, request a permissioned organizer sample | Within 2–4 working hours, publish even an inconclusive `unknown`; don't spend all hackathon on searching |
| **Layan — rule extraction** | Three to five manually checked, page-level clauses from **one** source above with explicit use/scope conditions and edition | If parcel link unproven, keep `applicabilityStatus: unknown` |
| **Turki — runtime agent** | A simple tool-based answer that cites Layan records and explicitly explains lack of site linkage | Never hallucinate parcel permissions or numeric building envelopes |
| **Khaled — product/integration** | Existing MapLibre map + manual plan/parcel search, one shared site evidence type, proper badges and optional demo 3D | Do not block on official parcel polygon or municipal API |

**Research checkpoint:** after 2–4 hours choose ONE best-evidenced scenario; treat any second/third neighbourhood as optional user-interface demonstration, not certified geographic coverage.

## 8. Remaining urgent questions to the organizers

1. Can you share **one de-identified parcel** with its plan number, parcel number, dated building-regulations response, and list of applicable guidelines?
2. Can you state which source/map/custodian is authoritative for assigning the **T-code / central-spine / special overlay** to that parcel?
3. Which **edition / effective date** and conflict rule should be used for the sample?
4. Is it permitted to store and display cropped screen evidence and short citations in a **private hackathon demo**, without indexing the Geoportal or copying government layers?
5. Can an engineer/reviewer validate the sample application's conclusion (or identify known exceptions)?

## 9. Disclaimers and retrieval notes

- Public regulatory **existence** and broad published scope were checked on official publisher pages and PDF text, but **no exact sample parcel-to-guide link was established during this research**.
- The website's user-facing search and municipality services do not provide a team-authorized API merely because a map is publicly viewable.
- Original diagrams and numeric tables from externally hosted RCRC PDFs need visual inspection; some remote PDF viewers rejected automated screenshot retrieval in this research.
- At least one newly discovered source, SRC-05, is dated November 9, 2026. Its *existence and scope* are important, but it is **not** a substitute for per-parcel building regulations.
- The source register should be revisited if organizers provide newer approved documents or authority-confirmed effective versions.
