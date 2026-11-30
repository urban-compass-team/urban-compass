"use client";

import { useCallback, useEffect, useState } from "react";
import type { RegionFeatureCollection } from "@/lib/layers/spatial";

export type AuthorityRegionsData = RegionFeatureCollection & {
  metadata: { storage: string; authorities: { id: string; nameAr: string; color: string; regionCount: number }[] };
};

export type AuthorityRegionsState =
  | { status: "loading"; data: null }
  | { status: "ready"; data: AuthorityRegionsData }
  | { status: "error"; data: null };

export const AUTHORITY_REGIONS_URL = "/api/map/authority-regions";

/** Waits before each automatic retry of a failed load (a cold start or a brief outage). */
export const DEFAULT_RETRY_DELAYS_MS: readonly number[] = [1_000, 3_000];

/** A request that has not answered by then is abandoned and retried (the server can hang). */
export const DEFAULT_ATTEMPT_TIMEOUT_MS = 8_000;

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    });
  });

/**
 * Loads every authority region for the public map, and reloads when the tab
 * becomes visible again, so regions saved in the editor appear without a
 * redeploy or a manual refresh. A failed load is retried after each delay in
 * `retryDelaysMs`; if every attempt fails the state is `error` and `retry()`
 * starts again. Data already shown is kept when a later reload fails.
 */
export function useAuthorityRegions(
  fetcher: typeof fetch = fetch,
  retryDelaysMs: readonly number[] = DEFAULT_RETRY_DELAYS_MS,
  attemptTimeoutMs: number = DEFAULT_ATTEMPT_TIMEOUT_MS,
): AuthorityRegionsState & { retry: () => void } {
  const [state, setState] = useState<AuthorityRegionsState>({ status: "loading", data: null });
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  // Keyed by value, so a caller passing a new array each render does not restart loading.
  const delaysKey = retryDelaysMs.join(",");

  useEffect(() => {
    const delays = delaysKey ? delaysKey.split(",").map(Number) : [];
    let cancelled = false;
    let controller: AbortController | null = null;

    async function fetchOnce(signal: AbortSignal): Promise<AuthorityRegionsData> {
      // One attempt ends when the page cancels it OR when it hangs past the timeout.
      const attemptController = new AbortController();
      const abortAttempt = () => attemptController.abort();
      signal.addEventListener("abort", abortAttempt);
      const timer = setTimeout(abortAttempt, attemptTimeoutMs);
      try {
        const response = await fetcher(AUTHORITY_REGIONS_URL, { signal: attemptController.signal, cache: "no-store" });
        if (!response.ok) throw new Error(String(response.status));
        const data = (await response.json()) as AuthorityRegionsData;
        if (data?.type !== "FeatureCollection" || !Array.isArray(data.features)) throw new Error("invalid");
        return data;
      } finally {
        clearTimeout(timer);
        signal.removeEventListener("abort", abortAttempt);
      }
    }

    async function load() {
      controller?.abort();
      const current = new AbortController();
      controller = current;
      setState((previous) => (previous.status === "error" ? { status: "loading", data: null } : previous));
      for (let index = 0; index <= delays.length; index += 1) {
        try {
          if (index > 0) await wait(delays[index - 1], current.signal);
          const data = await fetchOnce(current.signal);
          if (!cancelled) setState({ status: "ready", data });
          return;
        } catch {
          // Stop only when the page cancelled; a timed-out attempt falls through to the next retry.
          if (cancelled || current.signal.aborted) return;
        }
      }
      setState((previous) => (previous.status === "ready" ? previous : { status: "error", data: null }));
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
  }, [fetcher, delaysKey, attemptTimeoutMs, attempt]);

  return { ...state, retry };
}
