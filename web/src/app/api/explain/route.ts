/**
 * Explanation agent for the public demo.
 *
 * Runs ONLY on the server: the DeepSeek key lives in the deployment's
 * environment (e.g. Vercel project settings) and is never sent to the browser.
 * Two flows share one endpoint:
 *  - parcel flow (no location): the analysis snapshot of one synthetic parcel
 *    (`parcelId`, default DEMO-P001);
 *  - point flow (location given): the server re-derives which demo scopes
 *    contain the point and which REAL register documents are candidates there,
 *    plus the authority layers at the point (regions → documents → requirement
 *    sets, via the same lookup as GET /api/requirements-at).
 * The model only explains those snapshots; it never decides geometry or rules.
 * Without a key (or on any upstream failure) the route falls back to a
 * deterministic Arabic summary, so the demo works offline too.
 */
import { z } from "zod";
import { demoAgentContext, demoParcelPoint, demoParcels, findDemoParcel, pointAgentContext } from "@/data/spatialIdentityDemo";
import { agentLayerContext, layerContextLinesAr, type AgentLayerContext } from "@/server/agents/layerContext";
import { parcelContextForModel, pointContextForModel } from "@/server/agents/pointCoverage";
import { requirementsAtPoint } from "@/server/layers/requirementsAt";
import { layersStore } from "@/server/layers/runtime";
import { clientAddress, createRateLimiter, DEMO_MODEL_BUDGET } from "@/server/rateLimit";

const requestSchema = z.strictObject({
  activity: z.enum(["residential", "restaurant"]),
  question: z.string().trim().min(1).max(300),
  location: z
    .strictObject({
      lat: z.number().min(-90).max(90),
      lon: z.number().min(-180).max(180),
    })
    .optional(),
  /** Parcel flow only: which synthetic parcel the question is about (default: the primary one). */
  parcelId: z.string().regex(/^DEMO-P\d{3}$/).optional(),
});

// Best-effort abuse guard (see @/server/rateLimit). Over the limit this route
// answers 429.
const guard = createRateLimiter(DEMO_MODEL_BUDGET);

/** Test hook: clears the in-memory rate-limit state. */
export function resetExplainGuardsForTests() {
  guard.reset();
}

const SYSTEM_PROMPT = [
  "أنت مساعد شرح داخل عرض توضيحي لمنتج «بوصلة العمران».",
  "لديك JSON يصف إما تحليلًا توضيحيًا لقطعة افتراضية، وإما نقطة على الخريطة مع النطاقات التوضيحية التي تحتويها والمستندات الرسمية المرشحة لها.",
  "أجب بالعربية في 150 كلمة أو أقل، وبنبرة محايدة.",
  "التزم حرفيًا بما في JSON: لا تخترع أرقامًا أو بنودًا أو جهات أو نطاقات أو أحكامًا غير موجودة فيه،",
  "ولا تقرر أولوية بين الجهات أو المستندات، ولا تجزم بالسماح بأي نشاط أو بانطباق أي مستند على الموقع.",
  "عند ذكر بند توضيحي استشهد بمعرّفه ووثيقته وصفحته إن وُجدت؛ وعند ذكر مستند حقيقي اذكر عنوانه وجهة إصداره ورابطه الرسمي كما وردت.",
  "الحدود المرسومة توضيحية من إعداد الفريق وليست النطاقات الرسمية، فذكّر بذلك عند الحديث عن الاحتواء.",
  "اختم دائمًا بتذكير بأن النتائج توضيحية وليست رأيًا نظاميًا ولا موافقة رسمية.",
  "إن سُئلت عن شيء لا يغطيه JSON فقل صراحةً إن البيانات التوضيحية لا تجيب عنه.",
  "قد يحوي JSON الحقل authorityLayers: نطاقات جهات مرسومة يدويًا تغطي النقطة، والمستندات المرتبطة بكل نطاق، ومجموعات بنود مستخرجة من ملفات الأدلة.",
  "هذه كلها مرشّحة: الحدود تقريبية، والبنود بحالة «جزئي» لم تُراجع على الصفحة الأصلية، ولا يثبت وقوع النقطة في نطاق تصنيفَ القطعة ولا انطباق البند.",
  "عند ذكر بند من sampleRequirements اذكر رمز المجموعة (code) ومعرّف البند وصفحته، واذكر رابط المجموعة (link) لمن أراد كل البنود، واذكر شرط الانطباق (applicabilityNote) إن كان مهمًا.",
  "العيّنة ليست كل البنود؛ لا تقل إن بندًا غير موجود لأنه لم يرد في العيّنة.",
  "إذا وُجد الحقل authorityLayers.focus فقد اختيرت البنود حسب موضوع السؤال: أجب من نص البند (text) وقيده (constraint) فقط، واذكر لكل معلومة رمز المجموعة ومعرّف البند وصفحته.",
  "إن لم يرد بند يطابق موضوع السؤال فقل إنه لم يُعثر على بند مستخرج مطابق في المجموعات المرتبطة بهذا النطاق، دون أن تقول إن الدليل يخلو منه.",
].join(" ");

type ParcelContext = ReturnType<typeof demoAgentContext> & { authorityLayers?: AgentLayerContext | null };
type PointContext = ReturnType<typeof pointAgentContext> & { authorityLayers?: AgentLayerContext | null };

