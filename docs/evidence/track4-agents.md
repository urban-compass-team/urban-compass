# Track 4 agents

## Urban Compliance Agent

`urbanComplianceAgent({ analysis, question })` in `web/src/server/agents/compliance.ts` accepts the request's Arabic question and a server-produced, validated `SiteAnalysis` from T4.4. Keep caller-supplied analysis out of HTTP request bodies. Public responses include the source document, issuing authority, exact edition, clause, printed and PDF page, section and source link when the clause and edition have public provenance. The answer distinguishes cited text from site applicability and displays public regulatory conflicts separately from design findings. The public conflict explanation is generated from safe status fields. Raw gaps, relationship prose and design notes do not cross the public projection. Referrals require a verified relationship and public official responsibility evidence.

For a server-produced Irqah analysis retaining the recorded residential classification for parcel 193, plan 3164, with intended use commercial:

```ts
const answer = await urbanComplianceAgent({
  analysis: irqahAnalysis,
  question: "هل يُسمح بالاستخدام التجاري؟",
});
```

The deterministic answer is «الاستخدام المسجل: سكني. هذا التصنيف لا يثبت السماح بالنشاط المقترح.» Without verified geographic and condition evidence, the result has no verified applicable clauses. The municipal parcel record in PR #28 does not establish boundaries, frontage or the controlling edition. The commercial 3D model in PR #29 is illustrative. The Central Commercial Spine guide is never inferred from the district name.

With both `OPENAI_API_KEY` and `OPENAI_MODEL` configured, an ambiguous question can make one server-side model call to choose a topic. The model sees only the user question, and its output is validated against a short enum. Citation selection, Arabic answer rendering and every regulatory or design statement are deterministic. Familiar questions, missing configuration, timeouts, bad output and provider errors use deterministic fallback. `mode` reports `llm-assisted` for successful model routing or `deterministic` otherwise.

## Regulatory Governance & Impact Agent

In a trusted server composition root, use `createRegulatoryGovernanceAgent(resolvePrincipal)`. The resolver must derive the principal and permissions from the authenticated session and trusted authorization data. The exported default instance denies every governance operation. There is no public governance route. Test-only principals live in the test file.

- `compareEditions({ before, after, projects })` compares structured editions of the same document. A snapshot has `document`, a trusted `complete` boolean and `entries` with `clauseKey` stable across editions, `text`, and an edition-specific validated `clause`. For a demo in which A changes, B disappears and C appears, output mode is `deterministic`, evidence status is `demo`, changes are A modified, B removed and C added, and an Irqah project with incomplete applicability has `possible` impact. Diffing incomplete editions reports differences between the supplied records without certifying an official update. Even complete verified comparisons make no effective-date or precedence determination.
- `registerConflict({ analysis, clauseIds })` accepts a validated T4.4 site analysis with a supported potential conflict, or a clearly labeled demo conflict. Its ID deduplicates an unordered clause pair per parcel and proposed use. An official candidate needs both clauses in the T4.4 applicable list. The action records an open case with cited clauses, edition records and reviewer history. It does not produce a legal resolution.
- `escalate({ caseId, reason })` and `caseHistory(caseId)` are server-guarded. In the test harness, the same case moves from open to escalated with registered and escalated entries. Escalation needs a separate permission. Governance responses are deterministic and do not send reviewer material to a model.

## Running application integration

Connect Track 2 parcel/coverage evidence and Track 3 retrieval to the T4.4 composition root. Add the Arabic application presentation using the compliance output schema. Before exposing reviewer functionality, connect real authentication, reviewer permissions and a persistent case repository. The current case history is functional per authorized in-memory instance only, resets on restart, and does not coordinate across processes. Bind a case store with appropriate authorization boundaries for deployment. No endpoint can grant itself a reviewer role. The optional live model requires server credentials and was covered through stubbed tests.

## T4.6 guardrails and Track 1 handoff

- The server is the composition root. Resolve the selected parcel, adapt Track 2 provenance and scope, bind the actual Track 3 exports, and call T4.4 before invoking compliance. Pass only the projected response to the browser. A browser request supplies a question and selection, never an authoritative analysis or reviewer principal.
- Render applicability status alongside citation verification. Show only licensed public citations. With one publishable side of a potential conflict, show the pending-review message without naming a referral or exposing the restricted clause. Show design non-compliance separately.
- Pin upstream inputs for an integration smoke run: PR #24 commit `cc64ad1` for `retrieveRules.ts`, `track3Handoff.ts`, and their two JSON fixtures, plus PR #28 commit `cba6f9d` for `parcel-001.json`. Bind `{ retrieveRules, relateClauses }` to `createSiteAnalyzer`; map the asserted parcel ID, municipal provenance and recorded land use into the shared contract. Leave Irqah geometry and geographic scope unknown. The output for «أقدر أفتح مطعم؟» keeps the recorded residential use separate from permission, with zero verified applicable clauses. When the Spine document is included as an unverified reference in the smoke harness, its five citations remain potential only.
- Backend regression tests use DEMO substitutes for unavailable verified case and edition records. Reviewers need a real server session resolver with verified permissions and durable case storage before deployment. The default governance instance denies access, and the test workflow uses a per-instance in-memory store. No legal approval, closure or resolution action is exposed.
- For impact, a confirmed link requires a verified complete comparison and exact project-applicable clause edition, locator and citation. `possibleClauseKeys` preserves remaining changes even when some changes have a confirmed link. A DEMO or incomplete comparison cannot confirm impact.
- Arabic topic routing handles common diacritics and paraphrases locally. Ambiguous requests may use one model call, bounded to five seconds including response decoding. Its validated enum controls which deterministic Arabic explanation is rendered. This is AI-assisted routing, not open-ended AI-written regulatory explanation. If the team requires model-assisted composition, the smallest follow-up is to let the model select and order a bounded list of pre-rendered public evidence fragments by validated IDs, then render only those fragments. Keep the same timeout and deterministic fallback. Do not accept model-generated citations, figures, permissions, or legal conclusions.
- The remaining integration gates are shared contract reconciliation, the application composition/presentation path, licensed evidence for Irqah boundaries/frontage, and controlling edition and site applicability review. Track 5's commercial model is an illustrative visual and does not change the recorded use or regulatory status.
