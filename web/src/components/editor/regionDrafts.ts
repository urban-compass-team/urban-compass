/**
 * Conversions between the editor's drafts (what Terra Draw edits) and saved
 * regions (what the API stores). Pure, so the save logic is testable without a map.
 */
import type { Authority, Region, RegionInput, RegionPatch } from "@/lib/layers/model";
import { closeRing, defaultScopeProperties, type ScopeDraft } from "@/lib/scopes/scopeDraft";

export function regionToDraft(region: Region, layer: Authority | undefined): ScopeDraft {
  return {
    id: region.id,
    ring: region.geometry.coordinates[0],
    properties: {
      ...defaultScopeProperties(1, region.method),
      nameAr: region.nameAr,
      authority: layer?.nameAr ?? "",
      sourceTitle: region.sourceTitle,
      sourceUrl: region.sourceUrl,
      method: region.method,
      status: region.status,
      accuracyNote: region.accuracyNote,
      color: layer?.color ?? defaultScopeProperties(1, region.method).color,
    },
  };
}

export function draftToRegionInput(draft: ScopeDraft, authorityId: string, documentIds: readonly string[]): RegionInput {
  const { properties } = draft;
  return {
    authorityId,
    nameAr: properties.nameAr.trim(),
    geometry: { type: "Polygon", coordinates: [closeRing(draft.ring)] },
    method: properties.method,
    status: properties.status,
    sourceTitle: properties.sourceTitle.trim(),
    sourceUrl: properties.sourceUrl.trim(),
    accuracyNote: properties.accuracyNote.trim(),
    documentIds: [...documentIds],
  };
}

/** The update for an already-saved region (its layer cannot change). */
export function regionPatchFrom(input: RegionInput, version: number): RegionPatch {
  const { authorityId: _ignored, ...fields } = input;
  void _ignored;
  return { ...fields, version };
}

/** Stable fingerprint of what would be saved, to tell saved from unsaved edits. */
export function saveFingerprint(input: RegionInput): string {
  return JSON.stringify([
    input.authorityId, input.nameAr, input.geometry.coordinates, input.method, input.status,
    input.sourceTitle, input.sourceUrl, input.accuracyNote, [...input.documentIds].sort(),
  ]);
}