/** Authority layers at a point for the agent; a store failure becomes a stated gap, never a 500. */
async function layersAt(lon: number, lat: number, question: string): Promise<AgentLayerContext | null> {
  try {
    // The question picks which extracted requirements the model sees (deterministic; see questionFocus).
    return agentLayerContext(await requirementsAtPoint(layersStore(), { lon, lat }), undefined, question);
  } catch {
    return null;
  }
}

function layerSection(context: PointContext): string[] {
  const layers = context.authorityLayers;
  if (!layers || layers.authorities.length === 0) return [];
  return ["طبقات الجهات التي تغطي النقطة (مرشّحة):", layerContextLinesAr(layers).join("\n"), layers.note];
}

const candidateLines = (documents: { title: string; issuer: string | null; editionObserved: string | null; officialUrl: string }[]) =>
  documents
    .map(
      ({ title, issuer, editionObserved, officialUrl }) =>
        `  - ${title}${issuer ? ` (${issuer}${editionObserved ? `، ${editionObserved}` : ""})` : ""}\n    ${officialUrl}`,
    )
    .join("\n");

/** Scripted Arabic answer built only from the server context (exported for tests). */
export function deterministicAnswer(context: ParcelContext | PointContext): string {
  if ("point" in context) {
    const layers = layerSection(context);
    if (!context.covered) {
      return [
        layers.length > 0
          ? "النقطة خارج النطاقات التوضيحية، لكنها داخل نطاقات مرسومة لجهات:"
          : `النقطة المختارة خارج تغطية البيانات الحالية.`,
        ...layers,
        context.gaps.join(" "),
        context.disclaimer,
      ].filter(Boolean).join("\n\n");
    }
    const scopeLines = context.scopes
      .map(({ scope, role, candidateDocuments }) => `• ${scope} — ${role}\n${candidateLines(candidateDocuments)}`)
      .join("\n");
    return [
      `تقع النقطة داخل ${context.scopes.length} من النطاقات التوضيحية. المستندات المرشحة للمراجعة في هذه المنطقة:`,
      scopeLines,
      ...layers,
      `فجوات معلنة: ${context.gaps.join(" ")}`,
      context.disclaimer,
    ].join("\n\n");
  }

  if (context.scopes.length === 0) {
    return [
      `لا توجد حاليًا نطاقات على الخريطة تشمل القطعة ${context.parcel.id}، لذلك لا تُعرض لها اشتراطات مرشّحة.`,
      `فجوات معلنة: ${context.gaps.join(" ")}`,
      context.disclaimer,
    ].join("\n\n");
  }

  const inside = context.scopes.filter(({ spatial }) => spatial === "inside");
  const partial = context.scopes.filter(({ spatial }) => spatial === "partial");
  const clauseLines = context.clauses
    .map(({ summary, document, page }) => `• ${summary} (${document}${page ? `، ص${page}` : ""})`)
    .join("\n");
  return [
    `القطعة ${context.parcel.id} تقع بالكامل داخل ${inside.length} من النطاقات التوضيحية (${inside
      .map(({ scope }) => scope)
      .join("، ")})` +
      (partial.length
        ? `، وتتقاطع جزئيًا مع ${partial.map(({ scope }) => scope).join("، ")}، لذلك يبقى انطباق اشتراطاته غير محسوم.`
        : "."),
    // Not classified residential: no clauses are listed; the gap below says why.
    ...(context.parcel.residential
      ? [`لنشاط «${context.activity}» تظهر ${context.clauses.length} اشتراطات توضيحية مرشّحة:`, clauseLines]
      : []),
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
      { error: "طلب غير صالح: أرسل نشاطًا معروفًا وسؤالًا نصيًا لا يتجاوز 300 حرف، وإحداثيات صحيحة إن وُجدت." },
      { status: 400 },
    );
  }

  if (!guard.allow(clientAddress(request), Date.now())) {
    return Response.json(
      { error: "تم تجاوز حد الطلبات المسموح به في هذا العرض التوضيحي. حاول لاحقًا." },
      { status: 429 },
    );
  }

  // The server derives the spatial facts itself; the client's claim about
  // which scopes contain the point is never trusted.
  const parcel = parsed.parcelId && !parsed.location ? findDemoParcel(parsed.parcelId) : undefined;
  if (parcel === null) {
    return Response.json({ error: "طلب غير صالح: القطعة التوضيحية المطلوبة غير موجودة." }, { status: 400 });
  }
  const context: ParcelContext | PointContext = parsed.location
    ? {
      ...pointAgentContext(parsed.activity, parsed.location.lat, parsed.location.lon),
      authorityLayers: await layersAt(parsed.location.lon, parsed.location.lat, parsed.question),
    }
    : {
      ...demoAgentContext(parsed.activity, undefined, parcel),
      // The chat asks about a parcel: look up the zones at its centre, so the
      // model gets the extracted requirements that match the question.
      authorityLayers: await layersAt(
        demoParcelPoint(parcel ?? demoParcels()[0]).lon,
        demoParcelPoint(parcel ?? demoParcels()[0]).lat,
        parsed.question,
      ),
    };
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
        max_tokens: 600,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: `البيانات (JSON):\n${JSON.stringify("point" in context ? pointContextForModel(context) : parcelContextForModel(context))}\n\nسؤال الزائر: ${parsed.question}`,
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
