import { describe, expect, it, vi } from "vitest";
import { POST } from "./route";

vi.mock("server-only", () => ({}));
vi.mock("@/server/agents/model", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/server/agents/model")>(),
  configuredFragmentModel: () => undefined,
}));

const input = {
  planNumber: "3164", parcelNumber: "193",
  question: "ما الارتدادات المذكورة في دليل الفلل الكبيرة؟",
};

function submit(body: object) {
  return POST(new Request("http://localhost/api/compliance", {
    method: "POST", body: JSON.stringify(body),
  }));
}

describe("Irqah compliance demo", () => {
  it("uses municipal facts and exact T3.1 citations while keeping applicability uncertain", async () => {
    const response = await submit(input);
    expect(response.status).toBe(200);
    const answer = await response.json();
    expect(answer.answerAr).toContain("ما نقدر نؤكد الارتدادات");
    expect(answer.municipalFacts).toEqual(expect.arrayContaining([
      expect.objectContaining({ kind: "building-category", text: expect.stringContaining("T3.1") }),
    ]));
    expect(answer.citations.length).toBeGreaterThan(0);
    for (const citation of answer.citations) {
      expect(citation.editionId).toBe("wadi-hanifa-t31-2024-v3.0");
      expect(citation.applicability).toBe("potential");
      expect(citation.url).toMatch(/^https:\/\/www\.rcrc\.gov\.sa\/.*#page=\d+$/);
    }
    expect(answer.conflicts).toEqual([]);
  });

  it("rejects caller-supplied evidence and unsupported parcel selections", async () => {
    expect((await submit({ ...input, analysis: {} })).status).toBe(400);
    expect((await submit({ ...input, parcelNumber: "194" })).status).toBe(404);
  });
});
