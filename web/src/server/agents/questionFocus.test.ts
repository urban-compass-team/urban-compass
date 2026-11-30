import { describe, expect, it } from "vitest";
import { requirementSetSummaries } from "@/lib/requirements/catalog";
import { requirementSetBrief, REQUIREMENTS_AT_NOTE, type RequirementsAtPoint } from "@/server/layers/requirementsAt";
import { agentLayerContext } from "./layerContext";
import { questionFocus } from "./questionFocus";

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
      id: "r1", nameAr: "مقطع المزارع (تجربة)", status: "demo", geometryPrecision: "approximate",
      documents: [{ id: "d1", titleAr: t21.title, url: "", edition: "الإصدار 4.0", status: "partial", registerId: t21.id, requirementSet: requirementSetBrief(t21.id) }],
    }],
  }],
};
const sampleFor = (question?: string) =>
  agentLayerContext(result, undefined, question).authorities[0].regions[0].documents[0].requirementSet!.sampleRequirements;

describe("questionFocus", () => {
  it("maps Arabic wording to requirement categories, ignoring hamza and spelling variants", () => {
    expect(questionFocus("كم عدد المواقف المطلوبة؟").categories).toEqual(["parking"]);
    expect(questionFocus("ما أقصى عدد للأدوار؟").categories).toEqual(["height"]);
    expect(questionFocus("ما الارتدادات الجانبية؟").categories).toEqual(["setback"]);
    expect(questionFocus("ما ارتفاع السور؟").categories).toEqual(expect.arrayContaining(["height", "fence"]));
    expect(questionFocus("مرحبا").categories).toEqual([]);
  });
});

describe("agentLayerContext with a question", () => {
  it("sends the requirements the question is about, with their text", () => {
    const records = sampleFor("كم عدد المواقف المطلوبة؟");
    expect(records[0].category).toBe("parking");
    expect(records.map(({ id }) => id)).toEqual(expect.arrayContaining(["T21-REST-SEATS", "T21-RETAIL-PARK"]));
    expect(records[0].text).toBeTruthy();
  });

  it("puts a word match in the title ahead of a category-only match", () => {
    expect(sampleFor("ما ارتفاع السور؟")[0].category).toBe("fence");
  });

  it("tells the model which categories it was filtered on", () => {
    const context = agentLayerContext(result, undefined, "كم عدد المواقف المطلوبة؟");
    expect(context.focus).toMatchObject({ categoriesAr: ["المواقف"] });
    expect(context.focus!.matchedRequirements).toBeGreaterThan(0);
    expect(JSON.stringify(context).length).toBeLessThan(12_000);
  });

  it("keeps the default sample when the question names no topic", () => {
    expect(sampleFor("مرحبا")).toEqual(sampleFor());
    expect(agentLayerContext(result, undefined, "مرحبا").focus).toBeNull();
  });
});
