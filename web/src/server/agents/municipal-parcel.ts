import "server-only";
import { z } from "zod";
import { parcelEvidenceSchema, type Provenance } from "../../contracts";

const identifier = z.string().trim().min(1);
const cardSchema = z.object({
  id: identifier,
  planNumber: identifier,
  parcelNumber: identifier,
  identityStatus: z.literal("verified"),
  areaM2: z.number().positive(),
  geometry: z.null(),
  source: z.object({ id: identifier, label: identifier, url: z.url({ protocol: /^https?$/ }) }),
  landUse: z.object({ valueAr: identifier, status: z.literal("verified"), provenance: z.object({ sourceId: identifier, url: z.string() }) }),
  classification: z.object({ value: identifier, labelAr: identifier, status: z.literal("verified"), sourceId: identifier }).optional(),
});
const linkSchema = z.object({
  documentId: identifier,
  parcelLink: z.object({ parcelId: identifier, sourceId: identifier, method: z.literal("official-record"),
    status: z.literal("verified"), spatial: z.literal("inside") }),
});

/** Adapt Track 2's publicly reviewed card and family links at the trusted server composition boundary. */
export function adaptMunicipalParcelCard(cardInput: unknown, coverage: readonly unknown[], disclosure: Provenance["disclosure"]) {
  const card = cardSchema.parse(cardInput);
  const { source, landUse, classification } = card;
  if (landUse.provenance.sourceId !== source.id || landUse.provenance.url !== source.url) {
    throw new Error("Land-use source does not match the municipal card");
  }
  const provenance = { label: source.label, url: source.url, kind: "official", disclosure } as const;
  const category = classification?.sourceId === source.id ? classification : undefined;
  const guideFamilyAssignments = category ? coverage.flatMap((entry) => {
    const parsed = linkSchema.safeParse(entry);
    if (!parsed.success || parsed.data.parcelLink.parcelId !== card.id || parsed.data.parcelLink.sourceId !== source.id) return [];
    // Track 2's explicit T3.1 family key. Other official coverage links may describe unrelated guides.
    if (category.value !== "T3.1" || parsed.data.documentId !== "wadi-hanifa-t31") return [];
    return [{ familyId: parsed.data.documentId, code: category.value, method: "official-record" as const,
      status: "verified" as const, provenance }];
  }) : [];
  const description = category?.labelAr.match(/\(([^()]+)\)$/)?.[1] ?? category?.labelAr;
  return parcelEvidenceSchema.parse({
    id: card.id, planNumber: card.planNumber, parcelNumber: card.parcelNumber, identityStatus: card.identityStatus,
    provenance, areaM2: card.areaM2, geometry: card.geometry, edges: [],
    landUse: { valueAr: landUse.valueAr, status: landUse.status, provenance },
    buildingCategory: category && { code: category.value, descriptionAr: description, status: category.status, provenance },
    guideFamilyAssignments,
  });
}
