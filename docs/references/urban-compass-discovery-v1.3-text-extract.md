# Project discovery v1.3 — machine-readable extraction

- **Original file:** `Urban_Compass_Project_Discovery_v1.3_EN.docx`
- **Type:** Team's latest discovery and readiness dossier (v1.3 English)
- **Status:** machine-generated text extraction for search and review; not a replacement for the original file.
- **Caution:** tables, diagrams, bidirectional Arabic text, page boundaries, and formatting may have extraction artifacts. Verify significant statements against the source original.

---

<PARSED TEXT FOR PAGE: 1 / 36>
                                                                                                                   URBAN COMPASS / AGENTIC X RIYADH



AGENTIC X / RIYADH



Urban Compass
An Intelligent Agent for Urban Planning Guidelines and Regulations
Project Discovery & Readiness Dossier


PURPOSE — A living reference for the problem, requirements, datasets, stakeholders, gaps, risks and technical options before
committing to implementation.

  Field                            Value
  Project                          Urban Compass — Intelligent Agent for Urban Planning Guidelines and Regulations
  Context                          Riyadh urban planning challenge within the Agentic X hackathon
                                   v1.3 EN — Claude Code adopted as the team development assistant; MVP implementation
  Version                          workflow and safeguards added

  Last updated                     19 November 2026
                                   Discovery in progress — GAP-02 and GAP-25 remain OPEN; no verified parcel-to-regulation
  Document status                  mapping yet

  Working rule                     Assumptions do not become facts. Material decisions require evidence or a documented test.


Important: Items labeled “candidate,” “hypothetical,” or “unverified” are not confirmed audit findings or official approvals.


01 | Executive Summary
Professionals in Riyadh face numerous urban planning guidelines and regulations whose geographical applicability differs and whose
editions change over time. A single site may fall under several documents. The challenge is to help specialists identify the
documents applying to a given site, examine possible overlaps and conflicts, and explain the evidence behind each finding.
Refined after the official 13-page challenge brief and stakeholder meeting notes (19 Nov): the workflow must first identify the parcel
and its permitted land uses, then the user selects the intended activity/building function to obtain the relevant, spatially applicable
provisions. Provide source citations, distinguish complementary vs potentially conflicting requirements, and show a 3D
representation of constraints that can be represented geometrically. The interface is advisory, not an approval or statutory ruling.
CURRENT READINESS DECISION — Narrow hackathon discovery to one plot/area and a small set of use types. Prioritize verifying
parcel-to-zone-to-guideline applicability; do not claim live GIS/API integration or regulatory approval without direct evidence. FIRST
SOURCE FINDING: published documents contain explicit numeric, conditional, use-specific and spatial provisions; raw PDF retrieval
is not sufficient for trustworthy site-specific outputs.

02 | How to Use This Document
   • Add each material finding with its source, verification date and applicability limits. Do not close an open question with a guess.
   • Give every gap a stable identifier (for example GAP-01), a follow-up owner and a testable closure criterion.
   • Log decisions that alter project scope or architecture, including alternatives and rationale.
   • After each discussion, review what was confirmed, what changed and what still blocks implementation.
   • Maintain successive versions; v0.1 was a starting baseline, not a final specification.

03 | Problem Definition
  Item                               Initial description
                                     Stakeholder-reported users (18 Nov): designers/architects, developers, property owners,
  Affected users                     reviewers, and potentially municipality employees. Roles and priority user remain to be validated.

                                     Finding applicable guidelines, matching them to a site and understanding relationships among them requires
  Current situation
                                     manual work and verification.
  Potential impact                   Longer reviews, missed requirements, use of superseded editions and inconsistent interpretations.



                                                                                                    PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 1
<PARSED TEXT FOR PAGE: 2 / 36>
                                                                                                                  URBAN COMPASS / AGENTIC X RIYADH



 Item                              Initial description
 Core challenge                    Establish the applicability of a guideline before extracting an answer from its text.
                                   How can we give specialists an evidence-backed list of documents applicable to a particular site, while
 Problem statement
                                   highlighting conflict, ambiguity and the effect of document updates?




04 | Hypotheses to Test
  • HYP-01: A test site or neighborhood can be associated with a known set of guidelines whose version and geographic scope are
  established.
  • HYP-02: Available spatial data can reliably link a parcel to a guideline’s geographic coverage.
  • HYP-03: Most high-priority clauses can be extracted and cited to a specific article or page.
  • HYP-04: Specialists will find a concise reasoning-and-discrepancy log more useful than a long free-text answer.
  • HYP-05: A 3D representation adds value where numerical constraints can be mapped to geometry.

05 | Initial Scope
 Within discovery / proposed MVP                                            Out of scope unless later justified
 One test case or test area with a defined document set                     Coverage of all Riyadh neighborhoods in the first release
 Identify applicable documents and clauses with citations                   Automatically grant permits or issue binding approvals
 Flag conflicts and uncertainty for human review                            Invent an undocumented hierarchy between sources
 Display edition date and source status                                     Treat unattributed document copies as authoritative
 Try simple 3D only when valid geometric constraints exist                  Commit to full 3D building generation before value testing




06 | Stakeholder Register
Roles initially derived from the challenge; a stakeholder meeting summary on 18 November named designers, reviewers, property
owners, developers and municipality reviewers as possible users. Named owners, roles, permissions and primary persona remain
unconfirmed.

 ID / role                                      What we need                                                               Status
 ST-01 — Urban planning specialist /
                                                Walk through real review steps, errors and unmet needs.                    Not contacted
 reviewer
                                                Confirm governing sources, spatial applicability and interpretation        Not identified / not
 ST-02 — Competent regulatory authority
                                                of conflicts.                                                              contacted
                                                Provide geographic layers, parcel boundaries or an approved
 ST-03 — GIS data custodian                                                                                                Not identified
                                                lookup procedure.
 ST-04 — Document / policy owner                Confirm current edition, effective date and amendments.                    Not identified
 ST-05 — Architect / 3D modeling specialist     Assess whether 3D visualization is useful and accurate.                    Validation needed
                                                                                                                           Responsibilities
 ST-06 — Development / AI team                  Run experiments, measure errors and document evidence.
                                                                                                                           unassigned
                                                                                                                           Official confirmation
 ST-07 — Challenge organizers / judges          Clarify evaluation criteria and allowed datasets.
                                                                                                                           needed




07 | Target Current Workflow — Interview Required
  • A specialist enters site and project details and specifies the review objective.
  • The specialist searches for potentially applicable documents, checking geographic coverage and effective dates.
  • Relevant clauses are reviewed and generic and site-specific guidance is compared.
  • Complementary provisions, genuine conflicts and missing inputs are identified.
  • Conclusions and supporting sources are recorded; issues requiring official interpretation are escalated.




                                                                                                    PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 2
<PARSED TEXT FOR PAGE: 3 / 36>
                                                                                                                     URBAN COMPASS / AGENTIC X RIYADH



This earlier sequence was a pre-interview hypothesis. The stakeholder notes and the official brief are reconciled in Sections 34-36. The actual
institutional As-Is workflow still needs user observation; the challenge specifies a proposed product journey, not proof of what practitioners do
today.


08 | Preliminary Requirements
“Preliminary” means derived from the challenge or candidate solution, not approved by an end user.

  ID                  Requirement                                                                               Priority / status
  FR-01               Accept a defined location and essential project attributes.                               High / preliminary
  FR-02               Determine spatially and temporally applicable documents.                                  Critical / preliminary
  FR-03               Show article/page, edition and source for each significant finding.                       Critical / preliminary
                      Classify a relationship as complementary, overlapping, potentially conflicting or
  FR-04                                                                                                         High / preliminary
                      needing interpretation.
  FR-05               Disclose missing data and uncertainty instead of presenting unsupported certainty.        Critical / preliminary
  FR-06               Produce a report suitable for human review.                                               High / preliminary
                                                                                                                Required challenge output for
  FR-07               Show 3D representations of interpretable geometric constraints.                           representable constraints /
                                                                                                                limited test scope

  NFR-01              Provide traceability, source transparency and reproducible findings.                      Critical / preliminary
  NFR-02              Protect location/project information and enforce access controls.                         High / needs definition
  NFR-03              Set acceptable response-time, accuracy and coverage targets.                              Undecided




09 | Data Inventory
A publicly visible source is different from a trusted, structured dataset licensed for the intended use. The links below are research
starting points. Their contents and reuse terms have not been exhaustively audited in this version.

  Candidate source                      What to check                                                                  Verification status
                                        Published regulatory documents; a 2026 architectural/design guideline
  SRC-01 — Royal Commission for                                                                                        PARTIAL — text source
                                        (Vol. I) is viewable. Applicability and controlling edition for a specific
  Riyadh City (RCRC)                                                                                                   located; coverage unproven
                                        parcel remain unverified.
                                                                                                                       PARTIAL — public-facing
                                        Official “Building Regulations Request” service for a selected parcel via
  SRC-02 — Riyadh Municipality                                                                                         service established;
                                        base map. No API or machine-readable response is proven.
                                                                                                                       integration unknown
                                        Official browsing of codes and versions; machine text extraction and           PARTIAL — browsing
  SRC-03 — Saudi Building Code
                                        reuse terms unresolved.                                                        established; reuse unverified
                                        RCRC guidance refers to a digital map for determining an urban section;        UNKNOWN — no received
  SRC-04 — GIS / zoning layers
                                        no queryable GIS layers or API obtained.                                       layers or verified API
  SRC-05 — Approved real-world          No reference set of specialist-reviewed cases and expected outcomes            UNKNOWN — no verified
  reviews                               yet.                                                                           examples
                                        Visual search of parcels and controls. Ministry guidance explains              PARTIAL — service
  SRC-06 — Spatial portal / Balady
                                        plan/parcel lookup; direct GIS access could not be completed                   documented; live
  Urban Maps
                                        programmatically.                                                              data/integration unverified
                                        Published map screenshots, survey records and property valuations for
  SRC-07 — Public records for three                                                                                    PARTIAL — three unapproved
                                        selected parcels. These are secondary/snapshot evidence, not live
  test parcels                                                                                                         cases located
                                        registry extracts.



09.1 | Audit Scope for This Round
This round is a desk review of government source availability, advertised services and required data categories. It does not include
authorized portal logins, downloading all guidelines, receiving GIS layers, reviewing content-reuse licenses or testing accuracy on
verified real cases. Therefore, overall “data readiness” cannot yet be declared.




                                                                                                    PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 3
<PARSED TEXT FOR PAGE: 4 / 36>
                                                                                                                     URBAN COMPASS / AGENTIC X RIYADH



09.2 | Evidence Log
  ID                 What the source establishes                                           What it does NOT establish
                     The RCRC library publishes guidelines, including access to the        Not completeness for all of Riyadh, applicability to any
  EVD-01
                     2026 Architectural and Design Guidelines, Volume I.                   specific parcel, or availability of ready structured data.
                     The 2026 guideline directs users to identify the relevant urban
                                                                                           Not the availability of polygon files/API or authoritative
  EVD-02             section through a digital map, then apply requirements from
                                                                                           ordering between sources.
                     both volumes.
                     Riyadh Municipality describes a building-regulations request for      Not anonymous access, entitlement or an API for
  EVD-03
                     a parcel, selected on a base map with ownership details.              programmatic use.
                     The Saudi Building Code organization offers online browsing of        Not permission for automated copying/indexing or full
  EVD-04
                     codes and editions.                                                   text suitability for RAG.
                     The Riyadh spatial portal supports parcel information and
                                                                                           Not that anonymous Shapefile exports, integration
  EVD-05             mentions Shapefile export; Balady guidance explains
                                                                                           permissions or zoning layers are available to us.
                     plan/parcel lookup.
                     A published portal screenshot identifies a parcel in Al Dhubbat,      Not plan/parcel number or valid current building
  EVD-06             code 651553173, area 474.58 m², with land use and building            controls; shown map coordinates may not represent the
                     regulations requiring verification.                                   parcel centroid.
                                                                                           Not current zoning approval; selecting polygon vertices is
                     A published survey in Al Difa identifies parcel 7/105, plan 196,
  EVD-07                                                                                   unresolved—six points give approximately twice the
                     area 9,682.50 m² and UTM Zone 38N coordinates.
                                                                                           stated rectangular area.
                     A 2026 valuation for Verdin Tower, Al Olaya refers to parcel          Area conflict: 3,212 m² in ownership document vs 3,472
  EVD-08             600/plan 1184, building-regulation area M139 and a portal             m² in portal screenshot; block identifier 14 vs 15. Neither
                     screenshot.                                                           value is approved without reconciliation.



09.3 | Minimum Dataset for One Land Parcel
  Required data                       Why it is needed                                              Current status
                                      Coordinates/boundaries or parcel ID linked to a trusted       Three documented cases found but not matched
  Parcel identity and location
                                      map; unambiguous case identification.                         to recent live official records (P-01–P-03).
  Boundaries of guideline             Official spatial test indicating which regulations apply,
                                                                                                    Unverified (GAP-02).
  coverage                            or a documented authoritative site-specific answer.
                                      Full text, issuing authority, publication/effective date,     Examples published; catalog incomplete
  Guidelines and editions
                                      area and applicable edition.                                  (GAP-01/04).
                                      Article number, page, exceptions, condition type and
  Citable clauses / conditions                                                                      Not tested programmatically on a sample.
                                      applicability scope.
  Rights to use and retain            Permission to collect, index, store and reproduce
                                                                                                    Unverified (GAP-09).
  materials                           excerpts from source documents.
  Expert-adjudicated reference        Site, applicable conditions and expected answer for
                                                                                                    Unavailable (GAP-06).
  cases                               accuracy and error evaluation.



09.4 | Acceptance Gate Before Building RAG + GIS
   • Select one parcel or test area, document its location/boundaries and the permission to use its data.
   • Obtain at least two related guidelines, documenting authority, edition, effective date and geographic scope for each.
   • Reproduce this chain: location → urban section → applicable document → article/page.
   • Obtain at least one expert-reviewed reference case; record mistakes or ambiguities without claiming a binding decision.
   • Confirm rights to access, index and quote each source; until resolved, keep testing limited.

09.5 | Evidence Sources and Review Dates
EVD-01 — RCRC regulations library (desk review, 2026-11-16): https://www.rcrc.gov.sa/types/regulations-ar/
EVD-02 — Architectural and Design Guidelines, Vol. I (2026); document text reviewed but not comprehensively inspected visually:
https://www.rcrc.gov.sa/static/app/uploads/2026/06/Artery_Manual_Volume1_20260619.pdf
EVD-03 — Riyadh Municipality, Building Regulations Request service (desk review, 2026-11-16):
https://www.alriyadh.gov.sa/ar/services/40?mainServiceCode=2



                                                                                                     PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 4
<PARSED TEXT FOR PAGE: 5 / 36>
                                                                                                                  URBAN COMPASS / AGENTIC X RIYADH



EVD-04 — Saudi Building Code, live browsing (desk review, 2026-11-16):
https://www.sbc.gov.sa/ar/BC/Pages/BuildingCode/live_browsinghome.aspx

