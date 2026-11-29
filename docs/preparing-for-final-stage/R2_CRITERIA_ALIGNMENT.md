# Round 2 — Criteria Alignment Map

**Source of the criteria:** [AGXR R2 evaluation criteria](../references/competition/AGXR-R2-evaluation-criteria.md). There are 8 criteria and **no published weights**, so each one counts equally.
**Deadline:** presentations are submitted on **Mon 30 Nov, 12:00**; the judging panel sits **14:00–17:00** ([agenda](../references/competition/AgentX-Al-Riyadh-R2-agenda.md)).
**Last reviewed:** 26 Nov 2026. Statuses follow the readiness-plan rule: `VERIFIED` · `DEMO` · `DECIDED` · `UNKNOWN` · `BLOCKED`.

> Use this file to decide **what to work on next**. Every PR until submission should state which criteria (1–8) it serves. If a task serves none, it waits until after 30 Nov.

## 1. Criterion → evidence → gap

| # | Criterion | What we can show today (checked 26 Nov) | Status | Gap / risk | Action before 30 Nov 12:00 | Owner |
|---|---|---|---|---|---|---|
| 1 | **Solution fit** | Live demo walks the exact problem from the brief: one site → overlapping scopes → candidate documents → activity filter → honest unknowns. [Live link](https://urban-compass-khpdry-7974.vercel.app) | `VERIFIED` (demo data) | Judges may ask "is this real Riyadh data?" | Open the pitch with the brief's problem statement; show one real-evidence example (Irqah, #45) **only if merged and verified** | Track 1 + pitch owner |
| 2 | **Innovation and originality** | "Spatial identity": several authorities' scopes on one site, five independent evidence statuses, area-scoped retrieval (proposed in #50), and the AI explains but never decides | `DEMO` / `DECIDED` | Not yet framed against existing tools (Balady activity search, Geoportal lookup) | One slide: "what existing portals give vs. what we add" (overlap + why + uncertainty). No invented competitor claims | Pitch owner |
| 3 | **AI design** | `/api/explain` with grounded prompt, rate limits, citation-safe fallback; Track 4 agent work in #31–#36; RAG design in #50 | `DEMO` | **Production currently runs the deterministic fallback, because no `DEEPSEEK_API_KEY` is set on Vercel**, so judges will not see a model answer. Track 4 agents are not on `main` | Decide: enable the key for the judging window (budget cap) **or** demo Track 4 locally. Prepare one slide on the AI pipeline (deterministic candidates → retrieval → explanation → citation check) | Track 4 |
| 4 | **User experience** | Arabic RTL, map + sidebar, point-anywhere identity, activity radio, 3D toggle, villa popup, desktop + mobile checked | `VERIFIED` (on demo build) | **Plan/parcel-number search is missing from the live demo** (readiness P0). The journey has no guided first step for a cold visitor | Add a short "start here" hint or guided path; merge search (#25) if it can be integrated safely | Track 1 |
| 5 | **Prototype quality** | Public Vercel deploy from `main`; CI (lint, typecheck, 110 tests, build) on every PR; review-and-fix loop on #46 | `VERIFIED` | Most track PRs (#24, #25, #28, #31–#37, #45) are **open**, so the live prototype shows mostly one integration path | Choose the 2–3 PRs that most improve criteria 1/3/4, review and merge them with CI green; freeze `main` after | Integration owner |
| 6 | **Feasibility and scalability** | Soft-coded platform + PostgreSQL/PostGIS/pgvector plan with spikes S1–S4 (#50); data-rights boundaries documented | `DECIDED` (proposed) | Feasibility depends on **authorised parcel and coverage data**, which is unconfirmed. Judges will ask | A slide titled "what it takes to go live": data partnerships, rights, update feeds, human review. #50 approved by the tracks | Track 2 + Track 4 |
| 7 | **Presentation and persuasion** | Problem video part 1 ([release](https://github.com/KhaledWaleedAlkamel/urban-compass/releases/tag/before-video-v1)); architecture diagram (#50); reviewer Q&A in [readiness plan §9](NEXT_STAGE_READINESS.md#9-reviewers-questions-we-must-be-able-to-answer) | `UNKNOWN` | **No pitch deck in the repo; no part-2 video; no real-app walkthrough recording** | Deck (8 slides, readiness §8) by Sun 29 Nov evening; record a 60–90 s real walkthrough; rehearse Q&A using §9 | Pitch owner + all |
| 8 | **Team performance and integration** | Five tracks with issues (#11, #14, #16, #18, #20); shared gate #19; CI; PR reviews | `UNKNOWN` | Integration on `main` so far comes mainly from one author, so teammates' work is not visible in the live demo | Each track lead presents their part in the demo (assign speaking roles); merge at least one PR per track if safe; show the track map on one slide | All track leads |

## 2. Priority order (smallest set that moves the most criteria)

1. **Pitch deck + rehearsal**: criteria 7 and 8, plus framing for 1, 2 and 6. Owner named by Sat 28 Nov.
2. **AI visible in the demo**: criterion 3. Decide on the key, or demo Track 4 locally.
3. **Merge 2–3 track PRs safely**: criteria 5 and 8. CI green, reviewed, no regressions on the live link.
4. **Guided first step / search**: criterion 4.
5. **Real walkthrough recording**: criteria 5 and 7. This is a backup in case the network fails during judging.

## 3. Rules while preparing

- Do not trade honesty for polish: DEMO labels stay visible in every screenshot, slide and video.
- No new architecture work (DB, RAG spikes) before 30 Nov unless it is needed for a criterion above. #50 stays a proposal for the roadmap slide.
- Freeze `main` before 30 Nov 10:30 and keep the last known-good deploy URL for the panel.

## 4. Still unknown (do not guess)

- Submission format, file types/size and channel; whether judges can access the private repo.
- Whether the panel expects a live demo, a recorded one, or both.
- Any weights or scoring sheet behind the 8 criteria.
