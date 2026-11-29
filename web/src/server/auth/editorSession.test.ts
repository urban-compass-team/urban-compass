import { describe, expect, it } from "vitest";
import { createEditorAuth, EDITOR_COOKIE } from "./editorSession";

const config = { passcode: "correct horse battery", secret: "s".repeat(40), secure: true };

function requestWith(cookie?: string) {
  return new Request("https://example.test/api/regions", { headers: cookie ? { cookie } : {} });
}

const cookiePair = (setCookie: string) => setCookie.split(";")[0];

describe("editor session", () => {
  it("is disabled unless both the passcode and the secret are long enough", () => {
    expect(createEditorAuth(config).enabled).toBe(true);
    expect(createEditorAuth({ ...config, passcode: "short" }).enabled).toBe(false);
    expect(createEditorAuth({ ...config, secret: undefined }).enabled).toBe(false);
    expect(createEditorAuth({ ...config, passcode: undefined }).checkPasscode("")).toBe(false);
  });

  it("checks the passcode exactly", () => {
    const auth = createEditorAuth(config);
    expect(auth.checkPasscode("correct horse battery")).toBe(true);
    expect(auth.checkPasscode("correct horse batter")).toBe(false);
    expect(auth.checkPasscode("")).toBe(false);
  });

  it("issues an httpOnly, strict, secure cookie that verifies back to the editor's name", () => {
    const auth = createEditorAuth(config);
    const setCookie = auth.issue("خالد");
    expect(setCookie).toMatch(new RegExp(`^${EDITOR_COOKIE}=`));
    expect(setCookie).toContain("HttpOnly");
    expect(setCookie).toContain("SameSite=Strict");
    expect(setCookie).toContain("Secure");
    expect(setCookie).toContain("Path=/");
    expect(auth.verify(requestWith(cookiePair(setCookie)))).toEqual({ name: "خالد" });
  });

  it("rejects missing, tampered, foreign-key and expired cookies", () => {
    let now = Date.parse("2026-11-29T10:00:00Z");
    const auth = createEditorAuth({ ...config, now: () => now });
    const pair = cookiePair(auth.issue("ريم"));
    expect(auth.verify(requestWith())).toBeNull();
    expect(auth.verify(requestWith(`${pair.slice(0, -2)}xx`))).toBeNull();
    const [, value] = pair.split("=");
    const [payload, signature] = value.split(".");
    const forged = Buffer.from(JSON.stringify({ n: "مهاجم", e: now + 1e9 })).toString("base64url");
    expect(auth.verify(requestWith(`${EDITOR_COOKIE}=${forged}.${signature}`))).toBeNull();
    expect(createEditorAuth({ ...config, secret: "t".repeat(40) }).verify(requestWith(pair))).toBeNull();
    expect(payload).toBeTruthy();
    now += 13 * 60 * 60 * 1000;
    expect(auth.verify(requestWith(pair))).toBeNull();
  });

  it("does not verify anything while editing is disabled", () => {
    const pair = cookiePair(createEditorAuth(config).issue("خالد"));
    expect(createEditorAuth({ ...config, passcode: undefined }).verify(requestWith(pair))).toBeNull();
  });

  it("clears the cookie", () => {
    expect(createEditorAuth(config).clear()).toMatch(new RegExp(`^${EDITOR_COOKIE}=;.*Max-Age=0`));
  });
});
