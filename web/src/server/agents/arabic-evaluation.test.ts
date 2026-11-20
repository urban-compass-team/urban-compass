import { describe, expect, it, vi } from "vitest";
import { createSiteAnalyzer } from "../../lib/analyzeSite";
import { createComplianceConversation, createUrbanComplianceAgent } from "./compliance";
import { type Intent } from "./compliance-intents";
import { configuredFragmentModel, type FragmentModel } from "./model";

vi.mock("server-only", () => ({}));

const provenance = { kind: "official", disclosure: "public", label: "بطاقة القطعة",
  url: "https://mapservice.alriyadh.gov.sa/geoportal/geomap" } as const;
const analysis = createSiteAnalyzer({
  coverageAreas: [], documents: [],
  track3: { retrieveRules: () => ({ clauses: [], coverage: [] }), relateClauses: () => [] },
})({
  outcome: "match", query: { kind: "plan-parcel", planNumber: "3164", parcelNumber: "193" },
  matches: [{ id: "318872", planNumber: "3164", parcelNumber: "193", geometry: null, areaM2: null,
    identityStatus: "verified", provenance, edges: [], landUse: { valueAr: "سكني", status: "verified", provenance } }],
}, "commercial");

const corpus: Array<[string, Intent[]]> = [
  ["أقدر أفتح مطعم وكم دور أبني؟", ["use", "height"]],
  ["وش الارتدادات وهل تصميمي مخالف؟", ["setbacks", "design"]],
  ["الدليلين مختلفين، وش أسوي ومن أراجع؟", ["conflicts", "referral"]],
  ["هل يُسمح بالاستخدام التجاري في هذه القطعة؟", ["use"]],
  ["هل ينفع كوفي هنا؟", ["use"]],
  ["هل يمكن فتح محل؟", ["use"]],
  ["هل الموقع سكني؟", ["use"]],
  ["ما الحد الأقصى للارتفاع؟", ["height"]],
  ["كم عدد الأدوار؟", ["height"]],
  ["كم طابق أقدر أبني؟", ["height"]],
  ["كم لازم أبعد عن الشارع؟", ["setbacks"]],
  ["وش الارتداد عن الجار؟", ["setbacks"]],
  ["ما المسافة المطلوبة من حدود القطعة؟", ["setbacks"]],
  ["هل التصميم مستوفٍ؟", ["design"]],
  ["هل المخطط مطابق؟", ["design"]],
  ["أبي أعرف ضوابط البناء", ["requirements"]],
  ["ما متطلبات البناء هنا؟", ["requirements"]],
  ["الوثيقتان مختلفتان، كيف أفهمها؟", ["conflicts"]],
  ["فيه تضارب؟", ["conflicts"]],
  ["وش المصدر؟", ["sources"]],
  ["كم رقم الصفحة؟", ["sources"]],
  ["وين مكتوب؟", ["sources"]],
  ["هل عندكم رابط؟", ["sources"]],
  ["أي إصدار استخدمتوا؟", ["sources"]],
  ["ما الذي ينقص التحقق؟", ["gaps"]],
  ["وِش اللي باقي؟", ["gaps"]],
  ["ايش باقي؟", ["gaps"]],
  ["مين أراجع؟", ["referral"]],
  ["أين أتوجه؟", ["referral"]],
  ["مع من أتواصل؟", ["referral"]],
  ["الارتفاع والارتداد كم؟", ["height", "setbacks"]],
  ["هل النشاط مناسب؟ وهل فيه تعارض؟", ["use", "conflicts"]],
  ["أحتاج رقم البند والارتفاع", ["sources", "height"]],
  ["هل هو مخالف وما المصدر؟", ["design", "sources"]],
  ["وش ناقص وهل أقدر أفتح مقهى؟", ["gaps", "use"]],
  ["مجهول", ["gaps"]],
  ["ارتفاع؟", ["height"]],
  ["محل؟", ["use"]],
  ["مخالف؟", ["design"]],
  ["وين ألقى الموافقة؟", ["overview"]],
  ["؟؟؟", ["overview"]],
  // Saudi paraphrases checked separately from the examples used to draft the matcher.
  ["كم لازم أَبْعَد عن جدار جاري؟", ["setbacks"]],
  ["لِمين أروح لو الدليلين مختلفين؟", ["referral", "conflicts"]],
  ["وِش تقصدون إن الموضوع مو مؤكد؟", ["overview"]],
  ["الدور مسموح وكم الارتداد؟", ["height", "setbacks"]],
  ["مدري هل فيه تعارض، ومن المسؤول؟", ["conflicts", "referral"]],
];