10 | Readiness Gap Register
  ID              Gap / what must be proven                                          Impact                                Status
                  Catalog guidelines needed for the test area and their              A missing source may invalidate
  GAP-01                                                                                                                   Open
                  controlling editions.                                              findings.
                  Approved method for mapping coordinates to a guideline’s           Prevents accurate applicability
  GAP-02                                                                                                                   Critical / open
                  area of applicability.                                             analysis.
                                                                                     Risk of unauthorized
  GAP-03          Clear policy for documentary hierarchy and conflict resolution.                                          Critical / open
                                                                                     interpretation.
  GAP-04          Update process and index of effective and withdrawal dates.        Risk of using obsolete editions.      Open
                                                                                     Integration may fail or be
  GAP-05          Validate service interfaces and conditions of use.                                                       Open
                                                                                     prohibited.
                                                                                     No meaningful accuracy
  GAP-06          Expert-reviewed benchmark test cases.                                                                    Open
                                                                                     measure.
                                                                                     Risk of wasted development
  GAP-07          Define 3D inputs and its practical value.                                                                Open
                                                                                     effort.
                                                                                     Risk of unauthorized
  GAP-08          Identify authority for approvals and ambiguous decisions.                                                Open
                                                                                     automated decisions.
                  Confirm actual authorization to index/store regulatory and         Risk of unpermitted content           Open — terms review
  GAP-09
                  map content automatically.                                         use.                                  needed
                                                                                                                           Partially open — three
                  Define minimum parcel identity data and obtain a real test         Cannot reliably link parcel to
  GAP-10                                                                                                                   published candidates,
                  record.                                                            rules.
                                                                                                                           no live registry match
                  P-03: reconcile portal vs ownership area (3,472 vs 3,212 m²)       Unreliable site-area/building-
  GAP-11                                                                                                                   Critical / open
                  and block 15 vs 14.                                                mass calculations.
                  P-02: reconstruct parcel polygon from survey vertices; select      Incorrect parcel area, especially
  GAP-12                                                                                                                   Critical / open
                  relevant vertices and verify area/projection.                      dangerous for 3D.
                  Obtain fresh reproducible portal/Balady output for all three       Old screenshots and valuations
  GAP-13          parcels (documented manual lookup or authorized                    cannot establish today’s              Critical / open
                  integration).                                                      controls.
                                                                                     Cannot substantiate
                  For each parcel, obtain current building rules, edition and the
  GAP-14                                                                             applicability or conflicts for a      Critical / open
                  coverage layer.
                                                                                     specific parcel.




11 | Gap Closure Rule
Close a gap only when we have: (1) evidence or a test result; (2) the verifier’s name; (3) the verification date; (4) the scope and
limits of validity; and (5) implications for the project decision. Finding a URL does not close a data-quality or integration gap.

12 | Business Rules and Interpretation
Regulatory constraints must be separated from what a language model can summarize. The system must not prioritize one
guideline over another without a trustworthy basis.

  ID                Open question                                                                    Verification path
  RULE-01           Does a document have a defined geographic scope, and how is it proven?           Document + map + competent authority
  RULE-02           Which edition applies on the project’s review date?                              Edition history + effective dates
                    When is a difference a genuine conflict rather than a special case or a
  RULE-03                                                                                            Specialist-reviewed examples
                    complement?
  RULE-04           Who decides ambiguity or exceptions?                                             Decision rights + human escalation
  RULE-05           How should missing location information be handled?                              Stop and request missing details




                                                                                                 PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 5
<PARSED TEXT FOR PAGE: 6 / 36>
                                                                                                                     URBAN COMPASS / AGENTIC X RIYADH




13 | Technical Options — Not Approved
These are candidates for validation, not commitments to vendors or libraries.

  Component                             Role                                                  Evidence required
                                        Retrieve relevant clauses with edition/page
  Documents + RAG                                                                             Retrieval precision and preservation of exceptions.
                                        citations.
  Agent / workflow orchestrator         Choose query, validation and escalation steps.        Restricted tools and reduced unsupported findings.
                                        Determine whether a site falls inside an              Authoritative spatial source and explicit precision
  GIS / spatial query
                                        applicable coverage polygon.                          limits.
                                        Check numerical conditions and deterministic
  Rule engine                                                                                 Formal rules validated against authoritative text.
                                        cases.
  3D visualization (bounded             Visualize height, building mass and spatial
                                                                                              Ability to derive geometry and value to users.
  deliverable)                          limitations.

                                        Show a finding, its evidence and unresolved
  Review UI and report                                                                        Comprehensibility and review trail.
                                        issues.




14 | Proposed Experiment Workflow
   • 1. Capture location and project data, and validate completeness.
   • 2. Run a spatial query for candidate coverage areas—or supply manually selected extents for an experimental case.
   • 3. Retrieve relevant guideline clauses with edition and page metadata.
   • 4. Apply explainable rules to selected clauses, documenting possible conflicts.
   • 5. Return an advisory result with sources, missing inputs and escalation flags.
   • 6. Generate a 3D view only when verified geometric rules are available.
ARCHITECTURAL PRINCIPLE — AI may support search and preliminary interpretation. It cannot replace the competent
authority’s binding regulatory determination.

15 | Risks and Dependencies
  ID                    Risk                                                          Candidate mitigation
                                                                                      Store authority, edition and effective date; abstain when
  RISK-01               Outdated or incomplete documents.
                                                                                      coverage is incomplete.
  RISK-02               Incorrect interpretation of spatial applicability.            Validate GIS on known cases; disclose confidence and limits.
  RISK-03               Hallucinated regulatory interpretation.                       Short precise citations, specialist review, no binding decisions.
  RISK-04               Overbuilding 3D at the expense of the core challenge.         Technical/value gate before 3D implementation.
  RISK-05               No verified evaluation cases.                                 Request reference examples and log human adjudications.
                        Publication or reuse restrictions on location/source
  RISK-06                                                                             Review licensing and privacy early.
                        data.




16 | Validation Plan and Metrics
  Area                                   Initial proposed test / measure
  Document applicability                 Compare the document set returned by the system against an expert’s review for selected sites.
  Citations                              Every significant finding has an openable document name, edition and article/page reference.
  Conflict detection                     Test complementary, conflicting and ambiguous examples and measure classification accuracy.
                                         Deliberately omit parcel/document/attribute information; verify the system does not invent confident
  Handling missing data
                                         answers.
  Document updates                       Change a guideline edition in the test environment and confirm results change or a review is triggered.
  3D for representable
                                         Compare generated geometry, massing and heights against a documented numerical constraint.
  constraints


Numerical targets and sample sizes should be set only after understanding the data, cost of errors and specialist feedback.


                                                                                                     PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 6
<PARSED TEXT FOR PAGE: 7 / 36>
                                                                                                                 URBAN COMPASS / AGENTIC X RIYADH




17 | Start Gates — Go / Conditional / No-Go
  • Gate A — Define one specific test case, its document set and human validator.
  • Gate B — Establish an official/trusted applicability source and a citable document edition.
  • Gate C — Reproduce one difficult end-to-end case without hidden assumptions.
  • Gate D — Demonstrate early evaluation against reviewed cases and show failures/uncertainty clearly.
  • Gate E — Decide explicitly whether to expand scope, run another experiment or discard a low-value feature.

18 | Next Action Plan
 Priority       Short action                                                            Completion criterion
                                                                                        Document names, editions, sources and geographic
 P0             Inventory two or three guidelines for a selected test area.
                                                                                        scope.
 P0             Learn how reviewers establish applicability to a parcel.                Verified example or documented procedure.
 P0             Obtain one verified example of guideline overlap/conflict.              Specialist review confirms the correct handling.
 P1             Assemble a small set of location questions and test cases.              Measurable reference inputs and outputs.
 P1             Test RAG + spatial lookup + review report.                              Reproducible evidence chain.
                Choose one or two source-backed geometrically                           Documented constraint, input measurements,
 P1
                representable constraints for the 3D demonstration.                     boundary conditions and conceptual rendering.

                Build a site-specific edition/evidence log and test access to           Documented link, access result and actual inputs/outputs
 P0
                building regulations.                                                   —or precise reason access failed.




19 | Decision Log
 ID                 Decision / principle                                                        Status / basis
 DEC-01             Maintain a living document before starting development.                     Agreed in discussion — 16 Nov 2026
 DEC-02             Separate facts from assumptions and track gaps.                             Working principle adopted in this dossier.
 DEC-03             Do not treat RAG alone as a solution to spatial applicability.              Initial architecture direction requiring validation.
                    Original proposal (superseded): treat 3D as optional. The
                                                                                                SUPERSEDED on 19 Nov 2026 after official
 DEC-04             official challenge brief requires a 3D model for representable
                                                                                                brief visual review (PDF p.10).
                    conditions.

                    Start the data audit with official sources; distinguish browsing,
 DEC-05                                                                                         Working decision — 16 Nov 2026
                    programmatic access and readiness.
                    Select three published parcels (Al Dhubbat, Al Difa, Al Olaya) as           16 Nov 2026 — sample selection, conditionally
 DEC-06
                    separate audit cases, not regulatory decisions.                             ready.
                    Do not adopt conflicting area/use/building-regulation figures without
 DEC-07                                                                                         16 Nov 2026 — data-quality gate for samples.
                    an authoritative reconciliation and human review.
 DEC-08             Prioritize discovery of the actual current urban-regulation                 Agreed focus — 18 Nov 2026; validation
                    review workflow and data handoffs before selecting RAG,                     meeting is planned, not completed.
                    agents or 3D solutions.



20 | Open Questions for Upcoming Interviews
  • Q-01: Who is the primary user: regulatory reviewer, architect or property developer?
  • Q-02: What is the smallest geographical area or project category we can cover reliably?
  • Q-03: How do specialists obtain building regulations for a given parcel today? Is there a data interface?
  • Q-04: Which documents are in force, and how can their updates and spatial boundaries be established?
  • Q-05: Are there documented real examples of overlapping or conflicting guidelines?
  • Q-06: What level of human intervention in verification is acceptable?
  • Q-07: Are height, setbacks and land-use data enough to create a useful 3D model?
  • Q-08: What constraints and expectations do Agentic X organizers have for data and demonstrations?


                                                                                                 PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 7
<PARSED TEXT FOR PAGE: 8 / 36>
                                                                                                                  URBAN COMPASS / AGENTIC X RIYADH




21 | Reference Links and Research Starting Points
Candidate references discussed so far. Their presence alone does not establish coverage, completeness or reuse permission.
   • https://www.rcrc.gov.sa/types/regulations-ar/
   • https://www.alriyadh.gov.sa/regulations
   • https://alriyadh.gov.sa/ar/services/40?mainServiceCode=2
   • https://sbc.gov.sa/Ar/BuildingCode/Pages/Regulations.aspx

22 | Changelog
  Version             Date                    Change

                                              Initial dossier: problem, scope, stakeholders, requirements, candidate sources, gaps, risks,
  v0.1                16 Nov 2026
                                              experimental architecture and next steps.
                                              Started a desk-based data audit; updated SRC-01–05, added EVD-01–04, minimum inputs,
  v0.2                16 Nov 2026
                                              acceptance tests, GAP-09/10 and DEC-05. No claim of completed audit.
                                              Added test parcels P-01–P-03; updated sources/evidence, GAP-10 and GAP-11–14; added parcel
  v0.3                16 Nov 2026
                                              audit cards and evidence limitations.
                                              Translated the full living dossier into English without changing the underlying verification statuses,
  v0.3 EN             16 Nov 2026
                                              decisions or evidence.
  v0.4 EN             16 Nov 2026             Mapped publicly documented municipal/Balady request steps; separated building-
                                              regulation request, survey, design and permit review; logged critical unknowns and
                                              interview questions.
  v0.5 EN             16 Nov 2026             Recorded participant observation of Madinty access; separated mobile app, municipal
                                              parcel service, and Balady Urban Maps; added GAP-19–20.
  v0.6 EN             16 Nov 2026             International precedent review and candidate professional outreach contacts;
                                              interviews not yet conducted.
  v0.7 EN             17 Nov 2026             Proposed lean team tooling, operating cadence, initial backlog and hackathon eligibility
                                              checks.
  v0.8 EN             18 Nov 2026             Added structured stakeholder discovery meeting guide, role-specific probes, test-parcel
                                              prompts, evidence checklist and interview capture sheet; no new interviews or
                                              verifications claimed.
  v1.0 EN             19 Nov 2026             Incorporated visually inspected 13-page official challenge brief and participant-supplied
                                              meeting notes; corrected mandatory 3D and permitted-use gate; added evidence/gap
                                              crosswalk.
  v1.3 EN             19 Nov 2026             Team-confirmed use of Claude Code for software delivery; proposed task execution,
                                              review and demo hardening workflow. No architecture validation implied.



23 | Session Update Template
Apply this template after each discussion, retaining the decision date and implications for other sections.

  Field                             What to capture in the next update
  Session / date                    Topic discussed and its date.
  New information                   What changed? Verified observation or preliminary inference?
  Evidence                          URL, document, interview, query or test and its result.
  Affected gap                      Related GAP, HYP or FR ID and impact.
  Decision / next action            Accountable person and testable completion criterion.




                                                                                                   PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 8
<PARSED TEXT FOR PAGE: 9 / 36>
                                                                                                              URBAN COMPASS / AGENTIC X RIYADH




24 | Evidence Confidence Levels
  Label                  Meaning                                                  Permitted use
                         Recheckable evidence, clear source and defined
  VERIFIED                                                                        May support decisions only within the established scope.
                         validity conditions.
  PARTIAL                Some of the claim is supported or coverage is limited.   Proceed conditionally and disclose limits.
  UNKNOWN                Insufficient verification has been performed.            Open question; not an established fact.
                         A required component prevents the proposed
  BLOCKED                                                                         Corrective action or scope reduction is needed.
                         workflow.




25 | Three Test Parcels — Data Audit v0.3
Date: 16 November 2026. Purpose: test data sufficiency using three publicly documented cases. These are neither verified current
property records nor parcel-level regulatory decisions.

25.1 | Selection Method
Three cases were chosen with publicly identifiable parcels and differing limitations: (1) incomplete spatial attributes, (2) a survey
and coordinates requiring reconciliation, and (3) conflicting values from different records. The goal is to test the information chain:
location → parcel → land use/building rules → applicable guidelines → evidence-backed conclusion.

  ID            Neighborhood / parcel                 Published information                                 Readiness
                                                      474.58 m²; spatial portal screenshot; parcel and      PARTIAL — reference location;
  P-01          Al Dhubbat — code 651553173
                                                      plan numbers unavailable.                             building rules unknown
                                                      9,682.50 m²; survey with boundaries and UTM           PARTIAL — geometry needs
  P-02          Al Difa — parcel 7/105, plan 196
                                                      Zone 38N coordinates.                                 validation; rules unverified
                                                      Verdin Tower; portal screenshot and valuation         CONFLICT — mismatched area and
  P-03          Al Olaya — parcel 600, plan 1184
                                                      mentioning M139.                                      block number



25.2 | P-01 — Al Dhubbat: Should the Answer Stop When Data Is Missing?
Source: publicly shared screenshot from Riyadh Municipality’s spatial portal. Parcel code 651553173 and area 474.58 m². Displayed
fields show parcel number “Null,” plan number unavailable, land uses needing verification and building regulations requiring
municipality review.
Map reference coordinates printed at the bottom: (24.670722947, 46.724440455). They come from the map screen and do not
prove the point is at the center of the parcel polygon.
Acceptance test: return “Insufficient information,” identify the verifying authority and list missing fields. Never invent building
heights or applicable regulations.
Evidence: https://uploads.adeer.com/docs/wadq-riyadh/building_system/05.pdf

