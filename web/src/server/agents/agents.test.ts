import { describe, expect, it, vi } from "vitest";
import { type Clause, type Provenance, type SiteAnalysis, type SourceDocument } from "../../contracts";
import { createSiteAnalyzer } from "../../lib/analyzeSite";
import { createComplianceConversation, createUrbanComplianceAgent } from "./compliance";
import { createRegulatoryGovernanceAgent } from "./governance";

vi.mock("server-only", () => ({}));

const source = { label: "Review fixture", kind: "official", disclosure: "public", url: "https://example.org/guide.pdf" } satisfies Provenance;
const citationSource = { ...source, url: source.url + "#page=9" };
const municipal = { ...source, label: "بطاقة قطعة في بوابة أمانة الرياض",
  url: "https://mapservice.alriyadh.gov.sa/geoportal/geomap" };
const irqa = createSiteAnalyzer({
  coverageAreas: [], documents: [],
  track3: { retrieveRules: () => ({ clauses: [], coverage: [] }), relateClauses: () => [] },
})({
  outcome: "match", query: { kind: "plan-parcel", planNumber: "3164", parcelNumber: "193" },
  matches: [{
    id: "318872", planNumber: "3164", parcelNumber: "193", geometry: null, areaM2: 1050.005053,
    identityStatus: "verified", provenance: municipal, edges: [],
    landUse: { valueAr: "سكني", status: "verified", provenance: municipal },
  }],
}, "commercial");

const edition = (id: string): SourceDocument => ({
  id: "guide", title: "Test document", issuer: "Test issuer",
  edition: { id, label: id, effectiveDate: null, status: "verified", provenance: source },
});
const clause = (id: string, editionId: string): Clause => ({
  id, source: { documentId: "guide", editionId },
  locator: { printedPage: 17, pdfPage: 9, section: "1.1" },
  summary: "Published requirement", status: "verified", provenance: citationSource,
});
const verified: SiteAnalysis = {
  ...irqa,
  documents: [edition("2025")], clauses: [clause("a@2025", "2025"), clause("b@2025", "2025")],
  guides: [{ parcelId: "318872", documentId: "guide", editionId: "2025", spatial: "inside",
    method: "official-record", status: "verified", missingEvidence: [], provenance: source }],
  relationships: [{ clauseIds: ["a@2025", "b@2025"], kind: "conflicting", status: "verified",
    explanationAr: "PRIVATE REVIEWER NOTE", precedenceRuleId: null, precedenceEvidence: null }],
  designFindings: [{ kind: "non-compliant", clauseId: "a@2025", explanationAr: "PRIVATE DESIGN NOTE" }],
  applicableClauseIds: ["a@2025", "b@2025"],
  verification: { parcelIdentity: "verified", documentEdition: "verified", clauseCitation: "verified",
    geographicApplicability: "verified", clauseApplicability: "verified" }, overall: "verified",
  gaps: ["PRIVATE GAP"], projectId: "project-1",
};

