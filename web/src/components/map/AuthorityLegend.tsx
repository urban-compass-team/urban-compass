"use client";

import { useState } from "react";
import { arLayers } from "@/content/arLayers";

type LegendAuthority = { id: string; nameAr: string; color: string; regionCount: number };

/** Shown in the legend's place when the authority layers could not be loaded. */
export function AuthorityLayersError({ onRetry }: { onRetry: () => void }) {
  return (
    <div
      dir="rtl"
      role="alert"
      className="pointer-events-auto absolute bottom-10 end-3 z-10 flex max-w-72 items-center gap-3 rounded-xl bg-warning-50 px-3 py-2 text-sm text-warning-900 shadow ring-1 ring-warning-600/40"
    >
      <span className="flex-1">{arLayers.loadFailed}</span>
      <button
        type="button"
        onClick={onRetry}
        className="shrink-0 rounded-lg bg-brand-700 px-3 py-1 text-xs font-bold text-white hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
      >
        {arLayers.retry}
      </button>
    </div>
  );
}

/** Collapsible list of authority layers over the map. Hidden while there are none. */
export function AuthorityLegend({ authorities }: { authorities: readonly LegendAuthority[] }) {
  const [open, setOpen] = useState(false);
  const shown = authorities.filter(({ regionCount }) => regionCount > 0);
  if (shown.length === 0) return null;
  return (
    <div dir="rtl" className="pointer-events-auto absolute bottom-10 end-3 z-10 max-w-72 rounded-xl bg-white/95 text-sm shadow ring-1 ring-line">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 font-bold text-ink focus-visible:outline-2 focus-visible:outline-brand-700"
      >
        <span aria-hidden="true" className="flex -space-x-1">
          {shown.slice(0, 4).map(({ id, color }) => (
            <span key={id} className="size-3 rounded-full ring-2 ring-white" style={{ backgroundColor: color }} />
          ))}
        </span>
        {arLayers.legendToggle(shown.length)}
      </button>
      {open && (
        <div className="flex flex-col gap-1 border-t border-line px-3 py-2">
          <ul className="flex flex-col gap-1">
            {shown.map(({ id, nameAr, color, regionCount }) => (
              <li key={id} className="flex items-center gap-2">
                <span aria-hidden="true" className="size-3 shrink-0 rounded-full" style={{ backgroundColor: color }} />
                <span className="flex-1 text-ink">{nameAr}</span>
                <span className="shrink-0 text-xs text-ink-muted">{arLayers.regionCount(regionCount)}</span>
              </li>
            ))}
          </ul>
          <p className="text-[11px] leading-4 text-ink-muted">{arLayers.approximate}</p>
        </div>
      )}
    </div>
  );
}
