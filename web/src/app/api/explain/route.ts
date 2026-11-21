/**
 * Explanation agent for the public demo.
 *
 * Runs ONLY on the server: the DeepSeek key lives in the deployment's
 * environment (e.g. Vercel project settings) and is never sent to the browser.
 * The model receives nothing but the synthetic demo snapshot and the visitor's
 * short question; it explains results and never decides geometry or rules.
 * Without a key (or on any upstream failure) the route falls back to a
 * deterministic Arabic summary, so the demo works offline too.
 */
import { z } from "zod";
import { demoAgentContext } from "@/data/spatialIdentityDemo";

const requestSchema = z.strictObject({
  activity: z.enum(["residential", "restaurant"]),
  question: z.string().trim().min(1).max(300),
});

// Best-effort abuse guards. State is per server instance, which is enough to
// stop casual replay against a demo; it is not a billing-grade quota.
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 5;
const MAX_PER_INSTANCE_PER_DAY = 300;
// Cap the tracked addresses so a scanner cannot grow the Map without bound on
// a long-lived server. When the cap is hit, expired entries are dropped first;
// if the Map is still full the request is refused (fail closed under a flood).
const MAX_TRACKED_IPS = 2_000;
const recentByIp = new Map<string, number[]>();
let dayStamp = "";
let dayCount = 0;

/** Test hook: clears the in-memory rate-limit state. */
export function resetExplainGuardsForTests() {
  recentByIp.clear();
  dayStamp = "";
  dayCount = 0;
}

function allowRequest(ip: string, now: number): boolean {
  const today = new Date(now).toISOString().slice(0, 10);
  if (today !== dayStamp) {
    dayStamp = today;
    dayCount = 0;
  }
  if (dayCount >= MAX_PER_INSTANCE_PER_DAY) return false;
  if (!recentByIp.has(ip) && recentByIp.size >= MAX_TRACKED_IPS) {
    for (const [key, stamps] of recentByIp) {
      if (now - (stamps[stamps.length - 1] ?? 0) >= WINDOW_MS) recentByIp.delete(key);
    }
    if (recentByIp.size >= MAX_TRACKED_IPS) return false;
  }
  const recent = (recentByIp.get(ip) ?? []).filter((at) => now - at < WINDOW_MS);
  if (recent.length >= MAX_PER_WINDOW) {
    recentByIp.set(ip, recent);
    return false;
  }
  recent.push(now);
  recentByIp.set(ip, recent);
  dayCount += 1;
  return true;
}

const SYSTEM_PROMPT = [
  "أنت مساعد شرح داخل عرض توضيحي لمنتج «بوصلة العمران».",
  "لديك JSON يصف نتيجة تحليل اصطناعية بالكامل (demo) لقطعة أرض افتراضية في الرياض.",
  "أجب بالعربية في 120 كلمة أو أقل، وبنبرة محايدة.",
  "التزم حرفيًا بما في JSON: لا تخترع أرقامًا أو بنودًا أو جهات أو أحكامًا غير موجودة فيه،",
  "ولا تقرر أولوية أو أسبقية بين الجهات، ولا تجزم بالسماح بأي نشاط.",
  "عند ذكر بند استشهد بمعرّفه واسم وثيقته ورقم الصفحة إن وُجد.",
  "اختم دائمًا بتذكير بأن جميع النتائج توضيحية وليست رأيًا نظاميًا ولا موافقة رسمية.",
  "إن سُئلت عن شيء لا يغطيه JSON فقل صراحةً إن البيانات التوضيحية لا تجيب عنه.",
].join(" ");

type AgentContext = ReturnType<typeof demoAgentContext>;

function deterministicAnswer(context: AgentContext): string {
  const inside = context.scopes.filter(({ spatial }) => spatial === "inside");
  const partial = context.scopes.filter(({ spatial }) => spatial === "partial");
  const clauseLines = context.clauses
    .map(({ summary, document, page }) => `• ${summary} (${document}${page ? `، ص${page}` : ""})`)
    .join("\n");
  return [
    `القطعة ${context.parcel.id} تقع بالكامل داخل ${inside.length} من النطاقات التوضيحية (${inside
      .map(({ authority }) => authority)
      .join("، ")})` +
      (partial.length
        ? `، وتتقاطع جزئيًا مع ${partial.map(({ authority }) => authority).join("، ")}، لذلك يبقى انطباق اشتراطاته غير محسوم.`
        : "."),
    `لنشاط «${context.activity}» تظهر ${context.clauses.length} اشتراطات مرشّحة:`,
    clauseLines,
    `فجوات معلنة: ${context.gaps.join(" ")}`,
    context.disclaimer,
  ].join("\n\n");
}

export async function POST(request: Request) {
  let parsed: z.infer<typeof requestSchema>;
  try {
    parsed = requestSchema.parse(await request.json());
  } catch {
    return Response.json(
      { error: "سؤال غير صالح: أرسل نشاطًا معروفًا وسؤالًا نصيًا لا يتجاوز 300 حرف." },
      { status: 400 },
    );
  }
  // Use the LAST x-forwarded-for entry: proxies append the address they saw,
  // so the last value is the one our own proxy wrote, while the first can be
  // prepended freely by the client to dodge a per-address limit.
  const forwarded = request.headers.get("x-forwarded-for")?.split(",").map((part) => part.trim()).filter(Boolean);
  const ip = forwarded?.[forwarded.length - 1] || "local";
  if (!allowRequest(ip, Date.now())) {
    return Response.json(
      { error: "تم تجاوز حد الطلبات المسموح به في هذا العرض التوضيحي. حاول لاحقًا." },
      { status: 429 },
    );
  }

  const context = demoAgentContext(parsed.activity);
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    return Response.json({ answer: deterministicAnswer(context), source: "deterministic" });
  }

  try {
    const response = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        temperature: 0.3,
        max_tokens: 500,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: `البيانات التوضيحية (JSON):\n${JSON.stringify(context)}\n\nسؤال الزائر: ${parsed.question}`,
          },
        ],
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) throw new Error(`upstream ${response.status}`);
    const payload = (await response.json()) as { choices?: { message?: { content?: unknown } }[] };
    const answer = payload.choices?.[0]?.message?.content;
    if (typeof answer !== "string" || answer.trim().length === 0) throw new Error("empty answer");
    return Response.json({ answer, source: "model" });
  } catch {
    // Never fail the demo because of the model: fall back to the deterministic text.
    return Response.json({ answer: deterministicAnswer(context), source: "deterministic" });
  }
}
