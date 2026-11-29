"use client";

import { arLayers } from "@/content/arLayers";
import type { AuthorityHit } from "@/lib/layers/model";

export type HoverState = { x: number; y: number; hits: AuthorityHit[] } | null;

/**
 * Follows the cursor over the map and names the authorities whose regions
 * cover that point. Purely presentational: the map decides what is under the
 * cursor. Kept inside the map's box so it never causes page scroll.
 */
export function AuthorityTooltip({ hover, width }: { hover: HoverState; width: number }) {
  if (!hover || hover.hits.length === 0) return null;
  // Flip to the cursor's left when close to the right edge.
  const flip = width > 0 && hover.x > width - 260;
  return (
    <div
      role="status"
      aria-live="polite"
      dir="rtl"
      className="pointer-events-none absolute z-10 max-w-64 rounded-lg bg-white/95 px-3 py-2 text-sm shadow-lg ring-1 ring-line"
      style={{
        top: Math.max(8, hover.y + 14),
        ...(flip ? { right: Math.max(8, width - hover.x + 14) } : { left: hover.x + 14 }),
      }}
    >
      <p className="mb-1 text-xs font-medium text-ink-muted">{arLayers.tooltipTitle}</p>
      <ul className="flex flex-col gap-1">
        {hover.hits.map((hit) => (
          <li key={hit.authorityId} className="flex flex-col">
            <span className="flex items-center gap-2 font-bold text-ink">
              <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: hit.color }} />
              {hit.nameAr}
            </span>
            {hit.regions.some(({ nameAr }) => nameAr) && (
              <span className="ps-4.5 text-xs text-ink-muted">{hit.regions.map(({ nameAr }) => nameAr).filter(Boolean).join("، ")}</span>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-1 text-[11px] leading-4 text-ink-muted">{arLayers.approximate}</p>
    </div>
  );
}
