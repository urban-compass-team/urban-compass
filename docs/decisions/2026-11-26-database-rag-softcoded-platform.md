# Decision Record — Database, Area-Scoped RAG, and a Soft-Coded Platform
**Date:** 26 November 2026 · **Status:** PROPOSED — needs team approval (CLAUDE.md §7) · **Amends:** items listed in §9

> **ملخص بالعربي:** نعتمد قاعدة PostgreSQL واحدة (PostGIS للجغرافيا + pgvector لـ RAG) بدل ملفات JSON، ونبني RAG «محصورًا بالمنطقة»: الكود يحدد المستندات المرشحة جغرافيًا أولًا، ثم يبحث النموذج داخلها فقط ويستشهد. وكل معرفة المجال (الجهات، المستندات، البنود، الشروط، الأنشطة، القيم) تصبح **بيانات وإعدادات** لا كودًا ثابتًا — مع إبقاء قواعد الحماية (حالات الأدلة، منع الترقية إلى «موثّق»، عدم الحسم بالتاريخ) في الكود عمدًا لأن الإعدادات يجب ألا تستطيع إضعافها.

This record does **not** change any regulatory claim, and it does **not** promote any data. It decides *where* data, rules and tunables live and *how* retrieval works, while keeping every guardrail from CLAUDE.md and the [21 Nov decision record](2026-11-21-spatial-identity-regulation-discovery.md).

---

## 1. Context — why decide now

