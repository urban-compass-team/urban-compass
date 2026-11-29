import { describe, expect, it } from "vitest";
import { requirementSetSummaries } from "@/lib/requirements/catalog";
import { GET as list } from "./route";
import { GET as one } from "./[setId]/route";

const params = (setId: string) => ({ params: Promise.resolve({ setId }) });

describe("requirement-sets routes", () => {
  it("lists every set without records, with the partial-evidence note", async () => {
    const body = await (await list()).json();
    expect(body.sets).toHaveLength(requirementSetSummaries().length);
    expect(body.sets[0].requirements).toBeUndefined();
    expect(body.note).toContain("جزئي");
  });

  it("returns one set's records, narrows by development type, and 404s for an unknown id", async () => {
    const set = requirementSetSummaries().find(({ documentId }) => documentId === "SB-T3.1-v1.3")!;
    const all = await (await one(new Request(`https://uc.test/api/requirement-sets/${set.id}`), params(set.id))).json();
    expect(all.requirements).toHaveLength(set.counts.requirements);
    const villa = await (await one(new Request(`https://uc.test/api/requirement-sets/${set.id}?type=villa`), params(set.id))).json();
    expect(villa.developmentType).toBe("villa");
    expect(villa.requirements.length).toBeLessThan(all.requirements.length);
    expect(villa.requirements.every(({ appliesTo }: { appliesTo: string[] }) => appliesTo.includes("all") || appliesTo.includes("villa"))).toBe(true);
    expect((await one(new Request("https://uc.test/api/requirement-sets/RQ-999"), params("RQ-999"))).status).toBe(404);
  });
});
