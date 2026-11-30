"use client";

import { useEffect, useRef, useState } from "react";
import { ar } from "@/content/ar";
import manifest from "../../../public/assets/reference-building/manifest.json";
import type { ReferenceViewer } from "./referenceBuildingViewer";
import { StatusChip } from "./StatusChip";

export function ReferenceBuildingModal({ onClose }: { onClose: () => void }) {
  const container = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const viewer = useRef<ReferenceViewer | null>(null);
  const latestFloorCount = useRef(manifest.default_total_floors);
  const [floors, setFloors] = useState(manifest.default_total_floors);
  const [draft, setDraft] = useState(String(manifest.default_total_floors));
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [attempt, setAttempt] = useState(0);
  const valid = draft !== "" && Number.isInteger(Number(draft)) && Number(draft) >= manifest.min_total_floors && Number(draft) <= manifest.max_total_floors;

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    close.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key !== "Tab") return;
      const items = Array.from(dialog.current?.querySelectorAll<HTMLInputElement | HTMLButtonElement>("button, input") ?? [])
        .filter(element => !element.disabled);
      const first = items[0], last = items[items.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener("keydown", onKey, true);
    return () => { document.removeEventListener("keydown", onKey, true); previous?.focus(); };
  }, [onClose]);

  useEffect(() => {
    const target = container.current;
    if (!target) return;
    const abort = new AbortController();
    let active = true;
    import("./referenceBuildingViewer").then(({ createReferenceViewer }) => createReferenceViewer(target, abort.signal))
      .then(controller => {
        if (!active) { controller.dispose(); return; }
        viewer.current = controller;
        controller.setFloorCount(latestFloorCount.current);
        setState("ready");
      }).catch(() => { if (active) setState("error"); });
    return () => { active = false; abort.abort(); viewer.current?.dispose(); viewer.current = null; };
  }, [attempt]);

  useEffect(() => {
    latestFloorCount.current = floors;
    viewer.current?.setFloorCount(floors);
  }, [floors]);

  function change(value: string) {
    setDraft(value);
    const count = Number(value);
    if (value !== "" && Number.isInteger(count) && count >= manifest.min_total_floors && count <= manifest.max_total_floors) setFloors(count);
  }
  const roof = manifest.ground_height_m + (floors - 1) * manifest.floor_height_m;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-3" onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div ref={dialog} role="dialog" aria-modal="true" aria-labelledby="reference-title" className="flex max-h-full w-full max-w-3xl flex-col gap-3 overflow-y-auto rounded-xl bg-surface p-4 shadow-xl ring-1 ring-line">
        <header className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2"><h2 id="reference-title" className="text-base font-bold text-ink">{ar.referenceBuilding.title}</h2><StatusChip status="demo" /></div>
          <button ref={close} type="button" onClick={onClose} className="rounded-lg bg-white px-3 py-2 text-sm ring-1 ring-line">{ar.demo.villaModalClose}</button>
        </header>
        <div ref={container} data-testid="reference-building-canvas" data-floors={floors} className="relative h-[45dvh] min-h-48 w-full shrink-0 overflow-hidden rounded-lg bg-[#eef2f0] ring-1 ring-line">
          {state === "loading" && <p role="status" className="absolute inset-0 grid place-items-center p-5 text-sm">{ar.referenceBuilding.loading}</p>}
          {state === "error" && <div role="alert" className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-5 text-center text-sm"><p>{ar.referenceBuilding.error}</p><button type="button" className="rounded-lg bg-brand-700 px-4 py-2 text-white" onClick={() => { setState("loading"); setAttempt(n => n + 1); }}>{ar.referenceBuilding.retry}</button></div>}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <label htmlFor="reference-floors" className="text-sm font-medium">{ar.referenceBuilding.floors}</label>
          <input id="reference-floors" type="number" min={manifest.min_total_floors} max={manifest.max_total_floors} step={1} value={draft} disabled={state !== "ready"} aria-invalid={!valid} aria-describedby="reference-floor-help" onChange={event => change(event.target.value)} onBlur={() => setDraft(String(floors))} className="w-20 rounded-lg bg-white px-3 py-2 text-center ring-1 ring-line" />
          <input aria-label={ar.referenceBuilding.slider} type="range" min={manifest.min_total_floors} max={manifest.max_total_floors} step={1} value={floors} disabled={state !== "ready"} onChange={event => change(event.target.value)} className="w-32 flex-1 accent-brand-700" />
          <button type="button" disabled={state !== "ready"} onClick={() => viewer.current?.fit()} className="rounded-lg bg-brand-700 px-3 py-2 text-sm text-white disabled:opacity-50">{ar.referenceBuilding.fit}</button>
        </div>
        <p id="reference-floor-help" className="text-xs text-ink-muted">{ar.referenceBuilding.floorHelp} <span data-testid="reference-roof-height">{ar.referenceBuilding.roof}: {roof.toFixed(1)} م</span></p>
        <p className="text-xs text-ink-muted">{ar.demo.villaModalHint}</p>
        <p role="note" className="rounded-lg bg-violet-50 p-2 text-xs leading-5 text-violet-900 ring-1 ring-violet-200">{ar.referenceBuilding.note}</p>
      </div>
    </div>
  );
}
