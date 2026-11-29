"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ar } from "@/content/ar";
import { arLayers } from "@/content/arLayers";

/** Response of GET /api/requirements-at (see src/server/layers/api.ts). */
export type RequirementsAtPoint = {
  storage: string;
  point: { lon: number; lat: number };
  note: string;
  authorities: {
    authorityId: string;
    nameAr: string;
    color: string;
    regions: {
      id: string;
      nameAr: string;
      status: string;
      documents: {
        id: string;
        titleAr: string;
        url: string;
        edition: string;
        registerId: string | null;
        requirementSet: { id: string; code: string; variant: string | null; counts: { requirements: number } } | null;
      }[];
    }[];
  }[];
};

export type RequirementsState = { status: "idle" | "loading" | "error"; data: null } | { status: "ready"; data: RequirementsAtPoint };

/** Fetches what applies at the clicked point; skipped while there are no regions on the map. */
export function useRequirementsAt(point: { lon: number; lat: number } | null, enabled: boolean, fetcher: typeof fetch = fetch): RequirementsState {
  const key = point && enabled ? `lon=${point.lon}&lat=${point.lat}` : null;
  const [result, setResult] = useState<{ key: string; state: RequirementsState } | null>(null);
  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();
    fetcher(`/api/requirements-at?${key}`, { signal: controller.signal, cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(String(response.status));
        setResult({ key, state: { status: "ready", data: (await response.json()) as RequirementsAtPoint } });
      })
      .catch((error: Error) => {
        if (error.name !== "AbortError") setResult({ key, state: { status: "error", data: null } });
      });
    return () => controller.abort();
  }, [key, fetcher]);
  if (!key) return { status: "idle", data: null };
  return result?.key === key ? result.state : { status: "loading", data: null };
}

/** "What applies here": authorities → regions → documents → requirement sets, all labelled candidate. */
export function RequirementsAtPointCard({ state, onClose }: { state: RequirementsState; onClose: () => void }) {
  if (state.status === "idle") return null;
  return (
    <section
      aria-labelledby="requirements-at-title"
      dir="rtl"
      className="pointer-events-auto absolute start-3 top-3 z-10 flex max-h-[70%] w-[min(22rem,calc(100%-1.5rem))] flex-col gap-2 overflow-y-auto rounded-xl bg-white/95 p-3 text-sm shadow-lg ring-1 ring-line"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id="requirements-at-title" className="font-bold text-ink">{arLayers.atPoint.title}</h2>
        <button type="button" onClick={onClose} aria-label={arLayers.atPoint.close} className="rounded px-2 text-lg leading-none text-ink-muted hover:bg-surface">×</button>
      </div>
      {state.status === "loading" && <p className="text-ink-muted">{arLayers.atPoint.loading}</p>}
      {state.status === "error" && <p role="alert" className="text-warning-900">{arLayers.atPoint.error}</p>}
      {state.status === "ready" && (
        <>
          {state.data.authorities.length === 0 && <p className="text-ink-muted">{arLayers.atPoint.none}</p>}
          {state.data.authorities.map((authority) => (
            <div key={authority.authorityId} className="flex flex-col gap-1">
              <p className="flex items-center gap-2 font-bold text-ink">
                <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: authority.color }} />
                {authority.nameAr}
              </p>
              {authority.regions.map((region) => (
                <div key={region.id} className="flex flex-col gap-1 ps-4">
                  <p className="text-xs text-ink-muted">
                    {region.nameAr} · {(ar.statuses as Record<string, string>)[region.status] ?? region.status} · {arLayers.approximateShort}
                  </p>
                  {region.documents.length === 0 && <p className="text-xs text-ink-muted">{arLayers.atPoint.noDocuments}</p>}
                  <ul className="flex flex-col gap-1">
                    {region.documents.map((document) => (
                      <li key={document.id} className="rounded-lg bg-surface px-2 py-1.5">
                        <p className="text-ink">
                          {document.requirementSet && (
                            <span className="me-1 rounded bg-brand-50 px-1.5 py-0.5 text-xs font-bold text-brand-800">{document.requirementSet.code}</span>
                          )}
                          {document.titleAr}
                        </p>
                        {document.requirementSet ? (
                          <Link href={`/requirements/${document.requirementSet.id}`} className="text-xs text-brand-700 underline">
                            {arLayers.atPoint.viewRequirements(document.requirementSet.counts.requirements)}
                          </Link>
                        ) : document.url ? (
                          <a href={document.url} target="_blank" rel="noreferrer noopener" className="text-xs text-brand-700 underline">
                            {arLayers.atPoint.openSource}
                          </a>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ))}
          <p className="text-[11px] leading-4 text-ink-muted">{state.data.note}</p>
        </>
      )}
    </section>
  );
}
