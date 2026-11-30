# Urban Compass — Claude Code Project Guide

> **CURRENT TEAM DECISION (2026-11-20):** Five active participants choose their **own** unassigned tracks; see `.claude/skills/urban-compass-pm/SKILL.md`. Active GitHub issues are TRACK 1 #11 (map, site search and app shell — integration host), TRACK 2 #20 (site evidence, land use and applicability — demo narrative after its research limit), TRACK 3 #14 (requirements, editions and relationships), TRACK 4 #16 (contracts, deterministic pipeline and AI agent — contract steward), TRACK 5 #18 (**mandatory interactive 3D**). Cross-track checklist #19 is a shared gate, not a sixth track; it holds Step 0, contracts v0 and the checkpoints. **GitHub is the only task system; no Linear.** Earlier references to individual owners, four participants, 3D as optional, the agent as optional, or a strictly sequential milestone order are superseded by this decision. **Both map click and plan+parcel search are required**. 3D works on labelled demo/user inputs and must not claim official regulation compliance. A track is done only when its output is visible in the running app on `main` through the shared contracts.

> **Status:** Hackathon project | **Working language for project documentation:** English | **End-user UI:** Arabic
> **Purpose:** Shared instructions for Claude Code used by all team members. This file guides development; it is not a source of urban-planning law.

## 1. Mission and user value

Urban Compass (بوصلة العمران) helps a **designer or reviewer** understand urban-planning requirements for a selected land parcel in Riyadh. Property owners and developers are additional potential users.

The intended user journey is:

1. Select a parcel on an interactive map.
2. Identify its **permitted land uses**, using trustworthy parcel/zoning evidence.
3. Select the intended project or activity (for example, residential or a restaurant), **only if its permissibility is supported**.
4. Find the applicable general, area-specific, and use-specific regulations; check editions, scope, exceptions, and relationships between clauses.
5. Display requirements in an **Arabic sidebar**, with document/page/clause citations and conspicuous uncertainty flags.
6. On demand, show a **conceptual 3D representation** of a small number of geometrically representable, traceable requirements.

The official 13-page challenge brief explicitly asks for a 3D representation of requirements that can be represented geometrically; it does **not** require comprehensive 3D modeling of all laws or Riyadh. Primary users explicitly named in the brief are **designer** and **reviewer**.

## 2. Sources of truth and precedence

Use the following hierarchy **for project requirements**, not as a legal precedence rule between regulations:

1. **Official challenge brief:** `docs/references/بوصلة العمران.pdf` (user-supplied original; if absent from repository, request it — do not invent content). Relevant pages: 2–3 (problem), 4–6 (workflow and document scope), 7–8 (solution elements and conflict handling), 9–12 (users, deliverables, success criteria).
2. **Project discovery dossier:** latest team-approved `Urban_Compass_Project_Discovery_v*.docx` (currently v1.3 EN), including evidence IDs, gap register, and decisions. If unavailable in the repository, ask for the file before claiming to quote it.
3. **Stakeholder meeting notes:** useful for intent and candidate scenarios, but not evidence that a rule is legally binding or an API is accessible.
4. **Primary regulation documents and official parcel/zone records:** authoritative *only within their verified edition, effective date, geographic scope, legal status, and usage permissions*.
5. **Code/config/test fixtures:** implementation evidence, not regulatory authority.

Never guess which regulation overrides another. **Document recency alone does not prove legal precedence.** Apply a precedence rule only when an approved rule and its scope are documented; otherwise surface a potential conflict for human review.

## 3. Explicit MVP boundary

**Build one demonstrable, narrow end-to-end flow before expanding.**

- One selected Riyadh test area or parcel, with a traceable source for its location and applicable zone/section.
- One or two intended uses; do not show unsupported uses as permitted.
- A small, curated set of actual requirements and citations from official source documents.
- At most one or two 3D-renderable constraints (e.g., setback or height) with verified numerical inputs.
- An Arabic interface with map, sidebar, source references, and a “Show 3D” action.
- Clearly separate **verified**, **partially verified**, **unknown**, **conflicting**, and **demonstration-only** data.

