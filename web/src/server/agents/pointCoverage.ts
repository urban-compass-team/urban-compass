import { NO_SCOPES_GAP } from "@/data/spatialIdentityDemo";
import type { AgentLayerContext } from "./layerContext";

export const AUTHORITY_COVERAGE_NOTE =
  "النقطة داخل نطاقات مرسومة تقريبيًا لجهات (انظر authorityLayers). لا يثبت ذلك تصنيف القطعة ولا انطباق أي بند.";

type PointLike = {
  covered: boolean;
  scopes: unknown[];
  gaps: string[];
  authorityLayers?: AgentLayerContext | null;
};

const OUTSIDE_COVERAGE = "خارج تغطية";

/**
 * What the model is sent for a map point. `covered`, `scopes` and the
 * "outside coverage" gaps describe the old illustrative scopes, which were
 * removed; when the point IS inside drawn authority zones they made the model
 * open with "the point is outside coverage". In that case they are replaced by
 * one coverage note. The scripted fallback keeps using the full context.
 */
export function pointContextForModel<T extends PointLike>(context: T): T | (Omit<T, "covered" | "scopes"> & { coverage: string }) {
  const regions = context.authorityLayers?.authorities.flatMap(({ regions: list }) => list) ?? [];
  if (context.covered || regions.length === 0) return context;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- dropped on purpose
  const { covered, scopes, ...rest } = context;
  return {
    ...rest,
    coverage: AUTHORITY_COVERAGE_NOTE,
    gaps: context.gaps.filter((gap) => gap !== NO_SCOPES_GAP && !gap.includes(OUTSIDE_COVERAGE)),
  };
}

export const PARCEL_COVERAGE_NOTE =
  "القطعة التوضيحية داخل نطاقات مرسومة تقريبيًا لجهات (انظر authorityLayers). لا يثبت ذلك تصنيف القطعة ولا انطباق أي بند.";

type ParcelLike = { scopes: unknown[]; gaps: string[]; authorityLayers?: AgentLayerContext | null };

/**
 * Same idea for the chat's parcel questions: when authority zones cover the
 * demo parcel, the stale "no zones on the map" gap and the empty illustrative
 * `scopes` are replaced by one coverage note.
 */
export function parcelContextForModel<T extends ParcelLike>(context: T): T | (Omit<T, "scopes"> & { coverage: string }) {
  const regions = context.authorityLayers?.authorities.flatMap(({ regions: list }) => list) ?? [];
  if (regions.length === 0 || context.scopes.length > 0) return context;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- dropped on purpose
  const { scopes, ...rest } = context;
  return { ...rest, coverage: PARCEL_COVERAGE_NOTE, gaps: context.gaps.filter((gap) => gap !== NO_SCOPES_GAP) };
}
