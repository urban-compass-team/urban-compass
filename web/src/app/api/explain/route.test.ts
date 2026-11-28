import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST, resetExplainGuardsForTests } from "./route";

function post(body: unknown, ip = "203.0.113.7") {
  return POST(
    new Request("http://localhost/api/explain", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-forwarded-for": ip },
      body: JSON.stringify(body),
    }),
  );
}

const question = { activity: "residential", question: "ما الاشتراطات المعروضة؟" };

beforeEach(() => {
  resetExplainGuardsForTests();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("POST /api/explain", () => {
  it("rejects malformed and oversized questions", async () => {
    expect((await post({})).status).toBe(400);
    expect((await post({ activity: "mall", question: "؟" })).status).toBe(400);
    expect((await post({ ...question, question: "س".repeat(301) })).status).toBe(400);
    expect((await post({ ...question, extra: true })).status).toBe(400);
  });

  it("answers deterministically when no DeepSeek key is configured", async () => {
    vi.stubEnv("DEEPSEEK_API_KEY", "");
    const response = await post(question);
    expect(response.status).toBe(200);
    const payload = await response.json();
    expect(payload.source).toBe("deterministic");
    expect(payload.answer).toContain("DEMO-P001");
    expect(payload.answer).toContain("توضيحية");
  });

  it("calls DeepSeek server-side with the synthetic context only", async () => {
    vi.stubEnv("DEEPSEEK_API_KEY", "sk-test-123");
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ choices: [{ message: { content: "شرح من النموذج" } }] }), {
        status: 200,
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const payload = await (await post(question)).json();
    expect(payload).toEqual({ answer: "شرح من النموذج", source: "model" });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.deepseek.com/chat/completions");
    expect(init.headers.Authorization).toBe("Bearer sk-test-123");
    const body = JSON.parse(init.body);
    expect(body.model).toBe("deepseek-chat");
    expect(body.max_tokens).toBeLessThanOrEqual(600);
    expect(body.messages[1].content).toContain("سؤال الزائر");
    expect(body.messages[1].content).toContain("DEMO-P001");
    expect(body.messages[0].content).toContain("توضيح");
  });

  it("falls back to the deterministic answer when the upstream call fails", async () => {
    vi.stubEnv("DEEPSEEK_API_KEY", "sk-test-123");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network down")));
    const payload = await (await post(question)).json();
    expect(payload.source).toBe("deterministic");
    expect(payload.answer).toContain("DEMO-P001");
  });

  it("rate-limits repeated requests from one address", async () => {
    vi.stubEnv("DEEPSEEK_API_KEY", "");
    for (let i = 0; i < 5; i += 1) {
      expect((await post(question)).status).toBe(200);
    }
    expect((await post(question)).status).toBe(429);
    // A different address is still served.
    expect((await post(question, "198.51.100.9")).status).toBe(200);
  });

  it("re-derives the point's scopes server-side and cites candidate documents", async () => {
    vi.stubEnv("DEEPSEEK_API_KEY", "");
    const covered = await (
      await post({ ...question, location: { lat: 24.7136, lon: 46.6753 } })
    ).json();
    expect(covered.source).toBe("deterministic");
    expect(covered.answer).toContain("المحور التجاري المركزي");
    expect(covered.answer).toContain("https://www.rcrc.gov.sa");
    expect(covered.answer).toContain("توضيحية");

    const uncovered = await (
      await post({ ...question, location: { lat: 24.71, lon: 46.85 } }, "198.51.100.77")
    ).json();
    expect(uncovered.answer).toContain("خارج تغطية");

    expect((await post({ ...question, location: { lat: 999, lon: 0 } })).status).toBe(400);
  });

  it("keys the limit on the last forwarded address, ignoring spoofable prefixes", async () => {
    vi.stubEnv("DEEPSEEK_API_KEY", "");
    for (let i = 0; i < 5; i += 1) {
      expect((await post(question, `10.9.9.${i}, 203.0.113.50`)).status).toBe(200);
    }
    // A fresh random prefix must NOT buy a fresh rate-limit bucket.
    expect((await post(question, "10.1.2.3, 203.0.113.50")).status).toBe(429);
  });
});
