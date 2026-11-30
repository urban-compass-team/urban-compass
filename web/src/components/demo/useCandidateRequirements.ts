"use client";

import { useEffect, useMemo, useState } from "react";
import type { RegionFeatureCollection } from "@/lib/layers/spatial";
import { groupRegionsByAuthority, parcelRegions, type CandidateGroup, type CandidateSet } from "@/lib/requirements/candidateCheck";

export type ParcelCandidates = { status: "loading" | "ready" | "error"; groups: CandidateGroup[] };

type Linked = { authorityId: string; issuer: string; sets: CandidateSet[] };
/** The catalog does not change within a session: one fetch per set of authorities. */
const cache = new Map<string, Promise<Linked[]>>();

function load(authorityIds: readonly string[], fetcher: typeof fetch): Promise<Linked[]> {
  const key = [...authorityIds].sort().join(",");
  let pending = cache.get(key);
  if (!pending) {
    pending = fetcher(`/api/candidate-requirements?${authorityIds.map((id) => `authorityId=${id}`).join("&")}`)
      .then(async (response) => {
        if (!response.ok) throw new Error(String(response.status));
        return ((await response.json()) as { authorities: Linked[] }).authorities;
      });
    pending.catch(() => cache.delete(key));
    cache.set(key, pending);
  }
  return pending;
}

/**
 * Candidate requirement sets of a parcel: the authority regions it lies in
 * (computed from the map's own region shapes), each with the sets linked to
 * that authority. Null while the map has no regions to decide from.
 */
export function useCandidateRequirements(
  parcelRing: readonly (readonly number[])[] | null,
  regions: RegionFeatureCollection | null,
  fetcher: typeof fetch = fetch,
): ParcelCandidates | null {
  const groups = useMemo(
    () => (parcelRing && regions && regions.features.length > 0 ? groupRegionsByAuthority(parcelRegions(parcelRing, regions)) : null),
    [parcelRing, regions],
  );
  const key = groups ? groups.map(({ authorityId }) => authorityId).sort().join(",") : null;
  const [loaded, setLoaded] = useState<{ key: string; linked: Linked[] | null } | null>(null);

  useEffect(() => {
    if (!key) return;
    let cancelled = false;
    load(key.split(","), fetcher)
      .then((linked) => !cancelled && setLoaded({ key, linked }))
      .catch(() => !cancelled && setLoaded({ key, linked: null }));
    return () => {
      cancelled = true;
    };
  }, [key, fetcher]);

  return useMemo(() => {
    if (!groups) return null;
    if (groups.length === 0) return { status: "ready", groups: [] };
    if (loaded?.key !== key) return { status: "loading", groups: [] };
    if (!loaded.linked) return { status: "error", groups: [] };
    const byAuthority = new Map(loaded.linked.map(({ authorityId, sets }) => [authorityId, sets]));
    return { status: "ready", groups: groups.map((group) => ({ ...group, sets: byAuthority.get(group.authorityId) ?? [] })) };
  }, [groups, key, loaded]);
}

/** Test hook: forget fetched sets. */
export const resetCandidateRequirementsCache = () => cache.clear();