25.3 | P-02 — Al Difa: Verify Geometry Before Generating 3D
Source: published land survey. Parcel 7/105, plan 196, stated area 9,682.50 m², length 193.65 m, width 50 m, with WGS84 / UTM
Zone 38N and a table of survey coordinates.
Preliminary arithmetic: 193.65 × 50 = 9,682.50 m². Treating all six coordinates as one polygon gives approximately 19,365 m²,
almost twice the stated area. Using vertices 1, 2, 3 and 6 yields geometry close to the stated area. The original diagram and a survey
specialist must establish the correct boundary before it is accepted.
Approximate display-only reference location derived from vertices 1, 2, 3 and 6: (24.581341, 46.818056). This is a calculated
reference point, not municipality-approved coordinates or a substitute for verifying the plan.
Acceptance test: reject geometry when computed area differs from declared area beyond an approved tolerance; record coordinate
reference system, transformations and source; never propagate an incorrect footprint into 3D.
Evidence: https://soum.tech/api/assets?
name=%2Fproduct_attachments%2F2025%2F5%2F29%2F46921070733040309%2F%D8%A7%D9%84%D8%B1%D9%81%D8%B9+
%D8%A7%D9%84%D9%85%D8%B3%D8%A7%D8%AD%D9%8A.pdf




                                                                                                PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 9
<PARSED TEXT FOR PAGE: 10 / 36>
                                                                                                                         URBAN COMPASS / AGENTIC X RIYADH



25.4 | P-03 — Al Olaya: Conflicting Data Across Sources
Source: a published 29 March 2026 valuation report for Verdin Tower in Al Olaya. It identifies parcel 600 and plan 1184 and
mentions building-regulation area M139. That mention is not adopted as a current official determination without rechecking.
Observed conflict: title-document area is 3,212 m² versus 3,472 m² in the spatial-portal screenshot (difference: 260 m²). The block
number is 14 in the document table but 15 in a footnote/portal screenshot. Another report identifies parcel 14; therefore, title deed
and subdivision identifiers need reconciliation before property identity can be fixed.
Earlier published valuation coordinates are approximately (24.694889, 46.681444). A different report contains different
coordinates; treat this point as a visual reference, never proof of legal parcel boundaries.
Acceptance test: extract each source separately, flag conflicting attributes, show source and date, and request a determination from
a competent authority instead of selecting the most convenient value.
Primary evidence: https://musharaka.sa/wp-content/uploads/2026/03/Estanad-AR-valuation-reports-31-Dec-2025.pdf
Coordinate comparison: https://musharaka.sa/wp-content/uploads/2025/05/Musharaka-REIT-Evaluation-Abaad-H2-2024-AR.pdf

25.5 | Readiness Test Card for Each Parcel
  Test                                 P-01 Al Dhubbat                            P-02 Al Difa                          P-03 Al Olaya
  Parcel identity                      Code only                                  Parcel + plan                         Parcel + plan; block conflict
  Current authoritative area           No; historical screenshot                  No; published survey                  No; 260 m² discrepancy
  Approved boundaries /                                                           Survey drawing needs
                                       Not available                                                                    No current GIS polygon
  geometry                                                                        reconciliation
                                                                                                                        Screenshot: mixed / residential–
  Current land use                     Needs verification                         Unverified
                                                                                                                        commercial
                                                                                                                        M139 cited in valuation; needs
  Current building regulations         Municipality review required               Unverified
                                                                                                                        confirmation
  Applicable guidelines /
                                       Unverified                                 Unverified                            Unverified
  editions
  Acceptable outcome today             Request missing inputs                     Verify geometry first                 Escalate source conflict



25.6 | Experimental Closure Plan — No API Assumptions
  Priority          Action                                                                 Closure criterion
                    Search each parcel in Balady Urban Maps or the Riyadh
                                                                                           Repeatable parcel identifier, updated attributes and extraction
  1                 Municipality portal and document a recent screenshot and its
                                                                                           date.
                    date.
                    Obtain an authoritative reconciliation for P-03 area/block and         Match or documented explanation of discrepancy,
  2
                    have a surveyor review P-02 geometry.                                  acknowledged by a specialist.
                    Get current building rules for each parcel from an official            Rule/guideline, edition, effective date and traceable coverage
  3
                    service and match them to published guidelines.                        evidence.
                    Test three safe stopping conditions: missing data, geometry            No categorical regulatory recommendation without sufficient
  4
                    mismatch and conflicting source values.                                evidence and an authoritative resolution.



25.7 | Official Channels for Follow-up
Riyadh Municipality spatial portal: https://rmp.alriyadh.gov.sa/ar/gis-portal
Urban Maps, Ministry of Municipalities and Housing: https://momah.gov.sa/ar/node/15098
Urban Maps user guide:
https://momah.gov.sa/sites/default/files/2025-08/dlyl%20almstkhdm%20lkhdmt%20alkhrayt%20alhdryt%20-%20almstfyd.pdf
Parcel Building Regulations Request: https://www.alriyadh.gov.sa/ar/services/40?mainServiceCode=2
AUDIT LIMITATION — This was a paper-based desk audit, not confirmed authorized live access to all three parcels. No API
entitlements have been established and applicable regulations were not comprehensively verified as of the stated
documentation date.




                                                                                                          PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 10
<PARSED TEXT FOR PAGE: 11 / 36>
                                                                                                                    URBAN COMPASS / AGENTIC X RIYADH




26 | As-Is Workflow Research — Official-Service Evidence, Not Yet Field-Validated
Research date: 16 November 2026. Scope: public service descriptions from Riyadh Municipality, published Balady user-guide
workflow text and the RCRC description of area-specific planning codes. This is a documentary reconstruction, NOT a verified
narrative of an individual architect’s daily practice and NOT a statement that all parcels use one route.

26.1 | Three Related Workflows Must Not Be Collapsed
 Workflow / purpose                                  Documented evidence                                Do not assume
                                                     Riyadh Municipality has a “Building
                                                                                                        Do not assume this returns every specialized
 A. Obtain building regulations for a land           Regulations Request” service: applicant
                                                                                                        architectural guideline, all conflict-resolution
 parcel                                              selects the parcel on a base map and enters
                                                                                                        rules, or an open API.
                                                     property details.
                                                     Balady survey-decision guide documents
                                                     selection of municipality, application purpose,    Do not assume source polygons or exact
 B. Establish parcel / survey identity
                                                     ownership-document type and reviewing              coordinates are public, current or reusable.
                                                     route, with an engineering office.
                                                     Balady’s 2026 permit guide documents the
                                                     applicant’s use of a pre-existing survey           Do not assume this guide fully explains the
 C. Design and apply for building permit             decision or requesting one via an engineering      technical reasoning the designer/reviewer
                                                     office, choosing a design office, and              performs behind the scenes.
                                                     submitting attachments.

26.2 | Evidence-Based Process Map
 Step                                    Actor / evidenced action             Input -> output                        Verification status
                                         Applicant / owner: selects parcel
                                                                              Parcel location and property
                                         in municipality’s Building                                                  Published service steps; actual
 W-01                                                                         details -> request for building
                                         Regulations Request service and                                             response not obtained.
                                                                              regulations.
                                         enters ownership data.
                                         Applicant + survey professional /
                                         engineering office: submits          Ownership evidence and site
                                         survey decision request using        information -> submitted survey-       Balady user guide; no live sample
 W-02
                                         municipality, purpose and            decision request / reviewed            verified.
                                         ownership details; selects review    decision.
                                         route.
                                         Applicant: starts building permit
                                                                              Applicant identity + survey-
                                         in Balady; uses an existing survey                                          2026 Balady guide; specific
 W-03                                                                         decision choice -> permit-process
                                         decision OR requests survey                                                 applicability depends on case.
                                                                              branch.
                                         through engineering office.
                                         Applicant: selects design
                                         engineering office and supplies      Office selection + attachments ->      2026 Balady guide; office
 W-04
                                         attachments; request goes to         engineering-office work item.          technical work not observed.
                                         office.
                                         Engineering office: prepares
                                         design/submission against            Building regulations + selected        WORKING HYPOTHESIS; detailed
 W-05                                    applicable rules; specialty          codes + design documents ->            rule-discovery practice is
                                         guidelines may add spatial/design    permit submission.                     unknown.
                                         conditions.
                                         Authority / competent reviewer:
                                                                                                                     Generic permitting is evidenced;
                                         permitting route evaluates
                                                                              Submitted design and documents         decision rules, handoffs and
 W-06                                    submission;
                                                                              -> correction / review / decision.     timing not validated for target
                                         corrections/approvals depend on
                                                                                                                     case.
                                         applicable process.

26.3 | Critical Finding: A Fast Existing Service Changes the Value Proposition
Riyadh Municipality advertises an expedited “Madinty” route that reduces the building-regulations request to 180 seconds for
properties for which building-regulation systems have already been issued under the conditions. The regular service web page also
displays a five-business-day duration. These describe different stated contexts and MUST NOT be treated as a single guaranteed
turnaround time. Neither statement establishes the time required for multi-guideline interpretation or design review.
Implication: Urban Compass must NOT justify itself by claiming that users cannot obtain parcel building regulations. Test whether
the unmet need is instead discovering all specialized, location-dependent documents, reconciling editions, comparing clauses,
explaining ambiguities and preparing traceable review material.


                                                                                                     PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 11
<PARSED TEXT FOR PAGE: 12 / 36>
                                                                                                               URBAN COMPASS / AGENTIC X RIYADH



26.4 | A Fourth Evidence Stream: Area-Specific Design Codes
RCRC’s published guidance describes a geographically bounded architectural/design code in the central commercial corridor
(Orouba Road to Northern Ring Road). RCRC also publishes urban-code guidance for Wadi Hanifah with distinct urban transect
categories (for example T4.2). This supports investigating site-dependent codes; it does NOT prove which codes apply to any of the
three chosen test parcels or which authority resolves a contested overlap.

26.5 | What We Know vs. What We Still Do Not Know
 Question                                         Evidence level                                   Why it matters
 Can a user request building regulations for a                                                     Some retrieval is already available; avoid
                                                  DOCUMENTED public service
 parcel?                                                                                           duplicating it.
 Does the service return a complete, date-
 specific list of ALL applicable special          UNKNOWN                                          This is a possible real data and workflow gap.
 guidelines?
 How does an architect search and prioritize
                                                                                                   Core activity that the challenge describes but
 municipal, RCRC, national and project-specific   UNKNOWN — interview required
                                                                                                   public service screens do not explain.
 sources?
 Who decides when two clauses appear                                                               Prevents unauthorized legal/technical
                                                  UNKNOWN — authority mapping required
 inconsistent?                                                                                     assertions.
 What exactly appears in the official parcel                                                       Needed to decide whether RAG/agent adds
                                                  UNKNOWN — sample output required
 building-regulations output?                                                                      any new value.
 How much time or rework is actually spent on                                                      Needed to establish a measurable problem
                                                  UNKNOWN — field measurement required
 interpretation?                                                                                   and success metric.

26.6 | Data Handoffs to Investigate During Interviews
                                                  Example records / evidence to request
 Handoff                                                                                           Owner to contact
                                                  (anonymized or permissioned)
                                                  Parcel identifier, request screenshot,
 Property owner -> municipality                   submitted property/ownership fields, final       Service owner / applicant.
                                                  building-regulations response.
                                                  Survey decision, approved plan, parcel
 Surveyor -> designer                             geometry, reference date and applicable          Licensed surveyor / engineering office.
                                                  constraints.
                                                  Document/version list, boundary map,
 Regulation custodian -> designer                                                                  RCRC/municipality/regulatory owner.
                                                  amendments, interpretations and exceptions.
                                                  Design submission checklist, rule-by-rule
 Designer -> permit reviewer                      compliance worksheet and returned                Architect / permitting reviewer.
                                                  comments.
                                                  Annotated corrections, explanation of
 Reviewer -> applicant/designer                   governing clause, escalation and approval        Competent reviewer / owner.
                                                  outcome.

26.7 | Questions for the First Domain Interview
  • Can you walk through ONE completed real Riyadh case, from receiving land details to receiving design comments or approval?
  • What exact document or screen tells you the parcel’s building regulations? Can we inspect a redacted example?
  • After obtaining the system-of-building response, which OTHER urban guidelines do you check, and how do you discover them?
  • What sources are considered controlling? Where is the priority or applicability rule written, and who answers when two
  sources seem inconsistent?
  • Which site/project attributes alter the answer (use, frontage, district, project status, date, height, road width, etc.)?
  • How do you know a guideline was replaced or amended? What evidence do you retain?
  • Give one actual past case of overlap, exception, or contradictory requirements and its documented resolution.
  • Which step consumes time or produces rework? How frequent are these cases? Can we measure it from logs?
  • What form does the reviewer want as output: exact clauses, applicable-map overlay, checklist, design comments, or
  something else?
  • What may be shown or reused for a hackathon demonstration without disclosing owner/private data?




                                                                                                PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 12
<PARSED TEXT FOR PAGE: 13 / 36>
                                                                                                              URBAN COMPASS / AGENTIC X RIYADH



26.8 | New Discovery Gaps and Gates
 ID                                  Open gap / required evidence         Closure test                        Owner (candidate)
                                     Unverified as-is decision steps      Observe one documented case
 GAP-15                              within engineering offices and       end-to-end and reconcile it with    Architect / reviewer
                                     specialist review.                   the public-service workflow.
                                     Unknown output
                                                                          Inspect a permissioned response
                                     schema/content and access
 GAP-16                                                                   with date, parcel ID and rule       Municipality service owner
                                     rights for Riyadh building-
                                                                          references.
                                     regulations response.
                                     Unproven user pain and value         Record actual bottleneck,
 GAP-17                              beyond existing fast government      frequency and baseline handling     End user + team
                                     service.                             time from ≥2 real case examples.
                                                                          For one confirmed parcel, obtain
                                     Unclear relation between
                                                                          and verify complete effective
 GAP-18                              standard parcel rules and                                                Regulatory + GIS owners
                                                                          document list and any overlap
                                     RCRC/specialized area guidelines.
                                                                          decision.

26.9 | Decision for the Next Session
Continue PROBLEM DISCOVERY, not software design. Priority 1: obtain one anonymized actual Building Regulations Request result
and interview an architect who used it. Priority 2: ask how special urban codes and revisions enter the review. Priority 3: compare
the current process with the hackathon challenge and refine the problem statement. Do not claim any newly discovered gap is a
user-validated pain point yet.

26.10 | Sources Reviewed (16 Nov 2026)
W-EVD-01 — Riyadh Municipality, Building Regulations Request service: — Open official source
W-EVD-02 — Municipality announcement, expedited Madinty building-regulation request (eligible already-issued properties): — Open official source
W-EVD-03 — Balady, 2026 applicant guide for building permit: — Open official source
W-EVD-04 — Balady, applicant guide for survey decision: — Open official source
W-EVD-05 — RCRC architectural guidance FAQ: — Open official source
W-EVD-06 — RCRC Wadi Hanifah T4.2 guide description: — Open official source


27 | Access-Path Reality Check — Madinty vs. Parcel Data Research
Research and participant observation: 16 November 2026. Focus: the research team needs to inspect parcel-related data and the
current regulatory workflow, not to file a building permit or use an owner-specific transaction.