describe("Urban Compliance Agent", () => {
  it("explains verified applicability with exact citations and distinguishes design from conflicts", async () => {
    const result = await createUrbanComplianceAgent()({ analysis: verified, question: "ما تعارض الاشتراطات؟" });
    expect(result).toMatchObject({ agent: "urban-compliance", topic: "conflicts", mode: "deterministic" });
    expect(result.citations).toHaveLength(2);
    expect(result.citations[0]).toMatchObject({ issuer: "Test issuer", editionId: "2025", printedPage: 17,
      pdfPage: 9, url: citationSource.url, applicability: "verified" });
    expect(result.conflicts[0].finalDeterminationPending).toBe(true);
    expect(result.designFindings[0].kind).toBe("non-compliant");
    expect(JSON.stringify(result)).not.toContain("PRIVATE");
    expect(result.conflicts[0].referral).toBeUndefined();
  });

  it("selects the relevant verified height fragment and its exact citation in a multi-intent answer", async () => {
    const analysis: SiteAnalysis = { ...verified, clauses: [
      { ...verified.clauses[0], summary: "حد الارتفاع حسب نص سجل الاختبار" },
      { ...verified.clauses[1], summary: "اشتراط الارتداد حسب نص سجل الاختبار" },
    ] };
    const input = { analysis, question: "أقدر أفتح مطعم وكم دور أبني؟" };
    const answer = await createUrbanComplianceAgent(async () => undefined)(input);
    expect(answer.intents).toEqual(["use", "height"]);
    expect(answer.citations.map(({ clauseId }) => clauseId)).toEqual(["a@2025"]);
    expect(answer.citations[0]).toMatchObject({ editionId: "2025", pdfPage: 9, printedPage: 17, url: citationSource.url });
    expect(answer.answerAr).toContain("بند ثبت انطباقه — حد الارتفاع حسب نص سجل الاختبار");
    const fragment = answer.fragments.find(({ citationIds }) => citationIds.length)!;
    expect(fragment).toMatchObject({ status: "verified", applicability: "verified", disclosure: "public" });
    expect((await createUrbanComplianceAgent(async () => undefined)(input)).fragments).toEqual(answer.fragments);
    const conversation = createComplianceConversation(async () => undefined);
    await conversation(input);
    expect((await conversation({ analysis, question: "طيب وين مكتوب؟" })).citations.map(({ clauseId }) => clauseId))
      .toEqual(["a@2025"]);
  });

  it("keeps Irqah's residential classification and commercial permissibility separate", async () => {
    const result = await createUrbanComplianceAgent()({ analysis: irqa, question: "هل يُسمح بالاستخدام التجاري؟" });
    expect(result.answerAr).toContain("الاستخدام المسجل: سكني");
    expect(result.answerAr).toContain("لا يثبت السماح");
    expect(result.citations).toEqual([]);
    expect(result.gapsAr).toContain("حدود القطعة غير مكتملة.");
  });

  it("shows unknown applicability and omits restricted clauses, gaps and reviewer material", async () => {
    const unknown: SiteAnalysis = { ...verified,
      clauses: [{ ...verified.clauses[0], summary: "اشتراط الارتداد في سجل الاختبار" }, { ...verified.clauses[1], provenance: { ...citationSource, disclosure: "restricted" }, summary: "PRIVATE CLAUSE" }],
      guides: [{ ...verified.guides[0], spatial: "unknown", status: "unknown", method: "none" }],
      relationships: [{ ...verified.relationships[0], kind: "unresolved", status: "unknown" }],
      designFindings: [], applicableClauseIds: [], overall: "unknown",
      verification: { ...verified.verification, geographicApplicability: "unknown", clauseApplicability: "unknown" },
    };
    const result = await createUrbanComplianceAgent()({ analysis: unknown, question: "ما الارتدادات؟" });
    expect(result.citations).toHaveLength(1);
    expect(result.citations[0]).toMatchObject({ verification: "verified", applicability: "potential" });
    expect(result.conflicts[0]).toMatchObject({ finalDeterminationPending: true, citations: [expect.objectContaining({ clauseId: "a@2025" })] });
    expect(result.conflicts[0].explanationAr).toContain("الإحالة المرفقة هي المتاحة للنشر.");
    expect(result.conflicts[0].referral).toBeUndefined();
    expect(JSON.stringify(result)).not.toContain("PRIVATE");
  });

  it("hides a wholly restricted conflict and only shows a sourced public referral", async () => {
    const agent = createUrbanComplianceAgent();
    const restricted: SiteAnalysis = { ...verified, clauses: verified.clauses.map((record) => ({
      ...record, provenance: { ...citationSource, disclosure: "restricted" },
    })) };
    expect((await agent({ analysis: restricted, question: "هل يوجد تعارض؟" })).conflicts).toEqual([]);
    const analysis: SiteAnalysis = { ...verified, relationships: [{
      ...verified.relationships[0],
      referral: { authority: "Test competent authority", responsibilityEvidence: source },
    }] };
    expect((await agent({ analysis, question: "هل يوجد تعارض؟" })).conflicts[0].referral)
      .toEqual({ authority: "Test competent authority", sourceUrl: source.url });
  });

  it("uses the optional model only for routing and rejects fabricated text", async () => {
    const model = vi.fn(async () => ({ intents: ["gaps"], fragmentIds: ["answer:gaps"] }));
    const result = await createUrbanComplianceAgent(model)({ analysis: irqa, question: "وش وضعها؟" });
    expect(result).toMatchObject({ mode: "llm-assisted", topic: "gaps", citations: [] });
    expect(model).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ question: "وش وضعها؟" }), expect.any(AbortSignal));
    const broken = createUrbanComplianceAgent(async () => { throw new Error("offline"); });
    expect(await broken({ analysis: irqa, question: "وش وضعها؟" })).toMatchObject({ mode: "deterministic", topic: "overview" });
    const fabricated = createUrbanComplianceAgent(async () => "invented statute and 99m setback");
    expect(await fabricated({ analysis: irqa, question: "وش وضعها؟" })).toMatchObject({ mode: "deterministic", citations: [] });
  });
});

const entry = (key: string, id: string, text: string) => ({ clauseKey: key, text, clause: clause(`${key}@${id}`, id) });
const comparison = {
  before: { document: edition("2025"), complete: true, entries: [entry("a", "2025", "previous"), entry("b", "2025", "removed")] },
  after: { document: edition("2026"), complete: true, entries: [entry("a", "2026", "revised"), entry("c", "2026", "added")] },
  projects: [{ ...irqa, projectId: "irqah-193" }, verified],
};
const reviewer = () => createRegulatoryGovernanceAgent(async () => ({
  id: "reviewer-test", permissions: ["governance:review", "governance:escalate"],
}));

