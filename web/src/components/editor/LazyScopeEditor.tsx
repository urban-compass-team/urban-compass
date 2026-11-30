"use client";

import dynamic from "next/dynamic";
import { ar } from "@/content/ar";

/** The editor uses MapLibre, WebGL and localStorage, so it only renders in the browser. */
export const LazyScopeEditor = dynamic(() => import("./ScopeEditor"), {
  ssr: false,
  loading: () => (
    <div className="grid h-[calc(100dvh-3.5rem)] place-items-center bg-surface">
      <p className="text-sm font-medium text-ink-muted">{ar.mapLoading}</p>
    </div>
  ),
});
