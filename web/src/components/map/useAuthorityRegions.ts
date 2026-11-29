"use client";

import { useEffect, useState } from "react";
import type { RegionFeatureCollection } from "@/lib/layers/spatial";

export type AuthorityRegionsData = RegionFeatureCollection & {
  metadata: { storage: string; authorities: { id: string; nameAr: string; color: string; regionCount: number }[] };
};

export type AuthorityRegionsState =
  | { status: "loading"; data: null }
  | { status: "ready"; data: AuthorityRegionsData }
  | { status: "error"; data: null };

export const AUTHORITY_REGIONS_URL = "/api/map/authority-regions";

/**
 * Loads every authority region for the public map, and reloads when the tab
 * becomes visible again, so regions saved in the editor appear without a
 * redeploy or a manual refresh.
 */
export function useAuthorityRegions(fetcher: typeof fetch = fetch): AuthorityRegionsState {
  const [state, setState] = useState<AuthorityRegionsState>({ status: "loading", data: null });

  useEffect(() => {
    let cancelled = false;
    let controller: AbortController | null = null;

    async function load() {
      controller?.abort();
      controller = new AbortController();
      try {
        const response = await fetcher(AUTHORITY_REGIONS_URL, { signal: controller.signal, cache: "no-store" });
        if (!response.ok) throw new Error(String(response.status));
        const data = (await response.json()) as AuthorityRegionsData;
        if (!cancelled && data?.type === "FeatureCollection" && Array.isArray(data.features)) setState({ status: "ready", data });
        else if (!cancelled) setState({ status: "error", data: null });
      } catch (error) {
        if (!cancelled && (error as Error).name !== "AbortError") {
          setState((previous) => (previous.status === "ready" ? previous : { status: "error", data: null }));
        }
      }
    }

    const onVisible = () => {
      if (document.visibilityState === "visible") void load();
    };
    void load();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      controller?.abort();
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [fetcher]);

  return state;
}
