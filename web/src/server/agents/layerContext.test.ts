import { describe, expect, it } from "vitest";
import { requirementSetSummaries } from "@/lib/requirements/catalog";
import { requirementSetBrief, REQUIREMENTS_AT_NOTE, type RequirementsAtPoint } from "@/server/layers/requirementsAt";
import { agentLayerContext, DEFAULT_RECORDS_PER_SET, layerContextLinesAr } from "./layerContext";

const t21 = requirementSetSummaries().find(({ documentId }) => documentId === "WH-T2.1-v4.0")!;

const result: RequirementsAtPoint = {
  storage: "memory",
  point: { lon: 46.68, lat: 24.71 },
  note: REQUIREMENTS_AT_NOTE,
  authorities: [{
    authorityId: "a1",
    nameAr: "الهيئة الملكية لمدينة الرياض",
    color: "#0f766e",
    regions: [{
      id: "r1",
      nameAr: "مقطع المزارع (تجربة)",
      status: "demo",
      geometryPrecision: "approximate",
      documents: [
        { id: "d1", titleAr: t21.title, url: "", edition: "الإصدار 4.0", status: "partial", registerId: t21.id, requirementSet: requirementSetBrief(t21.id) },
        { id: "d2", titleAr: "فهرس منشورات الهيئة", url: "https://www.rcrc.gov.sa/publications/", edition: "", status: "partial", registerId: "SRC-02", requirementSet: null },
      ],
    }],
  }],
};

describe("agentLayerContext", () => {
  const context = agentLayerContext(result);
  const set = context.authorities[0].regions[0].documents[0].requirementSet!;

  it("keeps the candidate note, the approximate region and both documents", () => {
    expect(context.note).toBe(REQUIREMENTS_AT_NOTE);
    expect(context.authorities[0].regions[0]).toMatchObject({ nameAr: "مقطع المزارع (تجربة)", status: "demo", geometryPrecision: "approximate" });
    expect(context.authorities[0].regions[0].documents[1].requirementSet).toBeNull();
  });

  it("describes the set with a link and a capped, cited sample of numeric requirements", () => {
    expect(set).toMatchObject({ id: t21.id, code: "T2.1", totalRequirements: t21.counts.requirements, link: `/requirements/${t21.id}`, humanReviewed: false });
    expect(set.sampleRequirements.length).toBeGreaterThan(0);
    expect(set.sampleRequirements.length).toBeLessThanOrEqual(DEFAULT_RECORDS_PER_SET);
    for (const record of set.sampleRequirements) {
      expect(record.id).toMatch(/^T21-/);
      expect(record.constraint).toBeTruthy();
      expect(record.page).not.toBeUndefined();
      expect(record.evidenceStatus).toBe("partial");
    }
  });

  it("is deterministic and puts the most-asked categories first", () => {
    expect(agentLayerContext(result)).toEqual(context);
    const order = ["height", "setback", "coverage", "built_area", "lot", "parking", "use", "massing", "fence"];
    const ranks = set.sampleRequirements.map(({ category }) => order.indexOf(category));
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
  });

  it("never sends whole documents to a model", () => {
    expect(JSON.stringify(context).length).toBeLessThan(12_000);
    expect(agentLayerContext(result, 3).authorities[0].regions[0].documents[0].requirementSet!.sampleRequirements).toHaveLength(3);
  });
});

describe("layerContextLinesAr", () => {
  it("lists region, set code, record count and link, with cited samples", () => {
    const text = layerContextLinesAr(agentLayerContext(result)).join("\n");
    expect(text).toContain("مقطع المزارع (تجربة)");
    expect(text).toContain("حدود تقريبية");
    expect(text).toContain(`T2.1: ${t21.title}`);
    expect(text).toContain(`/requirements/${t21.id}`);
    expect(text).toContain("بحالة «جزئي»");
    expect(text).toMatch(/\(T21-[A-Z0-9-]+، ص \d+\)/);
    expect(text).toContain("https://www.rcrc.gov.sa/publications/");
  });

  it("says when a region has no linked documents", () => {
    const bare = { ...result, authorities: [{ ...result.authorities[0], regions: [{ ...result.authorities[0].regions[0], documents: [] }] }] };
    expect(layerContextLinesAr(agentLayerContext(bare)).join("\n")).toContain("لم يُربط بهذا النطاق مستند بعد.");
  });
});

describe("agentLayerContext size budget", () => {
  it("shares a total budget of sample requirements when a zone links many sets", async () => {
    const { TOTAL_RECORD_BUDGET } = await import("./layerContext");
    const wh = requirementSetSummaries().filter(({ documentId }) => documentId.startsWith("WH-"));
    const many: RequirementsAtPoint = {
      ...result,
      authorities: [{ ...result.authorities[0], regions: [{ ...result.authorities[0].regions[0], documents: wh.map((set, i) => ({
        id: `d${i}`, titleAr: set.title, url: "", edition: "", status: "partial" as const, registerId: set.id, requirementSet: requirementSetBrief(set.id),
      })) }] }],
    };
    const context = agentLayerContext(many);
    const samples = context.authorities[0].regions[0].documents.flatMap(({ requirementSet }) => requirementSet!.sampleRequirements);
    expect(wh.length).toBeGreaterThan(5);
    expect(samples.length).toBeLessThanOrEqual(Math.max(TOTAL_RECORD_BUDGET, wh.length * 2));
    expect(context.authorities[0].regions[0].documents.every(({ requirementSet }) => requirementSet!.sampleRequirements.length >= 1)).toBe(true);
    expect(JSON.stringify(context).length).toBeLessThan(40_000);
  });
});
