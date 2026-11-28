import { afterEach, describe, expect, it, vi } from "vitest";
import { configuredFragmentModel, selectFragments, type ModelRequest } from "./model";

vi.mock("server-only", () => ({}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

const input: ModelRequest = {
  question: "أقدر أفتح مطعم وكم دور أبني؟",
  requestedIntents: ["use", "height"],
  priorIntents: [],
  fragments: [
    { id: "answer:use", intents: ["use"], text: "DEMO use fragment" },
    { id: "answer:height", intents: ["height"], text: "DEMO height fragment" },
  ],
};

function chatResponse(content: string | null) {
  return new Response(JSON.stringify({ choices: [{ message: { role: "assistant", content } }] }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}

function stubFetch(response: Response) {
  const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(response);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

describe("configuredFragmentModel (DeepSeek, decision #54)", () => {
  it("is disabled without DEEPSEEK_API_KEY, so the agent stays deterministic", () => {
    vi.stubEnv("DEEPSEEK_API_KEY", "  ");
    expect(configuredFragmentModel()).toBeUndefined();
  });

  it("asks DeepSeek for a JSON object, with the input as untrusted user data", async () => {
    vi.stubEnv("DEEPSEEK_API_KEY", "TEST_ONLY");
    vi.stubEnv("DEEPSEEK_MODEL", "");
    const fetchMock = stubFetch(chatResponse('{"intents":["use","height"],"fragmentIds":["answer:use"]}'));

    const plan = await configuredFragmentModel()!(input, new AbortController().signal);

    expect(plan).toEqual({ intents: ["use", "height"], fragmentIds: ["answer:use"] });
    const [url, init] = fetchMock.mock.lastCall!;
    expect(url).toBe("https://api.deepseek.com/chat/completions");
    expect(init).toMatchObject({ method: "POST", redirect: "error" });
    expect(new Headers(init?.headers).get("Authorization")).toBe("Bearer TEST_ONLY");
    const body = JSON.parse(String(init?.body));
    expect(body).toMatchObject({ model: "deepseek-chat", response_format: { type: "json_object" } });
    expect(body.max_tokens).toBeGreaterThan(0);
    // DeepSeek's JSON mode requires the word "json" and an example in the prompt.
    expect(body.messages[0]).toMatchObject({ role: "system" });
    expect(body.messages[0].content.toLowerCase()).toContain("json");
    expect(body.messages[0].content).toContain('"fragmentIds"');
    expect(body.messages.at(-1).role).toBe("user");
    expect(JSON.parse(body.messages.at(-1).content)).toMatchObject({
      question: input.question,
      allowedIntents: expect.arrayContaining(["use", "height"]),
    });
  });

  it("uses DEEPSEEK_MODEL when it is set", async () => {
    vi.stubEnv("DEEPSEEK_API_KEY", "TEST_ONLY");
    vi.stubEnv("DEEPSEEK_MODEL", "deepseek-test-model");
    const fetchMock = stubFetch(chatResponse('{"intents":["use"],"fragmentIds":[]}'));
    await configuredFragmentModel()!(input, new AbortController().signal);
    expect(JSON.parse(String(fetchMock.mock.lastCall?.[1]?.body)).model).toBe("deepseek-test-model");
  });

  it.each([
    ["blank content (DeepSeek JSON mode can return only spaces)", "   "],
    ["null content", null],
    ["oversized content", `{"intents":["use"],"fragmentIds":["${"x".repeat(8_100)}"]}`],
  ])("returns no plan for %s", async (_label, content) => {
    vi.stubEnv("DEEPSEEK_API_KEY", "TEST_ONLY");
    stubFetch(chatResponse(content));
    expect(await configuredFragmentModel()!(input, new AbortController().signal)).toBeUndefined();
  });

  it("falls back (no plan) when the provider fails or returns JSON outside the schema", async () => {
    vi.stubEnv("DEEPSEEK_API_KEY", "TEST_ONLY");
    stubFetch(new Response(null, { status: 503 }));
    expect(await selectFragments(configuredFragmentModel()!, input)).toBeUndefined();

    stubFetch(chatResponse('{"intents":["use"],"fragmentIds":["answer:use"],"answer":"free text"}'));
    expect(await selectFragments(configuredFragmentModel()!, input)).toBeUndefined();

    stubFetch(chatResponse("not json"));
    expect(await selectFragments(configuredFragmentModel()!, input)).toBeUndefined();
  });
});
