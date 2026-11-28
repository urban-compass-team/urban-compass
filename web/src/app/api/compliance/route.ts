import { z } from "zod";
import { sourceDocumentSchema } from "@/contracts";
import coverageAreas from "@/data/fixtures/coverage-areas.json";
import sourceDocument from "@/data/fixtures/irqah-source-document.json";
import card from "@/data/fixtures/parcel-001.json";
import { irqahTrack3Reader } from "@/data/track3Reader";
import { createSiteAnalyzer } from "@/lib/analyzeSite";
import { urbanComplianceAgent } from "@/server/agents/compliance";
import { adaptMunicipalParcelCard } from "@/server/agents/municipal-parcel";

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
  return Response.json(await urbanComplianceAgent({ analysis, question }));
}
