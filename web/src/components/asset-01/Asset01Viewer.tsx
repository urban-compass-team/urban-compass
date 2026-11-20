"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { MAX_FLOORS, MIN_FLOORS, getFloorConfiguration } from "@/lib/asset-01-runtime";

const Asset01Canvas = dynamic(
  () => import("./Asset01Canvas").then((module) => module.Asset01Canvas),
  {
    ssr: false,
    loading: () => <p className="grid h-full place-items-center text-sm text-ink-muted">Loading Asset 01…</p>,
  },
);

export function Asset01Viewer() {
  const [floorCount, setFloorCount] = useState(3);
  const configuration = getFloorConfiguration(floorCount);

  return (
    <main className="min-h-dvh bg-surface p-4 text-ink md:p-8">
      <section className="mx-auto grid max-w-6xl gap-4 md:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="min-h-[32rem] overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
          <Asset01Canvas floorCount={floorCount} />
        </div>

        <aside className="flex flex-col gap-5 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <header className="space-y-2">
            <span className="inline-flex rounded-full bg-brand-50 px-2.5 py-1 text-xs font-bold tracking-wide text-brand-800 ring-1 ring-brand-200">
              DEMO
            </span>
            <h1 className="text-xl font-bold text-brand-900">Asset 01 · Commercial Building</h1>
            <p className="text-sm leading-6 text-ink-muted">
              Interactive, illustrative massing only. It does not apply planning regulations.
            </p>
          </header>

          <label className="grid gap-2 text-sm font-semibold" htmlFor="floor-count">
            Floor count
            <select
              id="floor-count"
              data-testid="floor-count"
              value={floorCount}
              onChange={(event) => {
                const value = Number(event.target.value);
                if (Number.isInteger(value) && value >= MIN_FLOORS && value <= MAX_FLOORS) {
                  setFloorCount(value);
                }
              }}
              className="rounded-lg border border-line bg-surface px-3 py-2 text-base font-semibold outline-none focus:border-brand-700 focus:ring-2 focus:ring-brand-200"
            >
              {Array.from({ length: MAX_FLOORS - MIN_FLOORS + 1 }, (_, index) => {
                const floor = MIN_FLOORS + index;
                return (
                  <option key={floor} value={floor}>
                    {floor} floors
                  </option>
                );
              })}
            </select>
          </label>

          <dl className="grid gap-3 text-sm">
            <div className="rounded-lg bg-surface p-3">
              <dt className="text-ink-muted">Floor module spacing</dt>
              <dd className="mt-1 font-mono font-semibold">3.2 m</dd>
            </div>
            <div className="rounded-lg bg-surface p-3">
              <dt className="text-ink-muted">Roof underside</dt>
              <dd data-testid="roof-bottom" className="mt-1 font-mono font-semibold">
                {configuration.roofBottom.toFixed(1)} m
              </dd>
            </div>
          </dl>

          <p className="mt-auto text-xs leading-5 text-ink-muted">
            Drag to orbit · scroll or pinch to zoom. Floors are rebuilt from the GLB&apos;s reusable
            module slice; the model is never globally stretched.
          </p>
        </aside>
      </section>
    </main>
  );
}