The public demo (PRs #46–#49) now has 6 coverage scopes, 8 real official documents (links only), a point-anywhere spatial identity, an area-scoped explanation agent and Track 5's 3D villa. The next step the team asked for is **many areas, many documents, and an agent that searches the regulation set of a specific area**.

The architecture as deployed today is shown in [the public demo architecture diagram](../architecture/2026-11-21-public-demo-architecture.svg).

Three things block that today:
1. **Everything lives in code.** Scopes, documents, clauses, numeric demo values, activities, colours, model name, rate limits and the map view are TypeScript constants (inventory in §4.4). Adding one document or area means a code change, a review, and a redeploy.
2. **No persistence or spatial queries.** Applicability runs in JSTS over in-memory fixtures (#30). That is fine for 6 polygons but not for real coverage layers.
3. **No clause-level text search.** Answering "what applies here, and why" over several documents needs retrieval with citations, not a hand-written list.

The 21 Nov record already anticipated this: *"Evaluate PostGIS if persistent geometry and spatial-query scale justify it"* and *"relational tables are enough initially"*. This record states that justification and keeps the relational direction.

## 2. Decisions at a glance

| # | Decision | Replaces |
|---|---|---|
| D1 | One **PostgreSQL** database with **PostGIS** and **pgvector**. SQL, not NoSQL. | JSON fixtures as the system of record |
| D2 | **Soft-coded platform.** Domain knowledge lives in data and tunables in validated config. Only safety invariants stay in code. | Constants in `src/data/*`, `route.ts`, `map-config.ts` |
| D3 | **Area-scoped RAG.** Deterministic spatial candidates come first; retrieval runs only inside them; citations are checked after generation. | A hand-assembled agent context |
| D4 | Ingest document **text only into an internal index** until reuse permission is confirmed. The public surface stays citations and links. | "Links only" (kept for the public demo) |
| D5 | **SQL migrations** own the schema. **zod** validates at the boundaries, and a CI parity test keeps them aligned. | zod as the only schema |
| D6 | **PostGIS** owns spatial predicates with the same semantics as #30. JSTS tests become the parity oracle. | JSTS at runtime |

## 3. D1 — Database: PostgreSQL + PostGIS + pgvector

**Why SQL.** Our core data is relationships plus constraints: authority → document → edition → clause → clause relationship, scope → candidate document, parcel → inside → scope. Every row carries an evidence status and provenance. Postgres gives:
- foreign keys and joins for these relationships;
- CHECK constraints that mirror the zod evidence rules;
- PostGIS for "is this parcel inside / partially inside this scope";
- pgvector for retrieval in the same query as the spatial and edition filters;
- history tables for editions and audit.

**Why not NoSQL** (e.g. MongoDB or Firestore): it fits schema-free documents at large scale. Our risk is the opposite: broken relationships, unenforced statuses, and spatial joins done in application code. Raw extraction output can still be stored as `jsonb` in Postgres.

**Why not a graph database** (unchanged from 21 Nov): relational tables answer every query we have tested. We will revisit only if a measured query needs graph traversal.

**Provider.** Supabase is preferred: Postgres plus PostGIS plus pgvector, private storage for source files, a connection pooler for Vercel serverless, and an official Claude Code plugin with MCP. Neon via the Vercel Marketplace is an acceptable alternative. The final choice comes after spike S1 (§10). The region and data-residency requirements are **open questions**. Use a **development project only**; there is no production data and no service keys in git (`.env.example` only).

## 4. D2 — The platform is soft-coded

**Principle.** *Adding an area, a document, a clause, an activity or a tunable must not require a code change.* Code holds **mechanisms**. Data and configuration hold **content and parameters**. One exception is deliberate: **guardrails stay hard-coded**, so that no data edit can weaken them.

### 4.1 Tier A — Domain data (database, versioned, with status and provenance)
- Authorities and their Arabic display names
- Documents, editions (observed label, effective date, status, provenance, `reuse_permission`) and official URLs
- Coverage areas (geometry, owning document edition, status, provenance)
- Parcels, both demo and authorised (geometry, identity status, provenance)
- Activities and use classes, with their Arabic labels
- Clauses: locator (page, section), summary, optional permitted text, status
- **Clause conditions** as structured data (see §4.4), not `if` statements
- Clause relationships: complementary, conflicting or unresolved, with precedence evidence only when approved
- Geometry constraints: setback, height and coverage values linked to a clause
- Demo scenarios, kept in the same tables and marked `demo` everywhere

### 4.2 Tier B — Configuration (environment and an `app_config` table, zod-validated at startup)
- LLM provider, model, temperature and max tokens; the embedding model and its dimensions
- Retrieval settings: top-k, hybrid weights, minimum similarity
- Rate limits: window, per-IP limit, daily cap, tracked-IP cap
- Map: style URL, attribution, initial view; demo camera views
- Feature flags: captions, 3D envelope, villa layer, explain agent, public text exposure
- Asset URLs (villa GLB)

Invalid configuration **fails closed**: the app refuses to start, or the feature turns off. It never silently falls back to a permissive default.

### 4.3 Tier C — Hard-coded on purpose (changed only by a code PR, tests and a decision record)
- The five statuses and `evidenceSupports` / `summarizeVerification` (conflicting > demo > unknown > partial > verified)
- "An AI or model output can never set `verified`"; "demo can never be promoted"
- "No precedence by document date"; precedence only with recorded approval evidence
- Deterministic geometry and condition-evaluation algorithms
- The citation post-check in RAG (§5)
- Authorisation and abuse controls (their *limits* are Tier B; their *existence* is Tier C)

### 4.4 Clause conditions as data (no code in the database)
Conditions use a small typed condition language, interpreted by one deterministic evaluator:
```json
{ "all": [
  { "fact": "activity",        "op": "in",  "value": ["residential"] },
  { "fact": "spatial:SCOPE_ID", "op": "eq", "value": "inside" },
  { "fact": "frontage.streetClass", "op": "eq", "value": "primary" }
] }
```
- **Three-valued logic:** a missing or unverified fact gives `unknown`, never `false`. This matches the "missing data → unknown" rule.
- No `eval`, no SQL fragments, no regex from data. The operators are a fixed allow-list in code (Tier C).
- Each evaluation returns a trace: which facts were used and which were unknown. The UI and the agent explain from that trace.

### 4.5 Inventory: what is hard-coded today and where it moves

| Today (file on `main`) | Hard-coded content | Moves to |
|---|---|---|
| `web/src/data/spatialIdentityDemo.ts` | 6 scope definitions, colours, demo clauses, the 3 m / 8 m / 60 % demo values, camera views | Tier A seed (`demo`) + Tier B views |
| `web/src/data/documents.ts` | 8 official documents, URLs, publisher scope text | Tier A `document` / `edition` |
| `web/src/data/activity.ts` | Activity list and labels | Tier A `activity` |
| `web/src/data/fixtures/*.json` | Demo geometries | Tier A seed (`demo`) |
| `web/src/app/api/explain/route.ts` | Model `deepseek-chat`, temperature 0.3, endpoint, rate limits | Tier B config (the system prompt's *guardrail sentences* stay Tier C) |
| `web/src/lib/map-config.ts` | Basemap URL, initial view | Tier B |
| `web/src/components/map/villaModelLayer.ts` | GLB URL | Tier B |
| `web/src/content/ar.ts` | Arabic UI copy | **Stays** as a content file (already separated from logic). Domain labels move to Tier A. |
| `web/src/contracts/evidence.ts` | Status lattice and rules | **Stays** Tier C |

## 5. D3 — Area-scoped RAG

```text
site (point or parcel)
  └─ PostGIS: which coverage areas contain or intersect it?   (deterministic, D6)
      └─ candidate document editions  (+ general, non-spatial documents)
          └─ retrieval ONLY inside those editions: hybrid search
             (Arabic full-text + pgvector), filtered by activity and status
              └─ condition evaluator on retrieved clauses       (deterministic, §4.4)
                  └─ LLM explains, citing clause IDs
                      └─ citation post-check: every cited ID must be in the retrieved set
                         and must carry its status; on failure → deterministic fallback text
```
- **Chunk unit = one clause**, with metadata: document, edition, page, section, status and `reuse_permission`. No fixed-size token chunks.
- **The model decides nothing.** It does not decide geometry, applicability, permission or precedence. Retrieval narrows candidates; deterministic code evaluates them; the model explains.
- **Embeddings:** a multilingual model with strong Arabic support, chosen by measurement, not reputation. DeepSeek's embedding availability is **unverified**, so the embedding provider is an open decision. Sending regulation text to any external provider is subject to D4.
- **Evaluation before exposure:** a golden set of at least 30 Arabic questions (Track 3) with expected citations. Gates: citation precision; zero citations outside the candidate set; "unknown" returned when evidence is missing.

### 5.1 Inputs inventory — who supplies what
Added 28 Nov 2026 from a reading of the official brief (`docs/references/بوصلة العمران.pdf`; page numbers below refer to it). The agent's quality depends less on **how many** inputs exist than on **who owns each one**. Everything the user cannot reasonably know must come from us or from the authorities, never from a guess.

**Design rule:** never ask the user for something the system can look up. The user gives two inputs; anything else is asked **only when a rule's condition needs it**.

#### Group U — from the user, at runtime
| ID | Input | Required? | Why |
|---|---|---|---|
| U1 | **Site**: parcel number (plan + parcel, from the deed or a permit), or a map click | Required | Brief p4 «تحديد الموقع». A click gives coordinates, not a parcel identity (CLAUDE.md §5) |
| U2 | **Intended activity or activities** (several for a mixed-use building) | Required | Brief p5: requirements depend on the activity inside the building |
| U3 | **Project facts**: floors, units, floor area, … | Only when asked | Needed only when an evaluated condition (§4.4) references them |
| U4 | Role: designer or reviewer (brief p9) | Optional | Changes the view, not the logic |

#### Group K — from us: curated knowledge, once per guide
The brief defines a new guide as two inputs, «دليل الاشتراطات + نطاق تطبيقه جغرافيًا» (p10, p12). In practice they expand into:

| ID | Input | Prepared by | Effort |
|---|---|---|---|
| K1 | Guide metadata: issuer, title, edition, effective date, status, the edition it supersedes, official URL, `reuse_permission` (D4) | Track 2 | Low |
| K2 | **Geographic scope**: polygon or "citywide", with CRS, source and method | Track 2 | Medium. Official boundaries are often not published as GIS data |
| K3 | Clauses: text, page, clause number (chunk unit, §5) | Ingestion (PDF, Arabic OCR where scanned) | Medium |
| K4 | **Structured requirements**: topic, applicable uses, condition (§4.4), value, unit, citation | LLM drafts, **a human verifies** (Track 3) before leaving `partial` | **High. Most of the effort is here** |
| K5 | **Activity crosswalk**: user activity → land-use classes → each guide's own use names | Track 3 | Medium. Without it, applicability cannot be evaluated |
| K6 | **Topic vocabulary** (setback, height, coverage, parking, …) | Track 3 | Low. Without it, requirements from different guides cannot be compared (brief p8) |

#### Group A — only the authorities can supply these (blockers)
| ID | Input | Status on 28 Nov |
|---|---|---|
| A1 | **Parcel geometry + ID** | Not available: Geoportal API access and export rights not established |
| A2 | **Regulatory land use / zoning of the parcel** (brief p5) | Not available |
| A3 | **Parcel attributes used by conditions**: area, frontage, adjacent street widths, corner parcel | Not available |
| A4 | **Approved precedence rules** between guides (brief p8, p10 «عند توفرها») | None known. Conflicts are flagged, never resolved by date |
| A5 | Interpretation of ambiguous cases | Human specialist (brief p10: refer unresolved cases) |

Configuration (model, retrieval settings, thresholds, rate limits) is **not** a domain input; it is Tier B (§4.2).

#### What the agent does when an input is missing
Conditions evaluate to `true`, `false` or `unknown` (§4.4). On `unknown`, the action depends on who owns the missing value:

| Missing value belongs to | Agent action |
|---|---|
| The user (U3) | Asks one specific question, then re-evaluates |
| Data (A1–A3, K2) | Shows "unknown / needs verification" with the reason; never guesses |
| A rule decision (A4) | Shows both requirements as a potential conflict and refers to a specialist |

"Working perfectly" therefore means: **complete over the ingested guides, correct for the inputs present, and explicit about everything else**. It is measured with the golden set above, not by impression.

#### Minimum input set for one honest end-to-end parcel
- 1 parcel with verified A1–A3. This is the hardest item, because it depends on the authorities.
- 1–2 activities with their K5 crosswalk.
- 1–2 guides with K1–K2 and 5–10 verified K4 requirements tagged with K6 topics.
- 0 precedence rules is acceptable: conflicts are flagged, not resolved.

## 6. D4 — Document content and rights

- Reuse and indexing permission for the official PDFs is **not confirmed** (PR #39 is still unmerged for this reason).
- Each `edition.reuse_permission` is `confirmed`, `restricted` or `unknown`. Text may be ingested into an **internal-only** index for development. The public API returns **citation metadata, official link and status only** unless permission is `confirmed`.
- Original files go to private storage, never to git and never to a public bucket.
- No scraping of protected services. The Geoportal stays out of scope.

## 7. D5 — Schema ownership

- **SQL migrations are the source of truth** for tables and constraints. The tool (Supabase CLI or Drizzle) is chosen in spike S1.
- **zod contracts stay** at every boundary: rows read from the database, API input and output, and configuration.
- **CI parity test:** every seed row must parse through the zod contracts, and every contract enum must equal the matching database CHECK list.

## 8. D6 — Spatial predicates in PostGIS

- `inside` = `ST_CoveredBy(parcel, scope)`. `partial` = interiors intersect with area > 0 but not covered. Edge-only or corner-only contact = `outside`. Invalid or missing geometry = `unknown`. This matches #30 exactly.
- The JSTS implementation and its tests stay as the **parity oracle**. The same fixtures must give the same answers in both engines before JSTS is removed from runtime.
- Geometry is stored in WGS84 (SRID 4326), with metres computed in an appropriate projected CRS. Area and distance are never computed on raw longitude/latitude.

## 9. What this amends (explicitly)

| Earlier statement | Where | Change |
|---|---|---|
| "No database; fixtures are versioned JSON in the repository." | `docs/tasks/TASK-002.md` non-goals | Superseded by D1. JSON stays as **seed/import format**. |
| "Spatial data for small MVP: GeoJSON…" | CLAUDE.md §4 | Amended. GeoJSON remains the exchange format; Postgres stores the data. |
| "Do not require… a full PostGIS deployment just to show the first complete demo." | 21 Nov record §2 | First demo already shipped without it. PostGIS is now justified by many areas and documents. |
| "AI layer: optional after the deterministic end-to-end path works." | CLAUDE.md §4, Milestone D | Kept. RAG is allowed only behind the deterministic candidate step (D3). |
| "Do not install… vector database, or cloud service merely to appear agentic." | CLAUDE.md §4 | Satisfied. pgvector is inside the one database, and spike S3 must prove the capability gap first. |
| Agent context assembled in code | `web/src/data/spatialIdentityDemo.ts` | Replaced by the D3 pipeline. |

**Unchanged:** a click is a coordinate, not a parcel; scopes may overlap; site comes before activity, and activity is not permission; verified clause text is not verified applicability; the five statuses; code decides and AI explains; no precedence by date; no Geoportal scraping; Next.js, MapLibre, OpenFreeMap and Vercel; the graph database stays deferred.

CLAUDE.md and TASK-002 are **not edited by this record**. A follow-up PR updates them after approval.

## 10. Rollout — smallest test first

| Spike | Proves | Done when |
|---|---|---|
| **S1** Database + parity | The current demo can run on Postgres | Demo seed loaded; PostGIS answers equal JSTS on all existing fixtures; parity CI test green |
| **S2** Config | Soft-coding works | Rate limits, model and map view come from validated config; an invalid config fails closed in a test |
| **S3** One document, internal | RAG adds value | 5 clauses from ONE document ingested internally; 10 golden questions; citation post-check enforced; result compared with the no-RAG baseline |
| **S4** Many areas | Scale-out | A new area and document are added **by data only**, with no code PR |

No spike exposes ingested text publicly (D4).

## 11. Risks and open questions
- **Parcel data (A1–A3 in §5.1)** is the input the whole project depends on and the one no engineering can produce: owner Track 2 / organisers. Ask the municipality for at least one parcel with its land use and street widths.
- **Reuse permission** for document text: owner Rahaf (Track 2) / organisers.
- **Embedding provider and data residency:** owner Layan (Track 4).
- **Who reviews ingested clauses** before they can leave `partial`: owner Track 3.
- **Supabase or Neon, and the region:** decided after S1.
- **Arabic full-text search quality:** measured in S3, not assumed.
- **Two engines during transition** (JSTS and PostGIS): mitigated by the parity oracle.

## 12. Approval

| Area | Owner | Approved |
|---|---|---|
| Data, spatial, rights (D1, D4, D6) | Track 2 | ☐ |
| Clauses, conditions, golden set (D2 §4.4, D3) | Track 3 | ☐ |
| Contracts, pipeline, agent (D3, D5) | Track 4 | ☐ |
| Map, config, UI (D2 Tier B) | Track 1 | ☐ |
| 3D assets (D2 Tier B) | Track 5 | ☐ |

Until all boxes are ticked, this record is a proposal and the demo keeps running as it is.
