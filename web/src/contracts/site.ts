import { z } from "zod";
import { evidenceSupports, identifierSchema, provenanceSchema, statusSchema } from "./evidence";
import { edgeIndexSchema, edgeRoleSchema, latitudeSchema, longitudeSchema, parcelGeometrySchema } from "./geometry";

export const siteQuerySchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("point"), lat: latitudeSchema, lon: longitudeSchema }),
  z.strictObject({ kind: z.literal("plan-parcel"), planNumber: identifierSchema, parcelNumber: identifierSchema }),
]);

const buildingCategorySchema = z.strictObject({
  code: identifierSchema,
  descriptionAr: identifierSchema,
  status: statusSchema,
  provenance: provenanceSchema,
});

const guideFamilyAssignmentSchema = z.strictObject({
  familyId: identifierSchema,
  code: identifierSchema,
  method: z.literal("official-record"),
  status: statusSchema,
  provenance: provenanceSchema,
});

export const parcelEvidenceSchema = z.strictObject({
  id: identifierSchema,
  planNumber: identifierSchema.nullable(),
  parcelNumber: identifierSchema.nullable(),
  identityStatus: statusSchema,
  provenance: provenanceSchema.nullable(),
  geometry: parcelGeometrySchema.nullable(),
  areaM2: z.number().positive().nullable(),
  landUse: z.strictObject({
    valueAr: identifierSchema.nullable(),
    status: statusSchema,
    provenance: provenanceSchema.nullable(),
  }),
  buildingCategory: buildingCategorySchema.optional(),
  guideFamilyAssignments: z.array(guideFamilyAssignmentSchema).optional(),
  edges: z.array(z.strictObject({
    index: edgeIndexSchema,
    polygonIndex: edgeIndexSchema.default(0),
    role: edgeRoleSchema.nullable(),
    streetNameAr: identifierSchema.nullable(),
  })),
}).refine(({ identityStatus, provenance, landUse }) =>
  evidenceSupports(identityStatus, provenance) &&
  evidenceSupports(landUse.status, landUse.provenance) &&
  (landUse.status !== "verified" || landUse.valueAr !== null))
  .refine(({ identityStatus, buildingCategory, guideFamilyAssignments = [] }) => {
    const observations = buildingCategory ? [buildingCategory, ...guideFamilyAssignments] : guideFamilyAssignments;
    return new Set(guideFamilyAssignments.map(({ familyId }) => familyId)).size === guideFamilyAssignments.length &&
      observations.every(({ status, provenance }) => evidenceSupports(status, provenance) &&
        (status !== "verified" || identityStatus === "verified"));
  }, "Category and guide-family assignments must have consistent parcel identity and provenance")
  .refine(({ geometry, edges }) => {
    const polygons = !geometry ? [] : geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
    const edgeKeys = edges.map(({ polygonIndex, index }) => `${polygonIndex}:${index}`);
    return new Set(edgeKeys).size === edges.length && edges.every(({ polygonIndex, index }) =>
      polygons[polygonIndex]?.[0] !== undefined && index < polygons[polygonIndex][0].length - 1);
  }, { path: ["edges"], message: "Edges must identify unique exterior segments in the parcel geometry" });

export const siteResolutionSchema = z.strictObject({
  query: siteQuerySchema,
  outcome: z.enum(["match", "none", "ambiguous"]),
  matches: z.array(parcelEvidenceSchema),
}).refine(({ matches, outcome }) => {
  const expected = matches.length === 0 ? "none" : matches.length === 1 ? "match" : "ambiguous";
  return outcome === expected && new Set(matches.map(({ id }) => id)).size === matches.length;
}, { path: ["matches"], message: "Outcome must agree with the number of distinct matching parcels" });

export type SiteQuery = z.infer<typeof siteQuerySchema>;
export type ParcelEvidence = z.infer<typeof parcelEvidenceSchema>;
export type SiteResolution = z.infer<typeof siteResolutionSchema>;