27.1 | Participant Observation — What Was Actually Tested
A team participant installed the Riyadh Municipality Madinty mobile application and reported that it did not appear useful for the
research task. No screen recording, exact navigation steps, account permissions or reproducible error was provided; this
observation does not establish that the feature is absent for all users or eligible properties. Record the route as "Not useful in the
participant’s exploratory session; access/scope unresolved."

27.2 | Official Access-Path Distinctions
Channel / service                   Published purpose                    Relevance to discovery              Evidence / limitation
                                                                         Low as a generic,                   One team user did not find a
                                    General municipal transactions,
Madinty mobile app                                                       unauthenticated document/GIS        useful path; no universal
                                    licensing and inquiries
                                                                         audit entry point                   availability claim
                                    Municipality announces 180-
                                                                         Potential source of an authentic
Expedited Building Regulations      second flow for properties with                                          Not an unrestricted all-Riyadh
                                                                         response, only if access and
Request in Madinty                  previously issued building                                               parcel rules interface
                                                                         eligibility established
                                    regulations
                                                                                                             Ownership-dependent service;
                                    Select land on base map and          Relevant to current practitioner
Municipality Building Regulations                                                                            public page lists up to five
                                    enter ownership details to issue     workflow and authentic response
Request (web)                                                                                                working days; not an open GIS
                                    parcel building regulations          documents
                                                                                                             API




                                                                                               PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 13
<PARSED TEXT FOR PAGE: 14 / 36>
                                                                                                             URBAN COMPASS / AGENTIC X RIYADH



                                  Official public map for land plots,
                                  attributes and building
                                                                        Preferred next public-data         Need to test actual parcels and
Balady Urban Maps (web)           conditions; no supporting
                                                                        exploration test                   capture exact displayed fields
                                  documents required per service
                                  description
                                                                                                           Public description does not
Riyadh Municipality GIS portal    Search and inquire about land         Secondary direct parcel lookup     establish complete parcel
(web)                             plots, use and status                 test                               coverage or automatic access to
                                                                                                           authoritative regulation layers

27.3 | Revised Practical Test — Observe the As-Is Information Handoff
   1. Open Balady Urban Maps using the public service page. Search one of P-01, P-02 or P-03 by plan / parcel ID when available, or
   navigate to its known neighborhood.
   2. Capture which fields are actually displayed: identifier, location, area, land use, building conditions, source/refresh date, and
   any links to regulation text. If a field is absent, log that absence explicitly.
   3. Repeat the same lookup in Riyadh Municipality's spatial portal if possible. Record portal availability, sign-in requirements and
   differences in identifiers/attributes.
   4. Distinguish "visible on screen" from "downloadable structured data", "officially authoritative for a named project", and
   "permitted for automated indexing".
   5. Ask a practicing Riyadh architect whether these outputs are actually used to identify controlling rules, and what additional
   documents or official responses they must obtain.
   6. Preserve screenshots only when permissible; anonymize identifiable property-owner or applicant information.




                                                                                              PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 14
<PARSED TEXT FOR PAGE: 15 / 36>
                                                                                                                    URBAN COMPASS / AGENTIC X RIYADH




27.4 | Evidence, Gaps and Decisions
Reference                                        Recorded observation / open issue                   Closure condition
OBS-01                                           Participant reports no useful path found in         Record exact screen/route and whether
                                                 Madinty for the research goal.                      access is tied to eligibility; do not generalize.
GAP-19                                           No confirmed public route producing current         Reproduce a lookup with field names,
                                                 building regulation fields for any of the three     timestamp, source and evidence image or
                                                 test parcels.                                       response.
GAP-20                                           Whether the published map result includes all       Compare one public parcel result with area-
                                                 special-area design guidelines remains              specific RCRC guidance and practitioner
                                                 unknown.                                            review.
DEC-08                                           Treat Madinty as a transactional channel            Prioritize Balady Urban Maps and municipal
                                                 rather than the default exploratory data-audit      GIS portal for public discovery; keep official
                                                 tool.                                               request service as a later case study.

27.5 | Primary Official References (checked 16 Nov 2026)
Madinty app description — https://alriyadh.gov.sa/ar/content/madinati

Municipality expedited service notice — https://rmp.alriyadh.gov.sa/ar/new/initiatives/riyadh-simplifies-building-permit-180-seconds-madinty-app

Building Regulations Request (municipality) — https://alriyadh.gov.sa/ar/services/40?mainServiceCode=2

Balady Urban Maps service (ministry) — https://momah.gov.sa/ar/e-services/urban-maps

Riyadh Municipality GIS portal — https://rmp.alriyadh.gov.sa/ar/gis-portal




                                                                                                   PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 15
<PARSED TEXT FOR PAGE: 16 / 36>
                                                                                                                 URBAN COMPASS / AGENTIC X RIYADH




28 | International Precedents & Expert Outreach — Discovery Only
Desk research: 16 November 2026. Aim: learn how other jurisdictions discovered the real planning-service problem, acquired and
governed data, mapped sites to rules, documented updates, and measured accuracy. None of the examples below establish the
regulations, availability of GIS layers, or professional workflow for Riyadh.

28.1 | Relevant International Cases
 Reference                                       What is evidenced                                  Question for Urban Compass / limitation

                                                 Digital planning guidance/services for local       How are planning policies converted into
                                                 planning authorities. Its service disclosure       explainable steps? Which map layers are
 INT-01 | PlanX / Open Systems Lab, UK
                                                 explicitly cites planning GIS data and back-       mandatory? UK rules and datasets do not
                                                 office integrations as constraints.                transfer to Saudi Arabia.

                                                 Government data platform standardizes and          How do teams decide a dataset is trustworthy,
 INT-02 | MHCLG Planning Data Platform,          publishes spatial planning datasets through        standardized, and current? England has a
 England                                         downloads and an API; source provenance and        mature open-data ecosystem that cannot be
                                                 data quality are part of the design.               assumed in Riyadh.

                                                 Bayside Council piloted a site-specific AI         How are site-specific policies assembled and
 INT-03 | Planning Pathfinder / Archistar, NSW   planning guidance tool; other NSW councils         checked? It is advisory, not a formal decision.
 Australia                                       publish similar site-specific guidance and point   No claim that its internal AI architecture is
                                                 to statutory instruments used.                     known.

                                                 URA uses geospatial 2D/3D planning and
                                                                                                    What is the minimum spatial dataset before 3D
                                                 precedent search. A public 2026 symposium
 INT-04 | ePlanner / URA Singapore                                                                  is useful? ePlanner is for Singapore agencies,
                                                 abstract describes 200+ data layers, 50 tools
                                                                                                    not a public Riyadh API.
                                                 and cross-agency usage.


28.2 | Publicly Identified People and Contact Channels
These are research and outreach candidates, not existing contacts, hackathon partners or stakeholders who agreed to help. Send no owner-
identifying parcel information unless the recipient and permissions are verified.


 Priority / target                               Public professional connection                     Reach-out route / proposed ask

                                                                                                    PlanX enquiries@planx.uk. Ask about
                                                 Listed on Open Systems Lab’s official team
 A — Silvia Pau, PlanX product lead                                                                 converting overlapping planning rules into
                                                 page.
                                                                                                    testable guidance and initial service discovery.

                                                 Named as an ePlanner presenter at World            Kelvin_LI@ura.gov.sg (public symposium
 A — Kelvin Li, URA Design & Planning Lab        Cities Summit Science of Cities Symposium          program). Ask about minimal GIS layers, 3D
                                                 2026.                                              use cases and planner adoption.

                                                                                                    Jenna.Rumley@doncaster.gov.uk (public
                                                 Listed publicly as Planning Service
                                                                                                    council record). Ask about real planning officer
 A — Jenna Rumley, Doncaster Council             Improvement Manager / named contact for
                                                                                                    workflow, bottlenecks and quality of incoming
                                                 PlanX-related council decision.
                                                                                                    applications.

                                                                                                    digitalland@communities.gov.uk (public
                                                 The government Planning Data service
                                                                                                    platform contact). Ask about data inventories,
 B — UK Planning Data team                       provides technical public guidance and
                                                                                                    spatial provenance, versioning and failure
                                                 documented data standards.
                                                                                                    modes.

                                                                                                    Use official Bayside Council planning
                                                 Council operates a published Planning              contact/service page. Ask about participant
 B — Bayside Council Planning Team, Australia
                                                 Pathfinder pilot with Archistar.                   observation, missing data and tool limitations;
                                                                                                    no named individual verified.


28.3 | Interview Questions That Prioritize Problem Discovery
   • 1. Which user groups were involved, and whose current process did you observe before deciding on the solution?
   • 2. Can you walk us through a real case from parcel identification to applicable requirements, exception handling, review and
   decision?
   • 3. Which sources were necessary: property registry, planning polygons, zoning, local codes, design manuals, decision
   precedents or amendments?
   • 4. Which inputs were most commonly missing, inconsistent or stale? How did you detect and handle these problems?

                                                                                                 PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 16
<PARSED TEXT FOR PAGE: 17 / 36>
                                                                                                                  URBAN COMPASS / AGENTIC X RIYADH



   • 5. How did you prove that a specific rule applied to a specific parcel and project type? Did spatial lookup require a trusted
   external service?
   • 6. Where did overlapping or apparently contradictory rules arise? Who held authority to interpret and resolve them?
   • 7. What access, licence, data-owner, API or internal-integration obstacles slowed or changed scope?
   • 8. What did you measure before and after the intervention (review time, rework, applicant errors, officer burden, false
   applicability)?
   • 9. How were rule edits, effective dates and withdrawn guidance versioned and retested?
   • 10. Which parts were explicitly kept human-controlled, and when did the system abstain?
   • 11. If you were starting again with only 2–3 example parcels and published documents, what would be your first proof-of-
   feasibility test?
   • 12. For 3D: what exact parcel geometry and rule fields were needed, and what planning decision became easier as a result?

28.4 | Evidence and Assumption Controls
 ID                                              What can be concluded now                            What remains unverified

                                                 These are real public projects and named
                                                                                                      That any person will reply, be available for
 INT-EVD-01                                      professional channels as shown in cited
                                                                                                      interview or authorize reuse of their materials.
                                                 sources.

                                                 Some other jurisdictions explicitly build spatial-
                                                                                                      Whether identical operational bottlenecks
 INT-EVD-02                                      data availability and human-review limitations
                                                                                                      exist in Riyadh or affect the same users.
                                                 into planning tools.

                                                 No primary-source interview has yet been
                                                                                                      Need an interview transcript or written
 INT-GAP-01                                      completed with a planner/tool builder outside
                                                                                                      answers, role, date and permission for citation.
                                                 Saudi Arabia.

                                                                                                 Must map international lessons to one Saudi
                                                 No comparison with a full Riyadh As-Is case has
 INT-GAP-02                                                                                      practitioner walkthrough and one authentic
                                                 been completed.
                                                                                                 parcel result.


28.5 | Outreach and Validation Plan
First, contact one planner-facing practitioner (Doncaster or Bayside) and one data/platform specialist (PlanX or UK Planning Data). If
3D remains relevant, contact the URA ePlanner researcher. Limit each initial interview to 15–20 minutes and ask for a redacted
workflow example, not confidential datasets. Record date, role, source evidence, scope and whether answers represent personal
experience or official policy.
Data-audit gate unchanged: international examples are learning references, not substitutes for official Riyadh parcel data, current
local manuals and authority-approved interpretation.

28.6 | Sources and Public Contact References
INT-SRC-01 — PlanX public page: https://www.planx.uk/

INT-SRC-02 — PlanX published service constraints: https://www.applytosupply.digitalmarketplace.service.gov.uk/g-cloud/services/
748096929311324

INT-SRC-03 — Open Systems Lab team and PlanX contact: https://www.opensystemslab.io/team ; https://www.planx.uk/contact

INT-SRC-04 — MHCLG Planning Data platform / contact: https://www.planning.data.gov.uk/about/ ; https://digital-land.github.io/quickstart/

INT-SRC-05 — NSW Bayside Planning Pathfinder pilot: https://www.bayside.nsw.gov.au/planning-pathfinder-chatbot-training

INT-SRC-06 — NSW Canterbury-Bankstown AI planning program: https://www.cbcity.nsw.gov.au/planning-and-building/development-and-
building/planning-and-ai-cbcity

INT-SRC-07 — URA Singapore Smart Planning: https://www.ura.gov.sg/land-planning/planning-strategies/smart-planning/

INT-SRC-08 — Kelvin Li, WCS 2026 public abstract and professional email:
https://www.worldcitiessummit.com.sg/qql/slot/u337/Programme/SOC/Abstract%20Proceedings/
WCS2026%20SOCS%20Abstracts%20Proceedings_12%20Jun%20%202026.pdf

INT-SRC-09 — Doncaster Council PlanX decision and contact: https://doncaster.moderngov.co.uk/mgIssueHistoryHome.aspx?IId=27811&Opt=0



                                                                                                  PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 17
<PARSED TEXT FOR PAGE: 18 / 36>
                                                                                                                  URBAN COMPASS / AGENTIC X RIYADH




29 | Team Operations and Hackathon Delivery Plan
This section describes a PROPOSED lightweight operating model for a team of 3–5 friends. No named assignments, tool accounts,
shared folders, or project boards are confirmed as created. Tool decisions must support the earlier discovery and data-readiness
work, not replace it.

29.1 | Minimal Team Tool Stack
        Tool / category                  Recommended use                                      Decision and constraint
                                                                                              Preferred if all team members can use it; use
                                         Task owner, priority, due date, blockers,            a new personal/team workspace separate
        Linear — task board
                                         acceptance criterion.                                from employers. Free plan: 2 teams and 250
                                                                                              issues as checked 17 Nov 2026.
                                                                                              Use GitHub Projects INSTEAD of Linear if the
        GitHub — source and              Private repository, branches, issues, pull
                                                                                              team wants one fewer tool; do not keep two
        reviews                          requests, README, basic CI tests.
                                                                                              competing task boards.
                                         Short daily sync, topic channels, voice call,        Discussion is not a substitute for documented
        Discord — communication
                                         screen sharing and blocker escalation.               decisions or assigned tasks.
                                         Controlled shared folder for the living English      One current master document with version
        Google Drive + master DOCX       dossier, official source PDFs, interview notes,      history and a clear editor/owner; protect
                                         demo materials.                                      sensitive content.
                                         Draw the observed As-Is workflow and                 Avoid 3D or UI polish before a verified
        FigJam / Figma — visual
                                         preliminary user journey; later mockups if           problem/workflow and a narrow MVP are
        workspace
                                         justified.                                           established.



29.2 | Proposed Roles (assign people after team agreement)
        Role / accountable owner        Output / responsibility                                       Review / handoff
                                        Scope, priorities, blocker escalation, final submissions      Accountable for one coherent demo
        Team lead / integration
                                        and meeting decisions.                                        and deadlines.
                                        Document actual urban-planning workflow, interview            Review evidence with data owner and
        Domain discovery /
                                        specialists, record evidence and unresolved                   team; avoid unverified legal
        research
                                        assumptions.                                                  interpretations.
                                        Map source quality, test parcel locations, guideline          Produce reproducible data/evidence
        Data and GIS owner
                                        editions and spatial applicability.                           checks and clear limitations.
                                        Implement only verified, scoped features after a short        Pull request reviewed by a teammate;
        Engineering owner
                                        design review; tests, integration and deployment.             demo can be replayed.
                                        User walkthrough, interface prototype, concise pitch,         May be combined with another role in
        Presentation / UX owner
                                        demo script and fallback screenshots.                         a 3-person team.


