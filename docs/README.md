# Urban Compass — Project Documents

The project documentation is organised as follows:

| Folder | Contents |
| --- | --- |
| `docs/tasks/` | Scoped engineering tasks and acceptance criteria |
| `docs/references/` | Source references and searchable text extracts |
| `docs/architecture/` | System architecture diagrams (current state, not proposals) |
| `docs/screenshots/` | Screenshots from engineering PRs (currently in TASK-001 branch until merged) |
| `docs/preparing-for-final-stage/` | Final-stage readiness, integration quality gates, demo rehearsal, submission packaging, and private WhatsApp-feedback synthesis templates |

**Project requirements are distinct from regulatory authority.** The official challenge brief defines the hackathon problem; the project discovery dossier records research and unresolved decisions. Neither proves parcel zoning or that a regulatory document applies to a specific plot.

Source-of-truth priority for **project requirements** is defined in the repository's `CLAUDE.md`; it is not a precedence rule between planning regulations.

## Current team decisions

- [Final Demo Scenarios](preparing-for-final-stage/FINAL_DEMO_SCENARIOS.md) and [Final Demo Acceptance](preparing-for-final-stage/FINAL_DEMO_ACCEPTANCE.md) define the two canonical final-round journeys and their integration gate.

- [**Preparing for the Next Stage — Readiness Plan (24 Nov 2026)**](preparing-for-final-stage/NEXT_STAGE_READINESS.md): integration checkpoints, five-track handoffs, judge-ready demo and submission checklist.
- [**Private Team Feedback Process**](preparing-for-final-stage/team-feedback/README.md): private WhatsApp collection, facilitator guidance, and blank non-attributed summary/priority templates. No individual responses are stored in GitHub.
- [**Database, Area-Scoped RAG & Soft-Coded Platform — 26 Nov 2026 (PROPOSED)**](decisions/2026-11-26-database-rag-softcoded-platform.md): PostgreSQL + PostGIS + pgvector, retrieval only inside deterministically selected documents, domain knowledge as data and config with guardrails kept in code. Needs approval from all tracks.
- [**Spatial Identity & Regulation Discovery — 21 Nov 2026**](decisions/2026-11-21-spatial-identity-regulation-discovery.md): the shared architectural direction, layered regulation discovery, activity filtering, evidence boundaries, optional Knowledge Graph, and next work by track.
- [**Public demo architecture (diagram)**](architecture/2026-11-21-public-demo-architecture.svg): client, server, data, external services and CI/CD as deployed on Vercel after PRs #46–#49.
- [**Video — «قبل بوصلة العمران» v1**](https://github.com/KhaledWaleedAlkamel/urban-compass/releases/tag/before-video-v1): 40 s problem-only story (part 1 of 2), published as a GitHub Release asset so the repository stays light.
- [Session & Decision Log](SESSION_AND_DECISION_LOG.md): chronological discussion and decision record.
- [Spatial Identity P0 research spike (GitHub #43)](https://github.com/KhaledWaleedAlkamel/urban-compass/issues/43): AI-assisted proof and permitted spatial-data availability audit.

## Source handling

Read `docs/references/README.md` before citing any extracted text. Machine-readable extracts are for indexing and search, not layout-faithful copies of PDFs or Word documents. Check source pages/tables and revisions when a decision hinges on wording or spatial applicability.

The original PDF/DOCX files are kept off GitHub by the existing ignore policy until explicitly uploaded from the local source bundle; these extracts do **not** replace originals.