**Out of scope for the first vertical slice:** citywide coverage, binding compliance certification, automatic municipal approval, real-time government integrations that are not authorized and verified, exhaustive PDF ingestion, full BIM/CAD, and utilities such as drainage/electricity unless reliable inputs are obtained.

Existing candidate test parcels (Al Dhubbat, Al Difa, Al Olaya) are **not yet validated end-to-end**. They have missing or conflicting attributes; do not silently promote them to official reference cases.

## 4. Proposed stack (not yet a binding decision)

- **Web application:** Next.js + TypeScript.
- **Interactive map:** MapLibre GL JS, with a properly licensed map-tile provider and required attribution.
- **Spatial data for small MVP:** GeoJSON with declared coordinate reference system, verified provenance, and polygon validity.
- **Spatial predicates:** Turf.js or a similarly tested library. Do not confuse point-in-polygon with full parcel-polygon intersection.
- **Requirements registry:** small, versioned structured dataset (JSON or database), linked to original source pages/clauses.
- **3D:** simple deterministic massing / extrusion in the browser; do not ask an LLM to invent building geometry or regulatory dimensions.
- **AI layer:** required by the brief (p.12) and built in parallel by Track 4 against labelled fixtures. The main path is a deterministic `analyzeSite()` pipeline; the LLM explains its output and may call the same typed tools for follow-up questions. Deterministic functions decide applicability, geometry and numerical checks. RAG/embeddings are not needed for a handful of clauses.

**Do not install an agent framework, vector database, or cloud service merely to appear “agentic.”** First identify the missing capability and build the smallest test that justifies it.

## 5. Critical data constraints

- A commercial basemap (Google Maps, MapTiler, etc.) does **not** by itself contain authoritative parcel or zoning boundaries.
- The Riyadh Municipality Geoportal has a documented interactive map, but **programmatic API access, data export rights, complete zoning layers, and rule applicability are not yet established**.
- A map click yields coordinates, not automatic proof of parcel identity or permitted use.
- A regulatory document URL does not establish that its edition remains effective or that it applies to the selected parcel.
- A site may fall inside, outside, or **partially intersect** a regulation's area. Record source, projection, method, tolerance, and edge cases.
- Missing or inconsistent area, frontage, street width, parcel geometry, or activity classification must result in **unknown / needs verification**, not fabricated values.
- Never scrape protected services, circumvent access restrictions, or store/reproduce documents beyond permission.

### Minimal regulation record (illustrative schema, not legal findings)

```ts
// A representation to adapt after inspecting real regulation clauses.
type Regulation = {
  id: string;
  title: string;
  issuer: string;
  sourceUrl: string;
  documentVersion: string | null;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  pageOrClause: string;
  geographicScopeId: string | null;
  permittedUseIds?: string[];
  conditionText: string;
  structuredConstraint?: {
    kind: 'setback' | 'max_height' | 'coverage' | 'other';
    value: number;
    unit: string;
    appliesWhen: string;
  };
  evidenceStatus: 'verified' | 'partial' | 'unknown' | 'conflicting' | 'demo';
};
```

Do not populate numeric values from memory or convenient examples while labeling them as official. Demo fixtures must include a visible `demo` status and be clearly marked in the UI.

## 6. Mandatory development loop

For **every** issue:

1. Read the issue, inspect the relevant files and source/evidence records, and write a **short implementation plan**.
2. Identify open assumptions and ask for a decision if a missing fact would make the change misleading or unsafe.
3. Write or update a focused test **first** where feasible (TDD); for visual behavior, define a concrete manual verification checklist.
4. Implement the **smallest** change that passes the test. Prefer small, reviewable files and explicit interfaces; avoid broad rewrites.
5. Run relevant lint, typecheck, unit tests, and build checks. Do not claim a command ran unless it actually did.
6. Verify the user-facing behavior, including Arabic labels, mobile layout, map interaction, and empty/error/unknown states.
7. Report changes, test commands/results, limitations, and new gaps, then merge once CI is green (see §7). No approval from the repository owner or a reviewer is needed.