RACI-lite rule: every deliverable has exactly ONE accountable owner; collaborators are named separately. No person is presumed to
have a role until the team agrees.

29.3 | Board Structure and Working Cadence
  • Task columns: Backlog → To Do → In Progress → Review → Done; Blocked is an explicit exception requiring a named
  dependency.
  • Issue template: problem/context; evidence link; owner; outcome/acceptance criterion; deadline; blocker/dependency;
  reviewer.
  • Daily 10–15 minute sync: done / next / blocked. Resolve blockers immediately after the sync, not during long status meetings.
  • Use short review windows: check the discovery evidence and workflow map before approving engineering tasks; review
  integration and demo readiness every day during the event.
  • One source of truth per kind: Linear OR GitHub Projects for work; GitHub for code; master dossier for decisions/evidence;
  Drive for shared source documents; Discord for conversations.
  • Delivery hygiene: daily working demo, small PRs, a protected/main branch, pinned dependencies, sample data provenance and
  a fallback video/screenshots.

29.4 | Immediate Backlog — Proposals Only
        Priority / work item                         Acceptance criterion                                                 Accountability
        P0 — verify team/participation eligibility   Written organizer clarification if the team depends on a rule        Team lead —
        and dates                                    exception; save response and registration confirmation.              assign




                                                                                                   PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 18
<PARSED TEXT FOR PAGE: 19 / 36>
                                                                                                                 URBAN COMPASS / AGENTIC X RIYADH



         Priority / work item                         Acceptance criterion                                               Accountability
                                                      Obtain source-labeled steps, inputs, outputs and human             Domain owner —
         P0 — document one real As-Is review
                                                      decision points from a practitioner.                               assign
         P0 — confirm one official parcel-data        Reproducible screen/output for one real parcel; record access      Data owner —
         path                                         and missing fields.                                                assign
                                                      Document parcel → applicable area → guideline/version →            Data + domain —
         P0 — map guideline applicability
                                                      clause, or identify exact gap.                                     assign
         P1 — build workflow map and narrow           Reviewed flow diagram and one defined user task with               Domain + UX —
         MVP                                          success/failure criteria.                                          assign
         P1 — make repository and first tiny          Repo, README, installation steps, one repeatable test, CI          Engineering —
         spike                                        optional.                                                          assign
                                                                                                                         Lead +
                                                      Working demo script plus backup; required submission artifacts
         P1 — demo rehearsals                                                                                            presentation —
                                                      checked.
                                                                                                                         assign



30 | Official Hackathon Requirements — Verification Gate
Source check dated 17 November 2026. The AgentX public terms state: teams must contain 3–5 people; participants must be Saudi
nationals, recent graduates/job-seekers, not employed and not enrolled in social insurance. The published page also reserves the
organizer’s right to change terms. Eligibility of any specific team member has NOT been adjudicated by this document. Where an
organizer has given a differing verbal assurance, obtain written confirmation before relying on an exception.
The public schedule lists registration as 1–16 November 2026; announcement of first-round qualifiers on 17 November; virtual
bootcamp 18–20 November; first-round submission on 21 November; second-round qualifiers on 24 November; on-site event 28–
30 November; closing event 1 December. These are website-published dates, not personalized team confirmation. The terms page
separately describes round durations that differ from some schedule listings; verify the controlling instructions in the team
dashboard.
         ID / risk                            Observed source / status                             Required action
                                              Official terms may conflict with an informal
         GAP-25 — organizer eligibility                                                            Ask organizers for written case-specific
                                              statement; team-specific exception not verified.
         confirmation                                                                              clarification; preserve their response.
                                              CRITICAL / OPEN.
                                              Published registration window ended 16 Nov
         GAP-26 — registration /                                                                   Confirm team registration/acceptance
                                              2026; no registered team status was checked.
         submission status                                                                         and dashboard deadlines immediately.
                                              CRITICAL / UNKNOWN.
         GAP-27 — tool licensing and          Terms prohibit unlicensed or unauthorized trials     Use permitted tools/datasets and
         allowed materials                    and unauthorized sensitive material use. OPEN.       record access/license restrictions.
                                              Proposed: one task system only, minimal tools,
                                                                                                   Discuss at kickoff and record actual
         DEC-08 — coordination principle      clear owners and evidence-led gates. NOT YET
                                                                                                   selected tools and people.
                                              AGREED by team.



30.1 | Primary Sources Checked
ORG-01 — AgentX official terms (checked 2026-11-17): https://www.agentx.sa/pages/terms

ORG-02 — AgentX official homepage/schedule (checked 2026-11-17): https://www.agentx.sa/

OPS-01 — Linear pricing: https://linear.app/pricing

OPS-02 — GitHub Projects documentation: https://docs.github.com/en/issues/planning-and-tracking-with-projects/learning-about-projects/about-
projects

OPS-03 — Discord screen share: https://support.discord.com/hc/en-us/articles/360040816151-Go-Live-and-Screen-Share

OPS-04 — Figma Starter plan: https://help.figma.com/hc/en-us/articles/13838684089751-Starter-plan-overview




                                                                                                 PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 19
<PARSED TEXT FOR PAGE: 20 / 36>
                                                                                                               URBAN COMPASS / AGENTIC X RIYADH




31 | Stakeholder Discovery Meeting — Interview Guide & Evidence Capture
Preparation date: 18 November 2026. STATUS UPDATE: a participant meeting summary was shared later on 18 November; see
Section 32. The questions below remain a reusable interview guide. Stakeholder claims are recorded as reported observations, not
verified source rules.
Meeting outcome we seek: document one real, permissioned, end-to-end urban-regulation review; identify data handoffs and
decision owners; obtain one or more auditable artifacts; and record blockers. The interview is not a product demo or a request to
approve an AI agent.

31.1 | Suggested 60-minute Agenda
 Minutes                                          Activity                                         Target evidence
                                                  Context and permission to take
 0–5                                                                                               Stakeholder role, consent, scope
                                                  anonymized notes
                                                                                                   Actual steps, inputs, systems, outputs
 5–25                                             Walk through one completed real case
                                                                                                   and handoffs
                                                                                                   Specific example and authority behind
 25–40                                            Rules, overlaps, editions and escalation
                                                                                                   interpretation
                                                  Data sources, reliability and access             Source inventory, actual output and
 40–52
                                                  barriers                                         owner
                                                  Pain-point ranking and evidence                  Top 3 bottlenecks, next owner,
 52–60
                                                  follow-up                                        deliverable and date
Adapt by attendee role: a practicing architect may know execution but not GIS entitlement; a GIS custodian may know datasets but not conflict-
resolution authority. Record “outside this participant’s knowledge,” not “unavailable.”


31.2 | Twelve Core Questions — Ask in This Order
 ID                                               Interview question                               What to capture / gap
                                                  Please walk us through one completed
                                                  Riyadh parcel review from the first              One chronological real case; links to
 Q-01
                                                  request to the final output. What                GAP-15, GAP-17.
                                                  actually happened?
                                                  What inputs were available at the
                                                                                                   Parcel ID, plan, location, land use,
                                                  start? Which fields were mandatory,
 Q-02                                                                                              proposed use, ownership and design
                                                  optional, missing, or sometimes
                                                                                                   attributes; GAP-10.
                                                  unreliable?
                                                  Which websites, systems, documents,
                                                                                                   Exact user journey and outputs;
                                                  people and offline channels were used
 Q-03                                                                                              municipal service vs. Balady vs. other
                                                  at each step? What was read or
                                                                                                   tools; GAP-16, GAP-19.
                                                  produced?
                                                  Who performed each step, who
                                                  reviewed it, and who was authorized              Role map, handoffs and explicit
 Q-04
                                                  to interpret or decide the difficult             authority; GAP-08, GAP-15.
                                                  cases?
                                                  How did you know which general,
                                                  local and special-area guidelines                Demonstrate applicability test, map or
 Q-05
                                                  applied to that particular parcel and            official rule; GAP-01, GAP-02, GAP-20.
                                                  project type?
                                                  Can you show a real example where
                                                  multiple documents applied to the                Two source documents, clauses and
 Q-06
                                                  same site? Were they complementary               traceable case; GAP-03.
                                                  or actually conflicting?
                                                  When sources differed or were
                                                  ambiguous, what did you do, who                  Interpretation, exception and
 Q-07
                                                  made the determination, and where                escalation trail; GAP-03, GAP-08.
                                                  was that decision recorded?




                                                                                                PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 20
<PARSED TEXT FOR PAGE: 21 / 36>
                                                                                                             URBAN COMPASS / AGENTIC X RIYADH



 ID                                              Interview question                              What to capture / gap
                                                 How did you know the applicable
                                                                                                 Edition and update source, effective
 Q-08                                            document edition, effective date and
                                                                                                 date logic; GAP-04.
                                                 amendments at the time of review?
                                                 Which three steps most often cause
                                                                                                 Observed pain rather than assumed
 Q-09                                            delay, rework or mistakes? Please give
                                                                                                 pain; GAP-17.
                                                 an example of each.
                                                 Roughly how long do those steps take
                                                 and how often are corrections                   Ranges and sample counts with
 Q-10
                                                 required? What would be a reasonable            estimate status; GAP-17.
                                                 baseline?
                                                 Which critical data do you need but             Missing fields, data quality, rights,
 Q-11                                            cannot reliably obtain, reconcile or            access and owner; GAP-05, GAP-09,
                                                 reuse today? Who owns each dataset?             GAP-16.
                                                 Could you share a de-identified past
                                                 case with its input, official references
                                                                                                 Reference case and acceptable sharing
 Q-12                                            and final reviewed outcome, or
                                                                                                 method; GAP-06, GAP-18.
                                                 demonstrate one live without retaining
                                                 private data?
Interview technique: ask “show me the last time this happened” before “what usually happens”. Follow with “which source proves that?” Avoid
feeding the interviewee a desired answer such as “would an AI agent solve this?”


31.3 | Role-Specific Follow-Ups — Only If Relevant
 Stakeholder                                     Probe                                           Evidence sought
                                                 What is the exact deliverable handed
                                                 to the next person? Which non-obvious           Sample redacted report or annotated
 Urban planner / architect
                                                 exception do junior reviewers most              review
                                                 often miss?
                                                 Which document is authoritative when
                                                 a published guideline and a parcel-
 Municipal or regulatory reviewer                                                                Written procedure or authority contact
                                                 level response appear different? Who
                                                 records formal interpretations?
                                                 Which layer or service links
                                                 coordinates or parcel ID to the
                                                                                                 Field list, screenshot/metadata or
 GIS / spatial data custodian                    applicable urban section? What is its
                                                                                                 permissioned export
                                                 CRS, precision, refresh cadence, owner
                                                 and version?
                                                 Is access public, authenticated,
                                                 ownership-dependent, API-based or
                                                                                                 Terms/permission and sample
 Data or service owner                           manual? Which uses—download,
                                                                                                 response schema
                                                 indexing, storage and quotation—are
                                                 permitted?
                                                 Where is the controlled index of
                                                 effective, amended, superseded and              Controlled edition register and
 Document / policy owner
                                                 withdrawn guidance? Are geographic              amendments
                                                 scope maps versioned with the text?
                                                 How are parcel boundaries and the
 Architect / survey specialist                   stated area verified? What happens if a         Approved survey/validation method
                                                 survey and portal disagree?
                                                 Which rework and cycle-time metrics
                                                                                                 Baseline ranges and measurement
 Process owner / manager                         are available, and what would count as
                                                                                                 owner
                                                 a meaningful improvement?
                                                 Is a synthetic case or an anonymized
                                                 case acceptable for demo and judging?           Written clarification, not informal
 Organizer / challenge mentor
                                                 Are any official datasets or domain             assumption
                                                 experts available?




                                                                                             PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 21
<PARSED TEXT FOR PAGE: 22 / 36>
                                                                                                               URBAN COMPASS / AGENTIC X RIYADH



31.4 | Live Case Walkthrough Capture
Ask the practitioner to select an appropriately permissioned case. Follow one case all the way through, including failed attempts,
missing information and repeated steps. Capture each step rather than only the happy path.
 Step / field                                                              What to record
                                                                           Anonymized case code, project type, district, date of review,
 Case metadata
                                                                           stakeholder role and what may be shared
                                                                           Parcel/plan ID or permitted reference, exact source, owner-
 Starting inputs
                                                                           provided vs portal-derived, any missing fields
                                                                           Action taken; system/document consulted; who did it; time
 Sequence
                                                                           or rework; output produced
                                                                           Rule document, clause, map/coverage evidence, project type,
 Applicability
                                                                           current edition and justification
                                                                           Actual conflicting wording, who interpreted, outcome and
 Exception/conflict
                                                                           official escalation route
                                                                           Who received the output and in what format; citations,
 Handoff/output
                                                                           approval, objections, revision history
                                                                           What was concluded by the competent person; what
 End state
                                                                           remained unresolved; what cannot be reused for a demo

31.5 | Optional Prompts Linked to the Three Existing Test Parcels
 Case                                                                      Show the stakeholder the issue, not a proposed answer
                                                                           If parcel and plan fields are incomplete or building
                                                                           regulations require municipal review, how does a
 P-01 | Al Dhubbat
                                                                           practitioner proceed? Which official source could complete
                                                                           this record?
                                                                           If a survey coordinate table produces a polygon area
 P-02 | Al Difa                                                            inconsistent with the stated area, who checks vertex order,
                                                                           coordinate system and accepted boundary?
                                                                           When title/valuation and portal screenshots disagree on
 P-03 | Al Olaya                                                           parcel area or block ID, which record controls for a named
                                                                           review, and who can certify the reconciliation?
These are unverified documentary cases, not authoritative current property facts. Do not expose ownership information, request credentials, or use
a parcel to infer official approval. Confirm the stakeholder is authorized to discuss each case.


31.6 | Evidence to Request Before Leaving the Meeting
 Priority                                         Requested artifact / demonstration               Acceptance criteria
                                                  One de-identified completed case:                Includes dates, actual inputs, source
 P0
                                                  initial request + final reviewed output          names and permitted review outcome
                                                  Live demonstration or screen capture
                                                                                                   Field names, system name, date, access
 P0                                               of the exact parcel-level building-
                                                                                                   conditions and what remains hidden
                                                  regulation output
                                                  Two applicable guidelines for the same           Issuing authority, editions, dates,
 P0
                                                  example site                                     coverage proof and clause references
                                                                                                   Who decides and how the decision is
                                                  One actual overlap, exception or
 P0                                                                                                documented; no unsupported legal
                                                  ambiguity and its resolution path
                                                                                                   hierarchy
                                                                                                   Responsible contact, CRS if applicable,
                                                  System or data owner and GIS/parcel
 P1                                                                                                update cadence, access and licensing
                                                  layer metadata
                                                                                                   terms
                                                                                                   Clearly marked observed metrics or
                                                  Sample of typical review times /
 P1                                                                                                unverified estimates, sample period
                                                  rework
                                                                                                   and owner




                                                                                               PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 22
<PARSED TEXT FOR PAGE: 23 / 36>
                                                                                                             URBAN COMPASS / AGENTIC X RIYADH



 Priority                                        Requested artifact / demonstration              Acceptance criteria
                                                 Contact for an interview with the
                                                                                                 Named role, contact route and
 P1                                              practicing reviewer and policy/GIS
                                                                                                 permission to follow up
                                                 owner

