# Track 4 applicability and pipeline test plan

The demo adapter returns validated responses for six named scenarios. Producers in the app can use these responses as fixtures while their real implementations are integrated. The demo scope and conflict are scripted fixture outputs.

## T4.3 focused test cases

| Input | Expected |
| --- | --- |
| Polygon completely inside/outside verified scope | Inside/outside with cited method and scope provenance |
| Polygon crossing a scope edge | Partial overlap, even if the clicked point is inside |
| Exterior touching the boundary only | No area overlap. Confirm boundary policy with Track 2 |
| Missing geometry, unknown scope or mismatched edition | Unknown with a specific gap |
| Demo scope drawn from a text description | Spatial result remains demo |
| Applicable official record disagrees with spatial evidence | Conflicting evidence remains visible |

Find candidate guides using Track 2's scope records. Evaluate the parcel polygon against each scope using the agreed geospatial library and projection, and return typed applicability and provenance. Preserve editions and missing evidence. Confirm boundary and multipart geometry behavior before wiring the adapter.

## T4.4 focused test cases

| Input | Expected |
| --- | --- |
| No match or ambiguous result | Preserve original outcome, no selected-parcel applicability |
| Verified clause with unknown scope | Preserve citation, leave site applicability unverified |
| Multiple editions or conflicting sources | Preserve separate references and evidence gaps |
| Demo inputs or incompatible applicable clauses | Separate demo or regulatory relationship from design findings |
| All dependencies return identical evidence on two runs | Identical validated SiteAnalysis |

Compose the production parcel resolution, guide assessments, and Track 3 retrieval/relationships in a deterministic function. Validate the assembled output and derive the evidence summary from its independent dimensions. Retain unresolved gaps for Arabic UI disclosure. Keep model calls out of this flow.

### T4.3 spatial tools

The tools use JSTS topology checks on local WGS84 longitude/latitude coordinates. They report spatial relationships without calculating an area or a legal determination. Edge-only and corner-only contact have zero shared interior area and return `outside`. A fully covered parcel can touch the guide boundary and still return `inside`. Holes and valid MultiPolygon components are respected. Missing, invalid or unsupported geometries produce `unknown`, as do unknown or contradictory official scope records. A usable partial official scope can yield a tentative geometric result with `partial` verification.

The provisional parcel contract has one provenance record. Producers must use it for the parcel identity and associated boundary when supplying verified geometry, or downgrade the evidence. The result preserves parcel and coverage provenance independently. Verified spatial results describe geography only. Document currency, usage, exceptions and precedence require separate evidence. Candidate selection excludes only verified spatial exclusions and retains uncertain and demo coverage records for review.

### T4.4 site analysis

Bind the trusted evidence snapshot with `createSiteAnalyzer({ coverageAreas, documents, track3, conditions, designAssessments })` to obtain the two-argument `analyzeSite(resolution, intendedUse)`. Supply Track 3's `retrieveRules` and `relateClauses` as-is from PR #24 at composition time. The adapter validates document ID, unique printed edition, PDF URL/page and locators. It scopes returned clause IDs to their exact document and edition. Definitive geographic exclusions remain in the guide assessments and their clauses are excluded from retrieval.

Condition evidence connects an edition-scoped clause ID to a parcel ID, intended use, verified source and stable site condition (such as a confirmed frontage). A reported conflict becomes an official site-level candidate only when both clauses qualify separately and have matching verified condition evidence. An independent, sourced design assessment can yield non-compliance. A land-use classification does not prove permission for a proposed use. The analysis therefore keeps permissibility unknown. The trusted analysis retains provenance and gaps; external consumers can use `publicConflictEvidence` for publicly licensed citations and pending status, without case records. Server-side consumers remain responsible for authorization and broader output filtering.

Irqah is the primary scenario. Track 2 PR #28 reports a municipal record for parcel 193, plan 3164. That evidence supports parcel identity and recorded land use after integration. Its boundary, frontage, controlling edition and regulatory applicability remain open. The default demo cannot establish site-level requirements. Kaggle and blog material can inform discovery; approved official GIS boundaries and edition-specific scope/conditions are needed for site-level rules. The Central Commercial Spine guide is never selected merely because a parcel is in Riyadh.
