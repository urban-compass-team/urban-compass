/**
 * Team editor session for the authority-layers editor (owner decision,
 * 29 Nov 2026: team editors only, with a shared passcode for now).
 *
 * The passcode is checked once and exchanged for a signed, httpOnly,
 * SameSite=Strict cookie carrying the editor's display name (used for the
 * created_by / updated_by audit fields) and an expiry. Nothing secret is stored
 * in the browser. Editing is OFF unless EDITOR_PASSCODE (12+ characters) and
 * EDITOR_SESSION_SECRET (32+ characters) are both set.
 *
 * Limits: one shared passcode, no per-person accounts; rotate the passcode or
 * the secret to sign everyone out.
 */
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export const EDITOR_COOKIE = "uc_editor";
const SESSION_MS = 12 * 60 * 60 * 1000;

type Config = {
  passcode: string | undefined;
  secret: string | undefined;
  /** Send the cookie over HTTPS only (true in production). */
  secure: boolean;
  now?: () => number;
};

export type EditorIdentity = { name: string };

const digest = (value: string) => createHash("sha256").update(value, "utf8").digest();

function readCookie(request: Request, name: string): string | null {
  for (const part of (request.headers.get("cookie") ?? "").split(";")) {
    const [key, ...rest] = part.trim().split("=");
    if (key === name) return rest.join("=");
  }
  return null;
}

export function createEditorAuth({ passcode, secret, secure, now = Date.now }: Config) {
  const enabled = (passcode?.length ?? 0) >= 12 && (secret?.length ?? 0) >= 32;
  const sign = (payload: string) => createHmac("sha256", secret ?? "").update(payload).digest("base64url");
  const attributes = `Path=/; HttpOnly; SameSite=Strict${secure ? "; Secure" : ""}`;

  return {
    enabled,

    checkPasscode(candidate: string): boolean {
      if (!enabled || !passcode) return false;
      return timingSafeEqual(digest(candidate), digest(passcode));
    },

    /** Set-Cookie value for a signed-in editor. */
    issue(name: string): string {
      const payload = Buffer.from(JSON.stringify({ n: name, e: now() + SESSION_MS }), "utf8").toString("base64url");
      return `${EDITOR_COOKIE}=${payload}.${sign(payload)}; ${attributes}; Max-Age=${SESSION_MS / 1000}`;
    },

    verify(request: Request): EditorIdentity | null {
      if (!enabled) return null;
      const value = readCookie(request, EDITOR_COOKIE);
      const [payload, signature] = value?.split(".") ?? [];
      if (!payload || !signature) return null;
      const expected = Buffer.from(sign(payload));
      const given = Buffer.from(signature);
      if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
      try {
        const { n, e } = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { n?: unknown; e?: unknown };
        if (typeof n !== "string" || typeof e !== "number" || e <= now()) return null;
        return { name: n };
      } catch {
        return null;
      }
    },

    clear(): string {
      return `${EDITOR_COOKIE}=; ${attributes}; Max-Age=0`;
    },
  };
}

export type EditorAuth = ReturnType<typeof createEditorAuth>;
