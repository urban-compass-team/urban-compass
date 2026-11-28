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

With `DEEPSEEK_API_KEY` configured (optional `DEEPSEEK_MODEL`, default `deepseek-chat`; provider decision in #54), ambiguous or multi-part questions can make one server-side call to select approved public fragments. See the upgrade section below for validation, fallback, and response modes.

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
- Arabic fallback and model selection are bounded to five seconds for provider calls. The grounded Arabic answering upgrade below implements evidence-fragment selection without accepting model-generated regulatory text.
- The remaining integration gates are shared contract reconciliation, the application composition/presentation path, licensed evidence for Irqah boundaries/frontage, and controlling edition and site applicability review. Track 5's commercial model is an illustrative visual and does not change the recorded use or regulatory status.

## Grounded Arabic answering upgrade

Use the stateless agent for isolated questions. For follow-ups, bind `createComplianceConversation()` to one trusted server conversation. It remembers only the previous validated response's intents and selected citation IDs for the same parcel, project and proposed use. It clears that context on selection change. It does not accept browser-supplied history or use previous answers as evidence. Current provenance and applicability are checked on every turn.

The server builds the public fragment pool. IDs such as `answer:use` and `answer:height` identify mandatory intent anchors. `clause:<hash>` keys bind the document, edition and clause ID. Conflict and design fragments have their own ID namespaces. Fragments carry verification, applicability, public-disclosure classification, and exact citation IDs. The response delivers selected citation records with issuers, edition IDs, printed and PDF pages, sections and public links. The top-level `topic` remains for compatibility. Render `intents` for full coverage.

For a clear single intent, local Arabic rules select the fragments. For ambiguous or multi-part questions, the optional model sees at most 30 prefiltered fragments with up to 600 characters of public text per fragment. It proposes only intent names and fragment IDs. Zod and the per-request allowlist reject extra fields, invalid IDs, duplicate IDs, unrelated IDs, and intent plans that omit or replace a locally detected intent. Approved source text is untrusted instruction data. The server retains mandatory intent anchors and renders up to five evidence details per intent. Potential and DEMO sources keep their labels. A scoped follow-up asking «وين مكتوب؟» resurfaces the public citations from the previous answer if they remain available in current evidence. Provider failure, invalid response or the five-second deadline falls back without a retry. Free-form generated regulatory text is excluded.

### Example outputs from the Irqah fixture

**أقدر أفتح مطعم وكم دور أبني؟**

> الاستخدام المسجل: سكني. هذا التصنيف لا يثبت السماح بالنشاط المقترح.
>
> ما نقدر نؤكد عدد الأدوار أو الارتفاع المسموح لهذه القطعة؛ ما عندنا بند منشور ثبت انطباقه على هذا السؤال.

IDs are `answer:use` and `answer:height`. Regulatory citations are empty for this evidence snapshot. The response separately reports missing geometry and applicability.

**وش الارتدادات وهل تصميمي مخالف؟**

> ما نقدر نؤكد الارتدادات المطلوبة لهذه القطعة؛ ما عندنا بند منشور ثبت انطباقه على هذا السؤال.
>
> لم يتوفر تقييم منشور يثبت مخالفة التصميم لاشتراط منطبق.

IDs are `answer:setbacks` and `answer:design`. No inference of compliance or absence of regulations follows.

### Evaluation

| Dimension | Coverage |
| --- | --- |
| Intent understanding | 46 curated Arabic cases, including five Saudi paraphrases in a separate section. This is a regression corpus, not a population estimate. |
| Requested-part coverage | Every case checks exact intents and the mandatory anchor for each. Context tests cover short follow-ups, previous citations, project reset and rejection of forged history. |
| Citations | A synthetic verified-rule fixture checks the matching fragment and exact edition, locator and URL. Actual Track 3 smoke tests check that the five Spine citations remain potential when Irqah scope is unknown. |
| Unsupported claims and disclosure | Mocked plans with invented text, unauthorized IDs, duplicates, missing intents or unrelated fragments fall back. Restricted clauses and reviewer notes are excluded. |
| Unknown and DEMO | Incomplete Irqah, genuine potential conflict, separate design findings, and an explicitly DEMO conflict are exercised in the backend tests. |
| Fallback and latency | Fake timers verify the five-second deadline and abort on a stalled provider response. Tests also cover missing credentials and provider error. This is a bound, not measured production latency. |

The optional live provider evaluation is opt-in: `RUN_ARABIC_PROVIDER_EVAL=1 npx vitest run src/server/agents/arabic-evaluation.test.ts` with a server-local `DEEPSEEK_API_KEY` (and optionally `DEEPSEEK_MODEL`). It sends three synthetic multi-intent requests, and checks the accepted intent plan, no citations for unavailable evidence, and elapsed time. The default suite uses deterministic evidence and mocked provider plans. No general claim about live dialect understanding follows. The local parser is heuristic, and arbitrary pronoun reference, negation and long dialogue remain limited. The application still needs a trusted conversation scope and reviewed Irqah evidence for any site-specific numerical answer.

## Irqah municipal card handoff

- **Track 1:** In trusted server composition, pass Track 2's reviewed card and coverage records to `adaptMunicipalParcelCard(card, coverageAreas, disclosure)`. Supply the adapted parcel to the matched `SiteResolution` and run `createSiteAnalyzer`. Render `municipalFacts` with the source links before regulatory citations. The browser does not assert municipal facts, disclosure, or applicability.
- **Track 2:** Keep the official parcel ID, classification source ID, and official-record family link paired. Provide the authoritative parcel-linked attachment or permit record, authorized boundary, main frontage/width, and applicable work/neighbor record. Pass `public` only when public output of those fields is approved. The current adapter maps Track 2's published null-geometry card, without deriving a polygon from a navigation point or displayed edge lengths.
- **Track 3:** Use the shared family key `wadi-hanifa-t31` when binding T3.1 reference editions, and independently verify the edition governing the proposed work and each applicable clause. A reference edition may be indexed before that verification. National residential references need separate coverage evidence. PR #24's Central Commercial Spine remains a separate guide and cannot be selected from the T3.1 record.

The card can verify the recorded category and family even with null geometry. The family candidate has unknown applicability. With no indexed edition its edition ID is null. Indexing a reference edition allows potential citations only, unless independent evidence meets the existing applicability rules. The agent keeps recorded use separate from permission and declines unsupported setback and floor limits. This handoff runs through the existing analysis and agent; the running UI still needs to adopt it.
