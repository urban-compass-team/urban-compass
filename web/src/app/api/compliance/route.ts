import { z } from "zod";
import { sourceDocumentSchema } from "@/contracts";
import coverageAreas from "@/data/fixtures/coverage-areas.json";
import sourceDocument from "@/data/fixtures/irqah-source-document.json";
import card from "@/data/fixtures/parcel-001.json";
import { irqahTrack3Reader } from "@/data/track3Reader";
import { createSiteAnalyzer } from "@/lib/analyzeSite";
import { createUrbanComplianceAgent, urbanComplianceAgent } from "@/server/agents/compliance";
import { agentLayerContext, type AgentLayerContext } from "@/server/agents/layerContext";
import { adaptMunicipalParcelCard } from "@/server/agents/municipal-parcel";
import { requirementsAtPoint } from "@/server/layers/requirementsAt";
import { layersStore } from "@/server/layers/runtime";
import { clientAddress, createRateLimiter, DEMO_MODEL_BUDGET } from "@/server/rateLimit";

const inputSchema = z.strictObject({
  planNumber: z.string().trim().min(1).max(32),
  parcelNumber: z.string().trim().min(1).max(32),
  question: z.string().trim().min(1).max(1000),
});

const analyzeSite = createSiteAnalyzer({
  coverageAreas: [],
  documents: [sourceDocumentSchema.parse(sourceDocument)],
  track3: irqahTrack3Reader,
});
const parcel = adaptMunicipalParcelCard(card, coverageAreas, "public");

// Model calls cost money on a public URL. Over the budget this route does NOT
// answer 429: it answers deterministically (same evidence, no model), so a
// shared venue address cannot break the live demo. `mode` shows which ran.
const modelBudget = createRateLimiter(DEMO_MODEL_BUDGET);
const deterministicAgent = createUrbanComplianceAgent(async () => undefined);

/** Test hook: clears the in-memory model budget. */
export function resetComplianceGuardsForTests() {
  modelBudget.reset();
}

export async function POST(request: Request) {
  const input = inputSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) {
    return Response.json({ error: "أدخل رقم المخطط ورقم القطعة وسؤالًا صالحًا." }, { status: 400 });
  }
  const { planNumber, parcelNumber, question } = input.data;
  if (planNumber !== parcel.planNumber || parcelNumber !== parcel.parcelNumber) {
    return Response.json({ error: "لا تتوفر أدلة لهذا العقار في العرض." }, { status: 404 });
  }

  const analysis = analyzeSite({
    query: { kind: "plan-parcel", planNumber, parcelNumber },
    outcome: "match",
    matches: [parcel],
  }, "سكني");
  const agent = modelBudget.allow(clientAddress(request), Date.now()) ? urbanComplianceAgent : deterministicAgent;
  const [output, authorityLayers] = await Promise.all([agent({ analysis, question }), layersAtParcel(question)]);
  // The answer stays grounded in reviewed evidence fragments only; authority
  // layers (approximate regions, `partial` requirement sets) travel beside it.
  return Response.json({ ...output, authorityLayers });
}

/**
 * Authority layers at the parcel's reference point (same lookup as
 * GET /api/requirements-at). Null when the parcel has no point or the store
 * fails, so the compliance answer never depends on it.
 */
async function layersAtParcel(question: string): Promise<AgentLayerContext | null> {
  const point = card.referencePoint;
  if (!point) return null;
  try {
    return agentLayerContext(await requirementsAtPoint(layersStore(), { lon: point.longitude, lat: point.latitude }), undefined, question);
  } catch {
    return null;
  }
}