Never hide a test failure, bypass an authorization check, hardcode a passing result for a live case, or delete tests just to satisfy CI.

## 7. Team collaboration and GitHub

- Work from one shared repository. Small issue-based branches (e.g. `feat/map-parcel-selection`) are recommended so CI runs before a change reaches `main`; pushing directly to `main` is also allowed.
- Associate each branch and pull request with one scoped task and a measurable acceptance criterion.
- Avoid parallel edits of the same core files without coordinating ownership.
- **Every collaborator may merge their own work into `main` without waiting for the repository owner's permission or a teammate's review** (owner decision, 29 Nov 2026). Merge your own pull request, or push directly to `main`, once CI (lint, typecheck, tests, build) passes. Asking a teammate for a second look is welcome but optional.
- A green CI run is the only merge gate: never merge over a failing CI check. The Vercel check is different: on a teammate's commit it shows "Deployment was blocked" (see the next point) and does not block merging.
- Production deploys on Vercel only from commits authored by the repository owner (Hobby plan). A teammate's merge or push reaches `main` but goes live only after the owner's next commit or a manual Redeploy in Vercel. Do not report a change as live until the production site shows it.
- No secrets or API keys in source control. Use environment variables and a checked-in `.env.example` without real secrets.
- Keep a short decision/gap note for consequential assumptions, especially data provenance and regulatory logic.

## 8. First implementation milestones and acceptance criteria

These milestones are **acceptance levels for the integrated product, not a work order**. The five tracks work in parallel against shared contracts and labelled fixtures (see #19); the milestones describe what the combined app must show.

### Milestone A — Interactive map, no regulatory claims

- Riyadh basemap is visible with attribution.
- Selecting one **explicitly labeled test parcel geometry** opens an Arabic details sidebar.
- Unknown parcel clicks show “بيانات هذه القطعة غير متوفرة في النسخة التجريبية” or equivalent, not invented zoning.
- Source/provenance and test-data status are visible.

### Milestone B — Traceable regulations

- A verified use can be selected and its applicable source clauses appear in the sidebar.
- Each displayed condition points to an identifiable document, page/section, version and verification status.
- A missing rule or unresolved overlap is shown as such; no silent precedence by document date.

### Milestone C — Bounded 3D explanation

- “Show 3D” renders the selected parcel from explicit inputs. A value is presented as a regulatory constraint only with validated units, provenance, parcel geometry and applicability.
- If using illustrative inputs, label them as a **conceptual demonstration, not an official compliance result**.
- Compare generated geometry against known test values and edge cases.

### Milestone D — Runtime agent (Track 4)

- The agent explains the deterministic `analyzeSite()` result and may call the same typed tools for follow-up questions; it never drives the main decision path.
- Tools return typed, auditable results; the agent does not make binding regulatory approvals.
- Unknown data produces an explicit request for clarification or a safe stop.

## 9. Definition of done

An issue is complete only when its acceptance criteria are met, tests/verification are recorded, sources and licensing are respected, uncertain states are honest, and the change is merged into `main` with CI passing. A polished screenshot without validated rules is not “complete.”

## 10. How to respond to developers using Claude Code

Keep replies compact and actionable. For each implementation task use:

- **Plan:** up to 5 concrete steps.
- **Assumptions/gaps:** what is unverified and how it affects this task.
- **Changes:** files touched and reason.
- **Verification:** commands actually run and results.
- **Next issue:** smallest unblocked follow-up.

Work on **one mini-task of one track at a time**. Do not autonomously proceed through several mini-tasks, tracks or milestones in one large generation.

---

**Status of this document:** team bootstrap guide, to be refined when the first repo is created and responsibilities are assigned. **Do not mistake suggested architecture for a finished implementation or officially verified regulatory dataset.**
