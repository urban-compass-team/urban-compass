# Decision note — Authority layers on the map

**Date:** 29 Nov 2026 · **Owner decision:** Khaled · **Status:** implemented in the PR that adds this file
**Relates to:** ADR #50 (database, area-scoped RAG, soft-coded platform), the scope editor (#63), removal of the illustrative scopes (#64)

## What

Anyone viewing the public map can hover (or tap) a point and see which authorities' regions cover it. Team editors maintain the data on `/editor`:

1. **+** creates a layer for one authority (pick a name from the document register, or type one).
2. Each layer holds the authority's **document references** (title, link, edition, effective date, status).
3. Editors draw **regions** into the active layer and save them. The map updates without a redeploy.

## Decisions (owner, 29 Nov 2026)

| Question | Decision |
|---|---|
| Who can save? | **Team editors only**, with a shared passcode for now. Everyone can view and hover. |
| Storage | **Supabase Postgres + PostGIS**, as ADR #50 D1 proposes. |
| "Documents stored in an entity" | **References only.** No files are uploaded, so official PDFs whose terms forbid republication are never re-hosted. |
| Timing | Core before the 30 Nov freeze; unfinished parts stay off `main`. |

## Design

- **Modules with their own tests:** contract (`lib/layers/model.ts`), spatial lookup (`lib/layers/spatial.ts`), the `LayerStore` interface with memory and Postgres implementations sharing one contract test, editor session (`server/auth/editorSession.ts`), HTTP handlers independent of Next.js (`server/layers/api.ts`), thin route files, a browser client, and UI components.
- **Scales without code changes:** one GeoJSON source and two style layers coloured by each feature's `color`, however many authorities exist. Hover uses MapLibre's `queryRenderedFeatures`. The server's point lookup uses a GiST index. The editor uses a grid index that handles city-sized regions.
- **Rules in code and database:** hand-drawn regions are always `approximate`, and they and editor-entered documents can never be `verified`. Geometry must be one valid polygon without holes inside Saudi Arabia. A region can only link its own authority's documents. Concurrent edits are caught by a `version` check, returning 409 instead of overwriting.
- **Security:** writes need a signed, httpOnly, SameSite=Strict session cookie, plus a same-origin check and per-address rate limits. Tables live in a `layers` schema with row level security on and no policies, so Supabase's public REST API cannot reach them. No secrets in git.

## Addendum (29 Nov 2026, evening): requirement sets

**Owner decision:** connect the extracted requirement files to the layers.

The structured requirement files (`Json_Wadi_Hanifa/`, `Urban_Code/`, `RCRC_Design_Guidelines/`) are compiled into a catalog of 22 requirement sets with 1,797 records. Each set gets a stable `RQ-###` id. A layer document links to a set through its existing `registerId`, which needs **no database migration**.

A point lookup (`/api/requirements-at`) walks from point to region, to documents, to requirement set. The map shows the result as a "candidate" card. Records stay `partial`, and the original PDFs are still not stored (the "References only" decision stands).

## Known gaps

- **One shared passcode, no per-person accounts.** Audit fields record the name an editor types. Rotate the passcode or secret to sign everyone out.
- **Rate limits are per server instance** (best effort, as for the explain route).
- **The agents only see requirement *samples*.** `/api/explain` gets up to 36 cited sample requirements per point; `/api/compliance` shows candidate sets beside its reviewed answer, not inside it. Full retrieval over all records (ADR #50, area-scoped RAG) is still to come.
- **No undo history.** A deleted region is gone, apart from database backups.
- **Moving a saved region to another authority layer is not supported.** Delete it and draw it again.
- **The Supabase region and data residency are still open questions** (ADR #50 §3).