31.7 | Live Answer & Gap Capture Sheet — Blank Until Meeting
Never mark a question VERIFIED solely because someone answered verbally. Record the speaker, date, scope and supporting
material. “Stakeholder statement” can be valid interview evidence but does not by itself prove an official regulation or data
entitlement.
 Question                            Short answer / source               Status                              Gap / next owner
 Q-01                                TO BE CAPTURED                      UNKNOWN                             Open / assign after meeting
 Q-02                                TO BE CAPTURED                      UNKNOWN                             Open / assign after meeting
 Q-03                                TO BE CAPTURED                      UNKNOWN                             Open / assign after meeting
 Q-04                                TO BE CAPTURED                      UNKNOWN                             Open / assign after meeting
 Q-05                                TO BE CAPTURED                      UNKNOWN                             Open / assign after meeting
 Q-06                                TO BE CAPTURED                      UNKNOWN                             Open / assign after meeting
 Q-07                                TO BE CAPTURED                      UNKNOWN                             Open / assign after meeting
 Q-08                                TO BE CAPTURED                      UNKNOWN                             Open / assign after meeting
 Q-09                                TO BE CAPTURED                      UNKNOWN                             Open / assign after meeting
 Q-10                                TO BE CAPTURED                      UNKNOWN                             Open / assign after meeting
 Q-11                                TO BE CAPTURED                      UNKNOWN                             Open / assign after meeting
 Q-12                                TO BE CAPTURED                      UNKNOWN                             Open / assign after meeting

31.8 | Meeting Exit Criteria and Post-Meeting Actions
   • Capture a verified-enough As-Is flow map showing actual systems, documents, handoffs and explicit decision rights; label
   unobserved steps as assumptions.
   • Record a minimum of one real recurring pain point with an example, consequence, rough baseline, and affected stakeholder;
   keep estimates identified as estimates.
   • Create an evidence request for each missing input: owner, allowed sharing channel, requested artifact, due date, acceptance
   test and related GAP ID.
   • Update Data Inventory (Section 09), Gap Register (Sections 10, 26–30), stakeholder contact/status (Section 06), and Decisions
   (Section 19) only when evidence justifies a change.
   • Do not decide implementation tools, “all-Riyadh coverage,” or 3D requirements from the meeting alone. First validate one
   parcel-to-rule evidence chain and one expert-reviewed reference case.
Meeting facilitator instruction: finish by asking each participant “What have we misunderstood about your work?” and “Who else must we speak
with before claiming the workflow is correct?”


32 | Stakeholder Meeting Findings — Scope and Problem Clarification
Date: 18 November 2026. Source: participant-provided written meeting recap. Status: STAKEHOLDER-REPORTED; no audio transcript, attendee
names/roles or written official sign-off supplied. This is evidence of meeting feedback, not a binding regulatory interpretation.


32.1 | What the Meeting Clarified
 Dimension                                       Reported meeting outcome                        Verification caveat
                                                 Designer/architect, reviewer, owner,
                                                                                                 Primary persona and specific journey not
 Intended users                                  developer; municipality reviewers may also
                                                                                                 yet selected.
                                                 benefit.
                                                 Vacant plot or plot being                       Existing-building alteration workflow
 Land condition
                                                 redeveloped/rebuilt.                            excluded from provisional hackathon MVP.
                                                 Select plot on map and intended
                                                                                                 Current official land-use permission for
 Main query                                      building/business use (e.g., café,
                                                                                                 each sample must still be checked.
                                                 restaurant, residential, commercial).




                                                                                             PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 23
<PARSED TEXT FOR PAGE: 24 / 36>
                                                                                                                   URBAN COMPASS / AGENTIC X RIYADH



                                                    Layer geographic/zone requirements with
                                                                                                       No complete authoritative document
                                                    use/building-specific requirements;
 Requirements                                                                                          inventory, jurisdiction map or applicability
                                                    sources include RCRC, municipality and
                                                                                                       rule set yet.
                                                    Sports Boulevard-related documents.
                                                    Requirements and source citations;
                                                    potential conflict notes; bounded 3D               3D numerics require verified rules and
 Outputs
                                                    explanation (challenge deliverable) of             dimensions.
                                                    setbacks, sidewalks, parking and access.
                                                    Drainage, utilities/electricity and other
                                                    infrastructure data may strengthen the
 Secondary inputs                                                                                      Availability, rights and accuracy untested.
                                                    demo but are not essential to first
                                                    experiment.



32.2 | Target Experience vs. Observed As-Is Workflow
TARGET CONCEPT (stakeholder idea, not an observed existing process): map → select a parcel → choose vacant/redevelopment →
choose intended use → identify geographic + use-specific requirements → show citations, overlaps and uncertainties → visualize
selected verified geometric constraints in 3D.
AS-IS STATUS: We still have not watched a practicing reviewer complete a real case from start to finish. Existing service descriptions and GIS
documentation prove advertised capabilities, not the actual workflow, completeness of information, or decision responsibility.


32.3 | Conflict Interpretation Safeguard
Meeting feedback suggested checking document dates and showing newer evidence when requirements differ. This must NOT be
implemented as a universal rule that the most recent published document always overrides the other. Authority, geographic scope,
legal status, specificity, effective date and amendments may matter. For the hackathon, flag the candidate conflict and cite both
sources for human assessment.

32.4 | MVP Slice to Validate
   • Choose one small test area with public official rules and a single validated parcel/illustrative plot.
   • Select one or two proposed uses only (for example, residential and café/restaurant), rather than every category.
   • Prove a traceable location → applicable zone/overlay → effective document → clause chain.
   • Show clear “insufficient data” and “possible conflict” responses; no automatic binding compliance approval.
   • Generate 3D only for constraints whose numeric values, geometry and source are validated; visually label any mock
   conditions.

33 | Riyadh Municipality Geoportal — Source Access Audit
Audit date: 18 November 2026. Candidate system: https://mapservice.alriyadh.gov.sa/geoportal/geomap. Status: OFFICIAL PORTAL + USER GUIDE
CONFIRMED; INTERACTIVE DATA / API NOT CONFIRMED.


33.1 | What Is Supported by Official Evidence
 Evidence ID                                        Finding                                            Confidence / limitation
                                                    Municipality official GIS page describes
                                                    search/inquiry for land plots, their               Documented capability, not a completed
 GEO-E01
                                                    uses/status, neighborhoods, layers and             live parcel query.
                                                    public facilities.
                                                    Municipality GIS page describes drawing            Editing/import/export tools do NOT prove
 GEO-E02                                            street alignments and plot boundaries, plus        downloadable authoritative parcel
                                                    import/export of Shapefiles.                       datasets.
                                                    Official portal user guide illustrates search
                                                    by plan number and parcel within plan;             Screenshots are documentation; current
 GEO-E03
                                                    layer selection; coordinate search; map            UI, permissions and outputs may differ.
                                                    printing; Shapefile import/export.
                                                    Municipality article dated 4 July 2026
                                                    directs readers to this portal to inspect          Links source to relevant work; does not
 GEO-E04
                                                    property status, in the context of                 prove rule-to-plot automated lookups.
                                                    architectural/design guidelines.


                                                                                                    PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 24
<PARSED TEXT FOR PAGE: 25 / 36>
                                                                                                         URBAN COMPASS / AGENTIC X RIYADH



                                              Direct page retrieval of /geoportal/geomap     Cannot assert system is down for human
                                              timed out in this research environment; a      users, that login is required for every
 GEO-E05
                                              separate indexed login landing page was        operation or that the 3 test plots are
                                              found.                                         queryable.



33.2 | Readiness Check — Do Not Conflate Capabilities
 Capability                                   State                                          What would close it
 Public portal exists                         SUPPORTED                                      Official municipality source and guide.
                                                                                             Team reproduces a lookup and captures
 Manual search by plan/parcel                 DOCUMENTED
                                                                                             input/output screenshot.
 Parcel geometry and authoritative                                                           Actual parcel polygon, area, land use,
                                              UNVERIFIED
 attributes accessible                                                                       zoning and provenance retrieved in UI.
                                                                                             For one sample, evidence identifies each
 Zone and overlay → guideline mapping         UNVERIFIED                                     applicable zone layer and corresponding in-
                                                                                             force document.
                                                                                             Documented and permitted
 Programmatic GIS API / Shapefile
                                              UNVERIFIED                                     endpoint/export with terms and one
 download license
                                                                                             successful limited test.
                                                                                             Separate official sources and rules linked to
 Business/use-specific building regulations   NOT ESTABLISHED
                                                                                             sampled use types.
 3D-ready                                                                                    Numerical clause, conditions, geometry
                                              UNVERIFIED
 setbacks/height/sidewalk/parking                                                            and authoritative source matched.



33.3 | Practical Hackathon Test (One Parcel First)
  1. Open Geoportal on desktop; record whether public access works or a login prompt appears (do not share credentials).
  2. Use “plots / land parcels” search. Search known plan + parcel from P-02 or P-03; P-01 only has a partial public identifier.
  3. Select parcel, capture displayed ID, plan, area, use, zoning, building rules, source/last-update date, and whether boundaries
  are shown.
  4. Inspect the layer menu for districts, planning zones and special overlays. Capture exact names and whether each can be
  queried or only viewed.
  5. Inspect Shapefile/export features without presuming they permit extraction of official land-parcel polygons.
  6. Record absent fields, ambiguous values, access restrictions and any references to additional municipality/RCRC guidelines.
  7. Cross-check one output against a published guide/document. If successful, repeat with remaining parcels and note
  exceptions.

33.4 | New Data Gaps and Ownership
 Gap                                          What is missing                                Who/closure
                                              Reproducible live Geoportal parcel lookup
                                                                                             Team GIS owner — dated screenshot and
 GAP-28                                       for our selected sample, including the
                                                                                             parcel lookup record.
                                              exact result fields.
                                              Proof that applicable zone/overlay layers
                                                                                             Domain specialist / rules owner — one
 GAP-29                                       map to complete, current, authoritative
                                                                                             verified parcel-to-rule chain.
                                              planning rules.
                                              Permissioned programmatic access,
                                                                                             Portal custodian / organizer — explicit
 GAP-30                                       geodata export/reuse terms and practical
                                                                                             terms or approved interface evidence.
                                              limitations.



33.5 | Official Evidence URLs
  • Municipality GIS portal overview (official): https://alriyadh.gov.sa/en/new/gis-portal
  • Geoportal interactive entry (official link; direct access not verified): https://mapservice.alriyadh.gov.sa/geoportal/geomap
  • Geoportal usage guide (official PDF): https://mapservice.alriyadh.gov.sa/geoportal/assets/pdf/userGuide/UserGuide.pdf
  • Municipality 4 July 2026 design guidelines workshop directing property checks to geoportal:
  https://www.alriyadh.gov.sa/en/AmanaAds/Central-Riyadh-Sector-Hosts-the-Design-and-Architectural-Guidelines-Workshop

                                                                                          PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 25
<PARSED TEXT FOR PAGE: 26 / 36>
                                                                                                                URBAN COMPASS / AGENTIC X RIYADH



   • Contact published by portal login landing page (for access inquiries only): Geospatial@alriyadh.gov.sa

33.6 | Decision Record and Change Log
DEC-08 (18 Nov 2026): Prioritize direct Geoportal UI validation as the first spatial data audit. Do not choose an agent framework or
implement parcel/zone integrations until one real parcel lookup and applicable-document chain are demonstrable. If access is
blocked, use a clearly labeled static/sample dataset for the hackathon demo and disclose its limitations.
v0.9 EN (18 Nov 2026): Added Section 32 with participant-reported meeting findings and Section 33 with official Geoportal documentation review;
distinguished advertised functions from live data and API access; recorded GAP-28–30. Corrected current-context phrasing in Sections 01, 03, 06, 07
and 31. The historical v0.1–v0.8 sections remain as an evidence audit trail.




                                                                                                PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 26
<PARSED TEXT FOR PAGE: 27 / 36>
                                                                                                                      URBAN COMPASS / AGENTIC X RIYADH




34 | Official Challenge Brief — Visual Evidence Audit (19 Nov 2026)
Evidence: user-provided “‫بوصلة العمران‬.pdf”, 13 pages, Urban LAB Department / Agentic X presentation. Each PDF page was visually
inspected, including diagrams and infographic text. This is authoritative for the challenge brief, NOT itself a law, GIS dataset, permission to republish
regulations, or proof of current legal priority between regulatory instruments.


34.1 | The Challenge Has Three Distinct Problems
 Official-brief problem                              What it means for Urban Compass                    Reference

                                                     Build a scoped register of applicable source
 1. Collect relevant guidance and regulatory
                                                     documents, owner, edition and updates; not         PDF pp.2-3
 documents
                                                     a web search only.

                                                     Match the parcel location, boundaries and
 2. Determine spatial applicability                  land-use category to each document’s               PDF pp.2, 4, 6
                                                     application area.

                                                     Find uses allowed for the parcel, then compile
 3. Determine final permitted uses and               requirements for each permitted building
                                                                                                        PDF pp.2, 5, 8
 associated conditions                               use/activity, comparing overlaps and
                                                     conflicts.


34.2 | Mandatory Product Journey — Four Outputs
 Stage                                               Explicit challenge output                          Important boundary

                                                     Plot location and land use or building             Do not treat a selected location pin as proof
 01 / Understand the site
                                                     function.                                          of legally approved parcel geometry.

                                                     Applicable documents, current editions,
                                                                                                        An agent does not create new legal
 02 / Analyze                                        requirements, complementary relationships
                                                                                                        precedence rules.
                                                     and potential conflict.

                                                     A consolidated, citable site-specific set of       Each material conclusion should carry
 03 / Document
                                                     requirements.                                      clause/page/source and evidence limits.

                                                     3D model of constraints that can be                Does not require modelling every rule, utility,
 04 / Explain visually
                                                     represented geometrically.                         or the entire city.

Official visual anchors: PDF p.10 (four-step journey and product requirements); p.11 (accuracy, evidence traceability, conflict analysis,
usability/updateability); p.12 (challenge summary).


34.3 | Officially Named Primary Users and Solution Building Blocks
 Topic                                               Verified from brief                                Implication

                                                     Designer; regulatory/design reviewer (PDF          Prioritize an architect/designer and a
 Primary users
                                                     p.9).                                              reviewer for validation of the prototype.

                                                     Document library; interactive map;                 Treat them as proposed functions, not proof
 Solution elements
                                                     conversational explanation (PDF p.7).              of existing source accessibility.

                                                     Add a new guide using document/rules plus          Data model should separate rules from
 Growth model
                                                     spatial coverage (PDF p.10).                       geographic applicability.

                                                     Arabic interface; approved precedence rules
                                                                                                        Demonstrate explicit uncertain/not-resolved
 Language and uncertainty                            where available; route unresolved cases to
                                                                                                        state, not false legal certainty.
                                                     specialist (PDF p.10).


34.4 | Evidence Qualifiers and Unsupported Extrapolations
   • Scale estimates shown in the brief (PDF p.4: 1,200,000+ plots, 50+ guides/regulations and 20,000+ building permits) are
   presentation claims, not independently reverified current counts. They are not needed to validate a one-plot MVP.
   • The brief explicitly requests a 3D output for representable rules. This supersedes earlier project notes that labelled 3D entirely
   optional (historical DEC-04). The number of 3D rule types can still be limited for a hackathon.
   • PDF p.8 calls for an approved precedence rule to resolve conflicts. Newer publication date alone is not a general precedence
   rule: effective date, scope, amendments, legal hierarchy and specialist interpretation may matter.
   • The source PDF is a challenge description, not an authenticated rulebook. The system must link each calculated constraint to
   the underlying applicable guidance.



                                                                                                    PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 27
