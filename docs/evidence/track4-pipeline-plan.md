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