describe("Arabic evidence answering evaluation", () => {
  const run = createUrbanComplianceAgent(async () => undefined);
  it.each(corpus)("classifies and covers every requested part in %s", async (question, intents) => {
    const answer = await run({ analysis, question });
    expect(answer.intents).toEqual(intents);
    expect(answer.fragments.filter(({ id }) => id.startsWith("answer:")).map(({ id }) => id))
      .toEqual(intents.map((intent) => `answer:${intent}`));
    expect(answer.citations).toEqual([]);
    expect(answer.fragments.every(({ disclosure, applicability }) => disclosure === "public" && applicability === "unknown")).toBe(true);
    expect(answer.answerAr).not.toMatch(/\d|النشاط ممنوع|النشاط مسموح/);
  });

  it("carries only validated turn intents within the same parcel and project", async () => {
    const converse = createComplianceConversation(async () => undefined);
    const initial = await converse({ analysis, question: "الارتفاع والارتداد كم؟" });
    expect((await converse({ analysis, question: "طيب وكم يعني؟" })).intents).toEqual(initial.intents);
    const changed = { ...analysis, projectId: "different-project" };
    expect((await converse({ analysis: changed, question: "طيب وكم يعني؟" })).intents).toEqual(["overview"]);
    const forged = { analysis, question: "وكم؟", history: [{ intents: ["height"] }] };
    await expect(converse(forged)).rejects.toThrow();
    const other = createComplianceConversation(async () => undefined);
    expect((await other({ analysis, question: "وكم؟" })).intents).toEqual(["overview"]);
  });

  it("validates the allowlist, deduplication, and full intent coverage", async () => {
    const input = { analysis: { ...analysis, gaps: ["PRIVATE REVIEW NOTE"] }, question: "أقدر أفتح مطعم وكم دور أبني؟" };
    const valid: FragmentModel = async (request) => {
      expect(JSON.stringify(request)).not.toContain("PRIVATE");
      return { intents: ["height", "use"], fragmentIds: ["answer:height"] };
    };
    const accepted = await createUrbanComplianceAgent(valid)(input);
    expect(accepted).toMatchObject({ mode: "llm-assisted", intents: ["height", "use"] });
    expect(accepted.fragments.map(({ id }) => id)).toEqual(["answer:height", "answer:use"]);
    expect(accepted.answerAr).toContain("ما نقدر نؤكد");
    expect(accepted.answerAr).toContain("لا يثبت السماح");
    const invalid = [
      { intents: ["use"], fragmentIds: ["answer:use"] },
      { intents: ["height", "use"], fragmentIds: ["restricted:1"] },
      { intents: ["height", "use"], fragmentIds: ["answer:design"] },
      { intents: ["height", "use"], fragmentIds: ["answer:height", "answer:height"] },
      { intents: ["height", "use"], fragmentIds: ["answer:height"], text: "99 دور" },
    ];
    for (const plan of invalid) {
      expect(await createUrbanComplianceAgent(async () => plan)(input))
        .toMatchObject({ mode: "deterministic", intents: ["use", "height"], citations: [] });
    }
  });
});

const live = process.env.RUN_ARABIC_PROVIDER_EVAL === "1" && Boolean(configuredFragmentModel());
it.skipIf(!live)("optionally exercises the configured provider with synthetic unknown evidence only", async () => {
  const model = configuredFragmentModel()!;
  const agency = createUrbanComplianceAgent(model);
  const anonymized = { ...analysis, site: { ...analysis.site, outcome: "none" as const, matches: [],
    query: { kind: "point" as const, lat: 0, lon: 0 } },
    verification: { ...analysis.verification, parcelIdentity: "unknown" as const }, overall: "unknown" as const };
  for (const [question, expected] of corpus.slice(0, 3)) {
    const start = performance.now();
    const result = await agency({ analysis: anonymized, question });
    expect(result.mode).toBe("llm-assisted");
    expect([...result.intents].sort()).toEqual([...expected].sort());
    expect(result.citations).toEqual([]);
    console.info("Provider evaluation", result.intents, Math.round(performance.now() - start), "ms");
  }
}, 18_000);