<PARSED TEXT FOR PAGE: 28 / 36>
                                                                                                                       URBAN COMPASS / AGENTIC X RIYADH




35 | Stakeholder Meeting Notes — Reconciled With Official Brief
Source: participant-supplied notes from the 18 Nov 2026 stakeholder meeting. These are reported recollections, not verbatim minutes verified by
the speaker. “Meeting-supported” means supported by these notes, not legally or technically verified.


35.1 | Requirement / Observation / Decision Matrix
 Item                                                Official challenge brief                              Meeting clarification / confidence

                                                                                                           Owner, developer and municipal reviewers
 User personas                                       Designer and reviewer are named on PDF p.9.           were also suggested. MEETING-REPORTED;
                                                                                                           priority persona not yet selected.

                                                     Plot development is the central example; not          Vacant land and redevelopment/rebuild are
 Parcel condition
                                                     an exhaustive legal case taxonomy.                    in-scope candidates. MEETING-REPORTED.

                                                                                                           Examples: restaurant, café,
                                                     PDF p.5 separates permitted parcel uses from          residential/apartment or commercial.
 Land use vs building use
                                                     specific building activity, including mixed use.      Examples are not proven permissible for any
                                                                                                           test parcel.

                                                                                                           Potential sources include municipality, RCRC
                                                     PDF p.6 lists general codes and specialized
 Document owners                                                                                           and Sports Boulevard. Named sources do not
                                                     area-specific instruments.
                                                                                                           imply data access, coverage, or use rights.

                                                                                                           GIS, Google Earth, or open maps were floated
                                                     PDF pp.6-7 call for spatial extent
 Spatial inputs                                                                                            as candidate map technologies. None
                                                     determination and interactive map.
                                                                                                           guarantees authoritative rule polygons.

                                                                                                           Sidewalks, parking, roads, paths/lanes were
                                                     PDF p.10 explicitly requires a model for
 3D model                                                                                                  suggested for visual storytelling; numerical
                                                     representable requirements.
                                                                                                           applicability remains to be proven.

                                                                                                           Drainage/electrical connections desirable
                                                     Not mandatory specific features in PDF p.10
 Utilities                                                                                                 enhancements if authoritative data exists; not
                                                     output diagram.
                                                                                                           hackathon MVP blockers.

                                                     Apply an approved priority rule where                 Using the latest date was mentioned as a
 Conflict resolution                                 available; flag unresolved matters (PDF               heuristic. NOT an adopted legal precedence
                                                     pp.8,10).                                             rule; date-only resolution is prohibited.


35.2 | A Corrected User Journey (Proposed Product, Not Observed As-Is)
   • 1. Locate and identify a plot; inspect parcel identity and source confidence.
   • 2. Identify its applicable spatial areas, existing zoning and potentially permitted land uses.
   • 3. User selects only a candidate intended use or building function; system confirms allowed, disallowed, or unknown against
   the evidence available.
   • 4. Link applicable general and area-specific guidance, with current edition/effective date and exact references.
   • 5. Assemble relevant conditions, preserve complementary provisions, and flag unresolved conflicts or missing inputs.
   • 6. Present an Arabic, source-cited report and one bounded geometry-based 3D view of representable constraints.
The prior map → choose arbitrary use → return requirements sequence skipped the legal land-use-eligibility gate. It should not be used as the
functional specification.


36 | Hackathon-Scale Data Readiness: Required Evidence, Not Platform Choices
36.1 | Minimum Data for One Complete Demonstration
 Dataset / evidence                                  Why it matters                                        Status / smallest feasible verification

                                                                                                           OPEN: select one case and distinguish official
 A parcel or accurately labelled illustrative site   Identity, location, geometry, base map.
                                                                                                           polygon vs illustration.

 Land-use classification and permitted               Cannot infer that a restaurant or residential         OPEN: acquire official rule or specialist-
 activities                                          use is allowed from a map pin.                        reviewed example for the selected case.

                                                     Determines if the guide applies to the                OPEN / CRITICAL: obtain polygon/official
 Spatial coverage of each guide
                                                     selected land parcel.                                 lookup or a documented case-specific match.

                                                     Prevents obsolete or irrelevant provisions            PARTIAL: some public guides found; no
 Source documents and their editions
                                                     from being treated as applicable.                     verified complete set for the test area.



                                                                                                        PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 28
<PARSED TEXT FOR PAGE: 29 / 36>
                                                                                                                     URBAN COMPASS / AGENTIC X RIYADH



                                                    Need clause ID, conditions, units, exceptions,       OPEN: manually extract and verify selected
 A small requirements/rule register
                                                    applicable use and provenance.                       clauses before RAG.

                                                    Required for analysis and supporting                 OPEN: use a genuine reviewed example;
 At least one conflict/complement example
                                                    evidence.                                            otherwise label demonstration hypothetical.

                                                    Height, setbacks, access, sidewalk or parking        OPEN: prefer one verified numerical condition
 Geometry constraints for 3D
                                                    can be modelled only with precise inputs.            and accurate dimensions.

                                                    Compare output against a specialist                  OPEN: ask a designer/reviewer to validate the
 Validation reference
                                                    interpretation.                                      same case.


36.2 | Highest Priority Open Questions
   • GAP-19 — How can permitted uses for a selected parcel be determined before the user selects a building type? Closure: cite
   the authoritative use rule and test one positive and one negative use.
   • GAP-20 — Which official guides apply to one chosen sample plot, and why? Closure: provide geographic matching evidence
   plus document edition and clause.
   • GAP-21 — Which exact numeric conditions can support an evidence-backed 3D view? Closure: rule, measurements, units,
   geometry, assumptions and reviewer sign-off.
   • GAP-22 — What is the accepted precedence when sources disagree? Closure: documented approved precedence or explicitly
   unresolved outcome; never date-only inference.
   • GAP-23 — What do designer and reviewer find useful in the actual current workflow? Closure: one walkthrough or test session
   with each role.
   • GAP-24 — Are public sources and map layers technically/legally reusable? Closure: documented access and reuse terms for
   each source actually used.

36.3 | Proposed MVP Slice — Pending the Data Audit
   • One defined parcel or explicitly simulated parcel; one primary persona (designer), reviewer as validation persona.
   • One geographic area; one or two candidate uses selected only after showing what is allowed or unknown.
   • Two or three traceable guides/clauses, including a place-specific requirement and a use-specific requirement.
   • One complementary pair and one potential conflict example, clearly distinguished from any approved legal resolution.
   • A minimal 3D representation of one or two geometrically representable rules, annotated “conceptual” as appropriate.
   • Arabic user interface; source references; visible “insufficient evidence / needs official clarification” state.
Go / conditional gate: Start building a full interactive demo only after at least one complete chain is reproducible: site → permitted use →
applicability area → document & edition → clause → output / 3D element.


37 | Decision & Version Update — 19 Nov 2026
 Record                                             Decision or change                                   Reason / status

                                                    Treat the user-provided 13-page challenge
                                                    PDF as the baseline for challenge scope and
 DEC-09                                                                                                  ADOPTED / 19 Nov 2026.
                                                    deliverables, separate from legal source
                                                    material.

                                                    Revise original DEC-04: 3D is a required
 DEC-10                                             output only for representable requirements,          ADOPTED; DEC-04 SUPERSEDED.
                                                    with a bounded hackathon implementation.

                                                    Make permitted land use a distinct gate              ADOPTED as product-flow requirement from
 DEC-11
                                                    before displaying activity-specific conditions.      PDF p.5; implementation/data remains open.

                                                    Do not auto-resolve regulatory conflict by
                                                                                                         ADOPTED safety/accuracy rule from PDF
 DEC-12                                             newer date without a verified approved
                                                                                                         pp.8,10.
                                                    precedence rule.

                                                    Added official brief visual audit; crosswalked
                                                    18 Nov stakeholder notes; corrected roles, 3D        19 Nov 2026; no new live GIS/API access or
 v1.0 EN
                                                    status, land-use gate, conflict handling and         specialist validation asserted.
                                                    minimum dataset.




                                                                                                      PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 29
<PARSED TEXT FOR PAGE: 30 / 36>
                                                                                                                 URBAN COMPASS / AGENTIC X RIYADH




38 | Primary Regulation PDFs — Clause-Level Evidence Audit (19 Nov 2026)
Purpose: Verify that actual official published documents contain usable conditions, and evaluate their information structure before choosing RAG-
only, rules-only or hybrid implementation. This is a scoped desktop audit of public document content—not a legal validity, reuse permission, or
parcel applicability determination.


38.1 | What Was Actually Inspected

 Source / authority                               Document and sample scope                          Status / key caveat

                                                  Wadi Hanifa Urban Code, T3.1 large-villa           Real textual use and numeric requirements
 SRC-08 / Royal Commission for Riyadh City        residential section; printed pp. 7 and 9; the      found. File name suggests v2.2; version and
 (RCRC)                                           PDF has an edition shown on its cover as           current applicability must be reconciled with
                                                  2021 / 2.0.                                        issuing authority.

                                                  Restaurant Requirements, dated 1446 AH /           Real scope and conditional location tables
 SRC-09 / Ministry of Municipalities and          2025 CE; §1.3 and §3.1, printed pp. 5 and          found; Arabic table extraction loses reading
 Housing (Balady portal)                          15. Includes cafés, cloud kitchens and food        order. Actual current legal status and reuse
                                                  kiosks.                                            rights not independently attested.

                                                  2026 Architectural and Design Guidelines           Real geometric requirements found. Specific
 SRC-10 / Royal Commission for Riyadh City        for the Central Commercial Artery (Volume          geography and Volume II are essential; not a
 (RCRC)                                           I); applicability preface and §1.1; setbacks       citywide default, and figures are not
                                                  and vehicle-parking section.                       unconditional entitlements.

                                                  Wadi Hanifa T4.1 urban-section                     Supports comparison of use-pattern logic;
 SRC-11 / RCRC archive via Riyadh
                                                  development guide; cover 2020 / 1.0;               historical publication, not adopted as
 Municipality
                                                  printed p. 7 development patterns.                 controlling current edition.


38.2 | Examples of Actual Rule Content (Sample Clauses)

 Example provision                                Why it matters to Urban Compass                    Interpretation constraints

 Wadi Hanifa T3.1: residential villas only in
                                                  Use-eligibility gate must precede presenting       Only if the parcel is authoritatively mapped
 the T3.1 section; review by RCRC for plots
                                                  building-specific requirements.                    to T3.1 and the edition is confirmed.
 5,000 m² and over (printed p. 7).

 Wadi Hanifa T3.1: maximum land coverage          Structured conditional rule + deterministic        Other exceptions and clauses must be
 60% for sites ≤2,500 m²; 40% for sites           area calculation; one source for constrained       reviewed; does not override site/permit-
 above 2,500 m² (printed p. 9).                   3D massing.                                        specific determinations.

 Restaurant Requirements §1.3: applies to                                                            Activity subtype and whether it is a
                                                  Use/activity classification and retrieval
 restaurants, cafés, cloud kitchens and food                                                         standalone site or within an existing building
                                                  filtering.
 kiosks (printed p. 5).                                                                              must be known.

 Restaurant Requirements §3.1: for a stand-
                                                  Documents cross-reference external rules;
 alone restaurant, setbacks, height and lot                                                          Requires zoning/building-system record for
                                                  cannot calculate these values from this PDF
 coverage depend on the approved local                                                               the parcel and use.
                                                  alone.
 building regulations (printed p. 15).

 Central Commercial Artery 2026, §1.1:
                                                  GIS/road-frontage classification +                 Only inside its defined geographic and
 sample frontage-specific setbacks (King
                                                  deterministic geometry needed to plot a            regulatory coverage, and subject to official
 Fahd Road 8 m; Olaya Street 6 m; adjacent-
                                                  valid 3D envelope.                                 map/Volume II/exception checks.
 neighbor side at least 3 m).

                                                                                                     The PDF also refers readers to other
 Central Commercial Artery 2026: surface          A rule that alters design/3D visualization
                                                                                                     approved RCRC parking rules; the local
 parking prohibited in the described area,        and may involve additional authority
                                                                                                     document is not the complete parking
 with further parking design provisions.          references.
                                                                                                     rulebook.

Source reading method: PDF textual content and where available rendered page screenshots; the restaurant location table on printed page 15 was
visually checked. No claim that every clause or attachment in these long guides was examined.



                                                                                                  PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 30
<PARSED TEXT FOR PAGE: 31 / 36>
                                                                                                                  URBAN COMPASS / AGENTIC X RIYADH



38.3 | Why “Put Every PDF Into RAG” Is Not Sufficient

 Finding from actual documents                                               Implication for data/design

 Scope is multi-dimensional: geographic segment, land-use
                                                                             A source-catalog and structured applicability metadata are
 eligibility, activity subtype, standalone site versus part of an
                                                                             necessary before retrieval is trusted.
 existing building.

 Several mandatory clauses are conditional calculations, such as             A deterministic rule/calculation layer is more reliable for numerical
 coverage percentages and frontage-specific setbacks.                        outputs and geometry than prose generation.

 Activity documents delegate some values to local building systems The system must follow a source dependency graph; missing
 and other referenced codes.                                       secondary source means “unknown”, not a made-up number.

 PDF tables, especially right-to-left multi-column tables, are               Document-aware parsing with page/table inspection and review of
 visually legible but can become misordered text after extraction.           extracted rules is required; naive chunking is risky.

 RCRC special guides have restricted geographic coverage and                 GIS applicability and official version tracking remain critical
 caveats on how drawings versus formal rules are interpreted.                independent of RAG retrieval accuracy.

 One filename/version mismatch was noticed in a Wadi Hanifa                  Audit metadata from cover/source authority; never choose latest
 source (v2.2 in the URL filename vs edition 2.0 on cover).                  document by filename alone.


38.4 | Working Architecture Hypothesis — Not Approved
   • Official sources + a curated document registry: issuer, document ID, scope, issue/effective dates, version, links, cross-
   references, extraction confidence and reuse authorization.
   • GIS / approved parcel lookup: parcel polygon, neighborhood/section, frontage/road type, allowed uses and overlay
   intersections. No live parcel-to-zone connection has yet been proven.
   • Structured rule store + deterministic evaluation: numeric thresholds, permitted uses, branching conditions, exceptions and
   calculations; each rule linked to an exact original source clause.
   • RAG: find explanatory passages and cite clauses, identify referenced documents, surface exceptions and produce user-facing
   narrative; do not give RAG sole authority to decide arithmetic or legal precedence.
   • Human review: verify contested, stale, conflicting, unclear or insufficiently scoped conditions; no automated legal approval. 3D
   may render only a bounded set of verified geometric inputs.
DEC-14: Use a HYBRID APPROACH as the leading hypothesis for experimentation, not a final architecture choice: official source catalog + spatial
applicability + conditional rules + RAG for explanation. The primary-source findings make a PDF-only RAG proof of concept insufficient to validate the
hackathon objective.


