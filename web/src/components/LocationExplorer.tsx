"use client";

import { useState } from "react";
import { ar } from "@/content/ar";
import type { SelectedLocation } from "@/lib/coordinates";
import { LocationPanel } from "./LocationPanel";
import { LazyMapView } from "./map/LazyMapView";
import { StatusBadge } from "./StatusBadge";

function CompassMark() {
  return (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#183c32] text-[#f7f4e9] shadow-sm">
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 fill-none stroke-current">
        <circle cx="12" cy="12" r="8.25" strokeWidth="1.4" />
        <path d="m14.8 9.2-1.9 4.1-3.7 1.5 1.5-3.7 4.1-1.9Z" strokeWidth="1.5" />
        <path d="M12 2v2m0 16v2m10-10h-2M4 12H2" strokeWidth="1.2" />
      </svg>
    </span>
  );
}

function WorkspaceHeader() {
  return (
    <header className="relative z-20 flex min-h-[4.5rem] shrink-0 items-center justify-between gap-4 border-b border-[#e2e3dc] bg-[#fbfaf7] px-4 py-2.5 md:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <CompassMark />
        <div className="min-w-0">
          <p className="truncate text-base font-bold leading-6 text-[#183c32] md:text-[17px]">
            {ar.appName}
          </p>
          <p className="hidden text-[11px] font-medium tracking-[0.14em] text-[#818982] sm:block">
            URBAN COMPASS
          </p>
        </div>
      </div>

      <nav
        aria-label={ar.navigationLabel}
        className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 rounded-xl border border-[#e9e8e1] bg-white/80 p-1 lg:flex"
      >
        <span
          aria-current="page"
          className="rounded-lg bg-[#eaf1ec] px-4 py-2 text-sm font-semibold text-[#244d3d]"
        >
          {ar.mapTab}
        </span>
        <span aria-disabled="true" className="px-3 py-2 text-sm text-[#929892]">
          {ar.analysisTab}
        </span>
        <span aria-disabled="true" className="px-3 py-2 text-sm text-[#929892]">
          {ar.sourcesTab}
        </span>
      </nav>

      <div className="flex shrink-0 items-center gap-2">
        <span className="hidden text-xs text-[#747c76] sm:inline">{ar.workspaceTitle}</span>
        <StatusBadge tone="prototype">{ar.prototypeBadge}</StatusBadge>
      </div>
    </header>
  );
}

/**
 * Arabic-first map workspace. The map and coordinate selection stay active;
 * planning data and assistant features remain explicitly unavailable.
 */
export function LocationExplorer() {
  const [selected, setSelected] = useState<SelectedLocation | null>(null);

  return (
    <div className="flex h-dvh min-h-[560px] flex-col overflow-hidden bg-[#f0f1eb]">
      <WorkspaceHeader />

      <div className="flex min-h-0 flex-1 flex-col-reverse md:flex-row" dir="rtl">
        <div className="h-[min(42vh,24rem)] min-h-[230px] shrink-0 border-t border-[#e1e3dc] md:h-auto md:w-[25rem] md:border-e md:border-t-0">
          <LocationPanel location={selected} />
        </div>

        <main className="min-h-0 flex-1 p-2.5 md:p-4">
          <section className="relative size-full overflow-hidden rounded-2xl border border-[#dfe3dc] bg-[#e7ece7] shadow-[0_12px_36px_-30px_rgba(25,53,42,0.6)]">
            <LazyMapView selected={selected} onSelect={setSelected} />
            <div className="pointer-events-none absolute right-3 top-3 z-10 flex max-w-[calc(100%-1.5rem)] items-center gap-3 rounded-xl border border-white/80 bg-[#fbfaf7]/95 px-3.5 py-3 shadow-[0_8px_24px_-16px_rgba(28,48,37,0.6)] backdrop-blur-sm md:right-5 md:top-5 md:px-4">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#edf3ee] text-[#2b6149]">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="size-[18px] fill-none stroke-current"
                  strokeWidth="1.7"
                >
                  <path d="M12 21s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Z" />
                  <circle cx="12" cy="9" r="2.2" />
                </svg>
              </span>
              <div className="min-w-0">
                <h2 className="truncate text-sm font-bold text-[#263b31]">{ar.workspaceTitle}</h2>
                <p className="mt-0.5 truncate text-xs text-[#707971]">
                  {selected ? ar.mapOverlaySelected : ar.mapOverlayHint}
                </p>
              </div>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
