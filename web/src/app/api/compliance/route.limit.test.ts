import { beforeEach, describe, expect, it, vi } from "vitest";
import type { FragmentModel } from "@/server/agents/model";

// A configured model that always returns a valid plan, so every multi-part
// question would be model-assisted if the route let it through.
const { modelSpy } = vi.hoisted(() => ({
  modelSpy: vi.fn<FragmentModel>(async (input) => ({
    intents: [...input.requestedIntents],
    fragmentIds: input.fragments
      .filter(({ intents }) => intents.some((intent) => input.requestedIntents.includes(intent)))
      .slice(0, 3)
      .map(({ id }) => id),
  })),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/server/agents/model", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/server/agents/model")>(),
  configuredFragmentModel: () => modelSpy,
}));

const { POST, resetComplianceGuardsForTests } = await import("./route");

const multiPart = { planNumber: "3164", parcelNumber: "193", question: "أقدر أفتح مطعم وكم دور أبني؟" };

async function ask(ip: string) {
  const response = await POST(new Request("http://localhost/api/compliance", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
    body: JSON.stringify(multiPart),
  }));
  return { status: response.status, body: await response.json() };
}

beforeEach(() => {
  resetComplianceGuardsForTests();
  modelSpy.mockClear();
});

describe("compliance model budget", () => {
  it("uses the model for the first 5 questions per address per minute", async () => {
    for (let i = 0; i < 5; i += 1) {
      const { status, body } = await ask("203.0.113.7");
      expect(status).toBe(200);
      expect(body.mode).toBe("llm-assisted");
    }
    expect(modelSpy).toHaveBeenCalledTimes(5);
  });

  it("answers deterministically over the limit instead of failing, so a shared venue IP cannot break the demo", async () => {
    for (let i = 0; i < 5; i += 1) await ask("203.0.113.7");
    const over = await ask("203.0.113.7");
    expect(over.status).toBe(200);
    expect(over.body.mode).toBe("deterministic");
    expect(over.body.answerAr).toContain("الاستخدام المسجل");
    expect(modelSpy).toHaveBeenCalledTimes(5);

    // Another address still has its own budget.
    expect((await ask("198.51.100.9")).body.mode).toBe("llm-assisted");
  });

  it("keys the budget on the proxy-written (last) x-forwarded-for entry, not a client-prepended one", async () => {
    for (let i = 0; i < 5; i += 1) await ask(`10.0.0.${i}, 203.0.113.7`);
    expect((await ask("10.9.9.9, 203.0.113.7")).body.mode).toBe("deterministic");
  });
});