38.5 | New Testable Gaps

 Gap ID                                            Question / closure test                            Status

                                                   For a chosen parcel, identify the
                                                   authoritative section/overlay/allowed-use
 GAP-25                                                                                               CRITICAL / OPEN
                                                   response and prove each mapped
                                                   document actually applies.

                                                   Obtain current controlling editions and
 GAP-26                                            effective dates, including reconciling Wadi        OPEN
                                                   Hanifa T3.1 file-versus-cover version.

                                                   Extract and human-check 10 sample clauses
                                                   across PDF prose, 2D/3D graphics, tables,
 GAP-27                                                                                               OPEN
                                                   exception cross-references and numeric
                                                   rules.




                                                                                                  PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 31
<PARSED TEXT FOR PAGE: 32 / 36>
                                                                                                                      URBAN COMPASS / AGENTIC X RIYADH




 Gap ID                                              Question / closure test                             Status

                                                     Obtain or verify source-linking for the other
                                                     volumes/codes referenced by the selected
 GAP-28                                                                                                  OPEN
                                                     case, especially local building system and
                                                     parking rules.

                                                     Check actual permission to download,
 GAP-29                                              retain, transform/index and reproduce               OPEN
                                                     excerpts/figures from each source.


38.6 | Hackathon Experiment: One Realistic Multi-Source Question
Pilot question: “For a parcel in a specifically verified section, is a restaurant/café permitted, and what site constraints and technical
conditions apply?”
Required evidence chain: (1) verified parcel identity; (2) official spatial section / permitted-use record; (3) relevant area-specific guide and edition;
(4) activity-specific regulation (§1.3 / §3.1); (5) referenced local building requirements; (6) a cited answer and at most one or two validated
geometric 3D constraints. If step (2) or (5) is absent, the system should state what cannot be determined.


38.7 | Verified Public Source Links (Research References)
   • RCRC Wadi Hanifa T3.1: https://mobapps.alriyadh.gov.sa/Documents/BuildingCodes/T3.1%20v2.2.pdf
   • Balady Restaurant Requirements (2025): https://balady.gov.sa/sites/default/files/2025-11/ashtratat%20almta%60m.pdf
   • RCRC Central Commercial Artery Volume I (2026):
   https://www.rcrc.gov.sa/static/app/uploads/2026/06/Artery_Manual_Volume1_20260619.pdf
   • RCRC Wadi Hanifa T4.1 archive (2020): https://eservices.alriyadh.gov.sa/Documents/BuildingCodes/T4.1%20v1.0.pdf
   • RCRC regulation index: https://www.rcrc.gov.sa/types/regulations-ar/
VERSION UPDATE — v1.1 EN (19 Nov 2026): First audit of actual official rule PDFs rather than catalog/portal descriptions. Source and clause
examples recorded; raw text extraction risks, spatial and use eligibility dependencies, and hybrid implementation hypothesis added. No parcel
applicability, controlling edition, rights of reuse, or end-to-end compliance claim closed.




                                                                                                      PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 32
<PARSED TEXT FOR PAGE: 33 / 36>
                                                                                                                   URBAN COMPASS / AGENTIC X RIYADH




39 | GAP-02: Proving Geographic Applicability of a Regulation
Status: OPEN / CRITICAL. Source check performed on 19 November 2026. This section separates an official published workflow from a parcel-
specific proof. Nothing found so far establishes that test parcels P-01, P-02, or P-03 fall within a particular special-code section.


39.1 | Core Question and Regulatory Evidence
Question: For parcel P, how do we prove that Regulation D (and its particular geographic/urban section) governs P, rather than
merely being a plausible nearby document?

 Source                                          What it establishes                                  What it does NOT establish

                                                 Match parcel location and land-use type to
                                                                                                      No operational GIS layers, APIs or parcel-
 Original Urban Compass challenge brief, p. 6    each document’s geographic area, then verify
                                                                                                      specific results supplied.
                                                 edition and relationships among clauses.

                                                 Step 1: locate parcel on the Riyadh                  The publicly viewed PDF does not itself prove a
 RCRC Central Commercial Artery,
                                                 digital/spatial map to determine its urban           given parcel is within a specific section.
 Architectural and Design Guidelines, Vol. I
                                                 section; Step 2: apply Vol. I rules; Step 3: check   Drawings are not replacements for approved
 (2026), “How to Use”
                                                 Vol. II green corridor/connectivity provisions.      maps.

                                                 Requires a sealed survey report (PDF/DWG)
 Diriyah Gate Development Authority —            stating parcel/deed/plan and the Wadi Hanifa         No sample survey/approval for our selected
 Requirements for Design Compliance              code section assigned to the land, plus site         parcels and no public download endpoint for
 Certificate for Wadi Hanifa Code                coordinates, area, dimensions and neighboring        assigned-section polygons was obtained.
                                                 roads.

                                                                                                      Does not prove unrestricted anonymous
 Riyadh Municipality — Building Regulations      Describes parcel selection from basemap and
                                                                                                      lookup, machine-readable source, or
 Request                                         submission of ownership details.
                                                                                                      regulatory area boundaries.


39.2 | Two Evidence Paths
 Path                                            Evidence package                                     Confidence limit

                                                 A dated official parcel building-system
                                                 response or professional sealed survey/report
                                                                                                      Supports a bounded pilot case if version and
 A — Authority-linked parcel document            identifying parcel, plan, assigned code/urban
                                                                                                      provenance are checked; by itself does not
 (hackathon preferred)                           section, issuing entity and legal scope. Match
                                                                                                      demonstrate a reusable automated GIS layer.
                                                 exact parcel identifier to the submitted design
                                                 case.

                                                 Parcel boundary polygon + approved
                                                                                                      Proves spatial relationship to the datasets
                                                 document scope/urban-section polygons from
 B — Authoritative spatial computation                                                                used, but requires authoritative layer
                                                 authoritative geospatial custodians. Align CRS
 (scalable path)                                                                                      provenance and human confirmation for
                                                 and validity dates; compute
                                                                                                      partial/borderline and exceptions.
                                                 contains/intersects/overlap and record results.

                                                 User pin, aerial imagery or hand-traced raster
 C — Manually traced screenshot/approximate                                                           Not evidence of a legally applicable code:
                                                 boundary used to illustrate the workflow when
 coordinates (demo only)                                                                              results must be labeled illustrative/unverified.
                                                 official layers are unavailable.


39.3 | Minimum Reproducible Evidence Chain
   01. Fix the specific parcel ID, plan number and jurisdiction; identify a reference date (the date for which regulatory applicability is
   being assessed).
   02. Obtain an authoritative boundary polygon or a trusted parcel-level map response; record its geometry, coordinate reference
   system (CRS), source, retrieval date and any area/identity discrepancy.
   03. Obtain the authoritative regulation zone/section/overlay geometry OR an official parcel-specific certificate explicitly listing
   the assigned section; record authority, layer/date or document number.
   04. If using GIS, align coordinate systems, validate polygon geometry and classify the parcel as contained, outside or partially
   intersecting; inspect frontage/road and special overlays separately.



                                                                                                   PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 33
<PARSED TEXT FOR PAGE: 34 / 36>
                                                                                                                    URBAN COMPASS / AGENTIC X RIYADH



   05. Obtain the relevant regulation and verify its edition, effective/applicability dates, permissible-use conditions and cross-
   referenced sources. Geographic containment alone does not mean every clause applies.
   06. Save a traceable evidence record (parcel ID → zoning evidence → source/version/section → relevant article/page → output,
   with unresolved caveats). A specialist reviews uncertain or contested cases.
Spatial caution: A point inside a zone is insufficient when a parcel crosses a boundary. Even complete polygon containment is not equivalent to a
valid permit or to use-eligibility: other overlays, exceptions, frontage type, time and competent-authority interpretations can alter requirements.


39.4 | Pilot: One End-to-End Test Before Building a Full Agent
 Check / evidence                                  Pass criterion                                      Current disposition

                                                   One parcel with a repeatable identifier,
                                                                                                       NOT MET for a chosen Wadi Hanifa/Artery
 Parcel identity                                   authoritative geometry or survey and source
                                                                                                       code pilot
                                                   date.

                                                   Official parcel response states T-code, or
 Assigned urban section                            authenticated geospatial source and spatial         NOT MET
                                                   test indicate the code section.

                                                   At least one use and one overlay (where
 Related overlay / allowed-use data                relevant) checked, or the missing portion           NOT MET
                                                   explicitly recorded.

                                                   Matching controlling edition and clauses cited
 Regulation edition and evidence citation          with issuer, revision/effective date and            NOT MET for a verified parcel
                                                   page/section.

                                                   Practicing Riyadh professional confirms parcel-
 Human spot-check                                  section mapping and one expected rule               NOT MET
                                                   interpretation.

                                                   Shows proven / partially proven / insufficient
 UI result behavior                                information correctly and refuses unverified        TO TEST
                                                   regulatory certainty.


39.5 | Impact on Our Three Previously Selected Parcels
 Parcel                                            What we know                                        What we can say now

                                                   Published screenshot with parcel code and
 P-01 Al Dhubbat                                   reported area; no validated current building        No special-guide applicability demonstrated.
                                                   system/geometry.

                                                   Published survey/plan details, but source-
                                                                                                       Cannot use geometry or presume a Wadi
 P-02 Al Difa                                      polygon reconstruction has an unresolved
                                                                                                       Hanifa code section.
                                                   mismatch.

                                                   Valuation/portal snapshots disagree on
                                                                                                       Resolve identity and obtain official urban-
 P-03 Al Olaya                                     area/block; a central location alone does not
                                                                                                       section result first.
                                                   establish an Artery zone.


39.6 | Immediate Hackathon Action and Decision
   • ASK: Request ONE anonymized example from a practicing architect, surveyor, GIS custodian or competent authority: parcel ID
   and approved code/urban section, dated map/survey, and the document used for a building application. No owner identity is
   needed.
   • TEST: Try Riyadh Geoportal or Urban Maps manually using a plan/parcel lookup, save the result and source date; do not
   assume API or bulk polygon export rights.
   • FALLBACK: If a trusted section is available only as a manually verified answer, run a one-parcel demo with fixed, clearly
   attributed inputs. Avoid fictional compliance claims.
   • DEC-15: Do not close GAP-02/GAP-25 based on a general coverage statement, a Google Maps pin, or PDF text alone. Require
   the full evidence chain and preserve proof strength in the UI.

                                                                                                    PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 34
<PARSED TEXT FOR PAGE: 35 / 36>
                                                                                                                URBAN COMPASS / AGENTIC X RIYADH



39.7 | Public Primary References
   • Official Urban Compass challenge brief supplied by team: pp. 5–6, 10–12 (local project PDF).
   • RCRC 2026 Central Commercial Artery Vol. I:
   https://www.rcrc.gov.sa/static/app/uploads/2026/06/Artery_Manual_Volume1_20260619.pdf
   • DGDA requirements for Wadi Hanifa design compliance:
   https://eservices.dgda.gov.sa/Manuals/‫وا‬20%‫لكود‬20%‫التصاميم‬20%‫مطابقة‬20%‫شهادة‬20%‫خدمة‬20%‫بطاقة‬
   ‫وروافده‬20%‫حنيفة‬20%‫دي‬.pdf
   • Riyadh Municipality Building Regulations Request: https://www.alriyadh.gov.sa/ar/services/40?mainServiceCode=2
   • Riyadh Municipality Geoportal: https://rmp.alriyadh.gov.sa/ar/gis-portal
   • RCRC urban code references (Wadi Hanifa T3.1 2024 v3.0): https://www.rcrc.gov.sa/static/app/uploads/2025/04/T3.1-2.pdf
VERSION UPDATE — v1.2 EN (19 Nov 2026): Evidence-backed geographic applicability closure criteria and official survey/document path added;
GAP-02 and GAP-25 remain OPEN. Official publication and portal availability are not the same as verified per-parcel overlay geometry or API access.


40 | Team Development Workflow — Claude Code
Source: team statement on 19 November 2026. Tool selection is a team decision. The steps and safeguards below are implementation
recommendations, not facts from the official competition brief.


40.1 | What Claude Code Is — and Is Not
Claude Code is the coding assistant used by the hackathon team to inspect the repository, implement scoped changes, run tests and
propose code updates. It is not the Urban Compass runtime agent experienced by end users. Our future runtime agent, if
implemented, is a separate application component that may use an LLM plus permitted GIS, rules and retrieval tools.

40.2 | Proposed Lightweight Toolchain
 Component                                         Purpose                                          Decision / status
 Claude Code                                       Implement small, reviewed code                   TEAM-SELECTED development assistant
                                                   changes and tests from defined tasks.
 GitHub                                            Canonical code repository; branches and          PROPOSED workflow
                                                   pull requests.
 Linear or GitHub Issues                           One owner and one acceptance criterion           CHOICE NOT FINALIZED
                                                   per task; record blockers.
 Word discovery dossier                            Grounded requirements, evidence, gaps            EXISTING living artifact
                                                   and decisions.
 Next.js + MapLibre + GeoJSON                      Possible map-first MVP stack; verify as a        PROPOSED, not yet built
                                                   small spike.
 Structured rule fixtures + basic 3D               Small sourced clause set and geometry            PROPOSED, evidence gated
                                                   preview, labeled by evidence status.

40.3 | One Task, One Reviewable Result
   • 01. Define one issue with objective, files/scope, examples, tests, and explicit non-goals; identify its human owner.
   • 02. Ask Claude Code to inspect relevant files and propose a minimal plan before touching code; avoid broad rewrites.
   • 03. Implement a small change on a dedicated Git branch. Require unit tests for geometry and rule-selection logic.
   • 04. Run tests, lint/build and a real browser smoke test for user-visible work; keep a reproducible demo scenario.
   • 05. A teammate reviews the PR for correctness, security, source attribution, and accidental unsupported regulatory claims.
   • 06. Merge only after the agreed acceptance criteria pass; update the issue and document any changed assumptions or
   discovered gaps.

40.4 | First Three Claude Code Tasks (Draft)
 Task                                              Acceptance test                                  Guardrail
 MAP-01 — Riyadh map page                          A usable Riyadh basemap displays and a           No live parcel access or official coverage
                                                   documented test parcel can be selected.          claim.



                                                                                                PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 35
<PARSED TEXT FOR PAGE: 36 / 36>
                                                                                                              URBAN COMPASS / AGENTIC X RIYADH



 RULE-01 — rule display                           Selecting a use type displays a curated         Unverified use permissions stay
                                                  list of real clauses with                       UNKNOWN; do not invent regulatory
                                                  document/page/version metadata.                 values.
 VIEW-01 — 3D concept                             Button renders a basic massing preview          Mark illustrative values; no compliance
                                                  for one fixture with validated                  certification.
                                                  dimensions.

40.5 | Key Constraints
   • Protect API keys and access credentials. Use environment variables; never commit secrets or private land-owner information.
   • Keep regulatory source text and derived numerical rules separately traceable. Claude-generated code does not establish legal
   applicability.
   • Do not rely on Claude Code as the verifier of its own work; review with human teammates and direct application tests.
   • Do not let implementation outpace evidence: first prove one selected parcel, one use category, source clauses and geometric
   inputs.
DEC-16 — Team will use Claude Code as its coding assistant. Proposed repository/PR workflow, implementation stack and task definitions require
normal team agreement; they are not yet completed implementations.

VERSION UPDATE — v1.3 EN (19 Nov 2026): Claude Code working model added without changing data readiness or asserting that the MVP has been
built.




                                                                                              PROJECT DISCOVERY & READINESS | v1.0 EN • PAGE 36
