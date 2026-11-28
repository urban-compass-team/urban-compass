import { afterEach, describe, expect, it, vi } from "vitest";
import { type Clause, type Provenance, type SourceDocument } from "../../contracts";
import { createTrack4Demo } from "../../data/track4Demo";
import { createSiteAnalyzer } from "../../lib/analyzeSite";
import { createUrbanComplianceAgent } from "./compliance";
import { createRegulatoryGovernanceAgent } from "./governance";
import { configuredFragmentModel } from "./model";

vi.mock("server-only", () => ({}));

const provenance: Provenance = {
  kind: "demo", disclosure: "public", label: "DEMO", url: "https://example.org/demo-guide.pdf",
};
const fixture = createTrack4Demo("success");
const document: SourceDocument = {
  ...fixture.documents[0],
  edition: { ...fixture.documents[0].edition, label: "DEMO edition 1", provenance },
};
const rows = ["a", "b"].map((id) => ({
  id, documentId: document.id, page: 3, pdfPage: 4, section: "DEMO section",
  conditions: "DEMO frontage", exceptions: null, summary: "اشتراط توضيحي",
  textVerificationStatus: "demo",
  citation: { documentId: document.id, edition: document.edition.label!, url: `${provenance.url}#page=4`,
    page: 3, section: "DEMO section" },
}));
const analyze = createSiteAnalyzer({
  documents: [document], coverageAreas: fixture.coverage,
  track3: {
    retrieveRules: () => ({ clauses: rows, coverage: [{ documentId: document.id, review: { overall: "partial" } }] }),
    relateClauses: () => [{ clauseIds: ["a", "b"], kind: "conflicting", status: "demo", reviewerNote: "PRIVATE" }],
  },
});
const analysis = analyze(fixture.site, "commercial");

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("Track 4 backend readiness", () => {
  it("runs resolution → analysis → Arabic explanation using edition-linked DEMO data", async () => {
    const result = await createUrbanComplianceAgent()({ analysis, question: "اللَّوايح تقول أشياء مختلفة؟" });
    expect(result).toMatchObject({ mode: "deterministic", topic: "conflicts" });
    expect(result.answerAr).toContain("توضيحي");
    expect(result.citations).toHaveLength(2);
    expect(result.citations.every((citation) =>
      citation.applicability === "demo" && citation.printedPage === 3 && citation.pdfPage === 4 &&
      citation.editionId === document.edition.id)).toBe(true);
    expect(result.conflicts[0]).toMatchObject({ status: "demo", finalDeterminationPending: false });
    expect(JSON.stringify(result)).not.toContain("PRIVATE");
    expect(analysis.applicableClauseIds).toEqual([]);
  });

  it.each([
    ["أقدر أفتح مطعم؟", "use"],
    ["كم لازم أَبْعَد؟", "requirements"],
    ["وِش اللي باقي؟", "gaps"],
    ["هل تصميمي مطابق؟", "design"],
    ["؟؟؟ 🔎", "overview"],
  ])("routes %s without a model or new assertions", async (question, topic) => {
    const model = vi.fn(async () => undefined);
    const result = await createUrbanComplianceAgent(model)({ analysis, question });
    expect(result).toMatchObject({ topic, mode: "deterministic" });
    expect(result.citations.every(({ verification }) => verification === "demo")).toBe(true);
    expect(result.designFindings).toEqual([]);
    if (topic !== "overview") expect(model).not.toHaveBeenCalled();
  });

  it("returns an Arabic fallback when credentials are missing, the provider fails, or the body stalls", async () => {
    vi.stubEnv("DEEPSEEK_API_KEY", "");
    vi.stubEnv("DEEPSEEK_MODEL", "");
    expect(configuredFragmentModel()).toBeUndefined();
    const input = { analysis, question: "وش وضعها؟" };
    const fallback = await createUrbanComplianceAgent()(input);
    expect(fallback.mode).toBe("deterministic");

    vi.stubEnv("DEEPSEEK_API_KEY", "TEST_ONLY");
    const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response(null, { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    expect(await createUrbanComplianceAgent()(input)).toEqual(fallback);

    vi.useFakeTimers();
    fetchMock.mockResolvedValueOnce({
      ok: true, json: () => new Promise(() => undefined),
    } as Response);
    const pending = createUrbanComplianceAgent()(input);
    await vi.advanceTimersByTimeAsync(5_000);
    expect(await pending).toEqual(fallback);
    expect(fetchMock.mock.lastCall?.[1]?.signal?.aborted).toBe(true);
    const sent = JSON.parse(String(fetchMock.mock.lastCall?.[1]?.body));
    expect(JSON.parse(sent.messages.at(-1).content).question).toBe(input.question);
  });

  it("compares DEMO editions, deduplicates concurrent case creation and rechecks reviewer access", async () => {
    let loggedIn = true;
    const agent = createRegulatoryGovernanceAgent(async () => loggedIn
      ? { id: "DEMO reviewer", permissions: ["governance:review", "governance:escalate"] } : null);
    const second: SourceDocument = { ...document, edition: { ...document.edition, id: "demo-edition-2", label: "DEMO edition 2" } };
    const [a, b] = analysis.clauses;
    const updated: Clause = { ...a, id: "a@demo2", source: { ...a.source, editionId: second.edition.id } };
    const added: Clause = { ...updated, id: "c@demo2" };
    const result = await agent.compareEditions({
      before: { document, complete: true, entries: [
        { clauseKey: "a", text: "DEMO original", clause: a }, { clauseKey: "b", text: "DEMO removed", clause: b },
      ] },
      after: { document: second, complete: false, entries: [
        { clauseKey: "a", text: "DEMO revised", clause: updated }, { clauseKey: "c", text: "DEMO added", clause: added },
      ] },
      projects: [{ ...analysis, projectId: "demo-project" }],
    });
    expect(result).toMatchObject({ evidenceStatus: "demo", impacts: [{ status: "possible", possibleClauseKeys: ["a", "b", "c"] }] });
    expect(result.changes.map(({ kind }) => kind)).toEqual(["modified", "removed", "added"]);
    expect(result.changes[0]).toMatchObject({ before: { source: a.source }, after: { source: updated.source } });
    const [first, repeat] = await Promise.all([
      agent.registerConflict({ analysis, clauseIds: [a.id, b.id] }),
      agent.registerConflict({ analysis, clauseIds: [b.id, a.id] }),
    ]);
    expect(first).toEqual(repeat);
    expect(first).toMatchObject({ evidenceStatus: "demo", state: "open", history: [{ action: "registered" }] });
    const input = { caseId: first.id, reason: "DEMO scope review" };
    const escalated = await agent.escalate(input);
    expect(escalated).toMatchObject({ evidenceStatus: "demo", state: "escalated", history: [
      { action: "registered" }, { action: "escalated", reason: input.reason },
    ] });
    expect(await agent.escalate(input)).toEqual(escalated);
    loggedIn = false;
    await expect(agent.caseHistory(first.id)).rejects.toThrow("Governance access denied");
    await expect(agent.escalate(input)).rejects.toThrow("Governance access denied");
    await expect(agent.registerConflict({ analysis, clauseIds: [a.id, b.id] })).rejects.toThrow("Governance access denied");
  });
});