describe("Regulatory Governance & Impact Agent", () => {
  it("detects added, removed and modified clauses and distinguishes possible from confirmed impact", async () => {
    const result = await reviewer().compareEditions(comparison);
    expect(result).toMatchObject({ agent: "regulatory-governance-impact", mode: "deterministic", evidenceStatus: "official-evidence" });
    expect(result.changes.map(({ key, kind }) => [key, kind])).toEqual([["a", "modified"], ["b", "removed"], ["c", "added"]]);
    expect(result.impacts).toMatchObject([
      { projectId: "irqah-193", status: "possible", evidenceClauseIds: [] },
      { projectId: "project-1", status: "confirmed", evidenceClauseIds: ["a@2025", "b@2025"], possibleClauseKeys: ["c"] },
    ]);
  });

  it("keeps edition-scoped impact possible when the project citation content differs", async () => {
    const project: SiteAnalysis = { ...verified, clauses: verified.clauses.map((record) => ({
      ...record, locator: { ...record.locator, printedPage: 18 },
    })) };
    const result = await reviewer().compareEditions({ ...comparison, projects: [project] });
    expect(result.impacts[0]).toMatchObject({ status: "possible", possibleClauseKeys: ["a", "b", "c"], evidenceClauseIds: [] });
  });

  it("rejects identical, mismatched and incorrectly linked editions", async () => {
    const agent = reviewer();
    await expect(agent.compareEditions({ ...comparison, after: comparison.before })).rejects.toThrow();
    await expect(agent.compareEditions({ ...comparison, after: { ...comparison.after,
      document: { ...comparison.after.document, id: "different" } } })).rejects.toThrow();
    await expect(agent.compareEditions({ ...comparison, after: { ...comparison.after,
      entries: [comparison.before.entries[0]] } })).rejects.toThrow();
  });

  it("labels demo changes illustrative and keeps project impact possible", async () => {
    const demoSource = { label: "DEMO", kind: "demo", disclosure: "public" } as const;
    const after: typeof comparison.after = {
      ...comparison.after,
      document: { ...comparison.after.document, edition: { ...comparison.after.document.edition, status: "demo", provenance: demoSource } },
      entries: comparison.after.entries.map((item) => ({ ...item, clause: { ...item.clause, status: "demo", provenance: demoSource } })),
    };
    const result = await reviewer().compareEditions({ ...comparison, after });
    expect(result.evidenceStatus).toBe("demo");
    expect(result.summaryAr).toContain("توضيحية");
    expect(result.impacts.every(({ status }) => status === "possible")).toBe(true);
  });

  it("keeps a partial official registry unverified", async () => {
    const result = await reviewer().compareEditions({ ...comparison, after: { ...comparison.after, complete: false } });
    expect(result.evidenceStatus).toBe("unverified");
    expect(result.impacts.every(({ status }) => status === "possible")).toBe(true);
  });

  it("deduplicates reversed pairs and records authorized escalation without a legal resolution", async () => {
    const agent = reviewer();
    const record = await agent.registerConflict({ analysis: verified, clauseIds: ["a@2025", "b@2025"] });
    expect(record).toMatchObject({ state: "open", evidenceStatus: "official-candidate" });
    expect(await agent.registerConflict({ analysis: verified, clauseIds: ["b@2025", "a@2025"] })).toEqual(record);
    const escalated = await agent.escalate({ caseId: record.id, reason: "Check scope" });
    expect(escalated).toMatchObject({ state: "escalated", history: [
      { actorId: "reviewer-test", action: "registered" }, { actorId: "reviewer-test", action: "escalated" },
    ] });
    expect(await agent.caseHistory(record.id)).toEqual(escalated);
    expect(Object.keys(agent)).toEqual(["compareEditions", "registerConflict", "escalate", "caseHistory"]);
  });

  it("rejects anonymous, spoofed, and insufficient reviewer permissions", async () => {
    const publicAgent = createRegulatoryGovernanceAgent();
    await expect(publicAgent.compareEditions(comparison)).rejects.toThrow("Governance access denied");
    await expect(publicAgent.registerConflict({ analysis: verified, clauseIds: ["a@2025", "b@2025"] })).rejects.toThrow("Governance access denied");
    await expect(publicAgent.caseHistory("case")).rejects.toThrow("Governance access denied");
    await expect(publicAgent.escalate({ caseId: "case", reason: "spoof" })).rejects.toThrow("Governance access denied");
    const limited = createRegulatoryGovernanceAgent(async () => ({ id: "review-only", permissions: ["governance:review"] }));
    const record = await limited.registerConflict({ analysis: verified, clauseIds: ["a@2025", "b@2025"] });
    await expect(limited.escalate({ caseId: record.id, reason: "spoof" })).rejects.toThrow("Governance access denied");
  });
});
