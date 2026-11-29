"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { ar } from "@/content/ar";
import { arEditor } from "@/content/arEditor";
import { approximateAreaM2 } from "@/lib/demoGeometry";
import {
  closeRing,
  defaultScopeProperties,
  parseImport,
  rotateCorners,
  SCOPE_KINDS,
  SCOPE_METHODS,
  SCOPE_STATUSES,
  scopePropertiesSchema,
  toExportCollection,
  type Position,
  type Ring,
  type ScopeDraft,
  type ScopeProperties,
} from "@/lib/scopes/scopeDraft";
import EditorMap, { type EditorMapController, type EditorMode, type TraceImage } from "./EditorMap";

export const STORAGE_KEY = "urban-compass.scope-editor.v1";

function loadStoredDrafts(): { drafts: ScopeDraft[]; storageOk: boolean } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { drafts: [], storageOk: true };
    return { drafts: parseImport(JSON.parse(raw), () => crypto.randomUUID()).drafts, storageOk: true };
  } catch {
    return { drafts: [], storageOk: false };
  }
}

function formatArea(ring: Ring) {
  const m2 = approximateAreaM2(closeRing(ring));
  return m2 >= 1_000_000
    ? `≈ ${(m2 / 1_000_000).toLocaleString("ar-SA", { maximumFractionDigits: 1 })} كم²`
    : `≈ ${Math.round(m2).toLocaleString("ar-SA")} م²`;
}

const inputClass =
  "w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-brand-700";
const buttonClass =
  "rounded-lg px-3 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-40";

/** Internal tool: draw, trace and export approximate scope boundaries. */
export default function ScopeEditor() {
  const [initial] = useState(loadStoredDrafts);
  const [rings, setRings] = useState<Record<string, Ring>>(() =>
    Object.fromEntries(initial.drafts.map(({ id, ring }) => [id, ring])));
  const [properties, setProperties] = useState<Record<string, ScopeProperties>>(() =>
    Object.fromEntries(initial.drafts.map(({ id, properties: value }) => [id, value])));
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [mode, setMode] = useState<EditorMode>("browse");
  const [image, setImage] = useState<TraceImage | null>(null);
  const [notes, setNotes] = useState<string[]>(initial.storageOk ? [] : [arEditor.storageUnavailable]);
  const controllerRef = useRef<EditorMapController | null>(null);
  const imageRef = useRef<TraceImage | null>(null);

  useEffect(() => {
    imageRef.current = image;
  }, [image]);

  const drafts: ScopeDraft[] = Object.keys(rings)
    .filter((id) => properties[id])
    .map((id) => ({ id, ring: rings[id], properties: properties[id] }));

  // Keep a browser draft; the export is the real deliverable.
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toExportCollection(drafts, new Date().toISOString())));
    } catch {
      // Storage can be unavailable (private mode); the notice is shown at load.
    }
  });

  // Push each scope's colour into the map styling.
  const colorSignature = drafts.map(({ id, properties: value }) => `${id}:${value.color}`).join("|");
  useEffect(() => {
    for (const { id, properties: value } of drafts) controllerRef.current?.setColor(id, value.color);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on the colour signature only
  }, [colorSignature]);

  function handleGeometry(next: { id: string; ring: Ring }[], finishedId?: string) {
    setRings(Object.fromEntries(next.map(({ id, ring }) => [id, ring])));
    setProperties((previous) => {
      const updated: Record<string, ScopeProperties> = {};
      let count = Object.keys(previous).length;
      for (const { id } of next) {
        if (previous[id]) updated[id] = previous[id];
        else {
          count += 1;
          const traced = Boolean(imageRef.current?.visible);
          updated[id] = defaultScopeProperties(count, traced ? "traced-from-image" : "drawn-on-basemap");
        }
      }
      return updated;
    });
    if (finishedId) setSelectedId(finishedId);
  }

  function updateField<K extends keyof ScopeProperties>(id: string, key: K, value: ScopeProperties[K]) {
    setProperties((previous) => (previous[id] ? { ...previous, [id]: { ...previous[id], [key]: value } } : previous));
  }

  function selectScope(id: string) {
    setSelectedId(id);
    setPendingDelete(null);
    setMode("edit");
    controllerRef.current?.select(id);
    controllerRef.current?.fitTo(id);
  }

  function deleteScope(id: string) {
    if (pendingDelete !== id) {
      setPendingDelete(id);
      return;
    }
    controllerRef.current?.remove(id);
    setPendingDelete(null);
    if (selectedId === id) setSelectedId(null);
  }

  function chooseImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    const url = URL.createObjectURL(file);
    const element = new Image();
    element.onload = () => {
      if (image) URL.revokeObjectURL(image.url);
      setImage({ url, width: element.naturalWidth, height: element.naturalHeight, corners: null, opacity: 0.6, visible: true });
      setMode("align");
    };
    element.onerror = () => URL.revokeObjectURL(url);
    element.src = url;
  }

  function removeImage() {
    if (image) URL.revokeObjectURL(image.url);
    setImage(null);
    if (mode === "align") setMode("browse");
  }

  function exportScopes() {
    const collection = toExportCollection(drafts, new Date().toISOString());
    const blob = new Blob([JSON.stringify(collection, null, 2)], { type: "application/geo+json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `urban-compass-scopes-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, "-")}.geojson`;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  async function importScopes(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    let json: unknown;
    try {
      json = JSON.parse(await file.text());
    } catch {
      setNotes([arEditor.transfer.importFailed]);
      return;
    }
    const result = parseImport(json, () => crypto.randomUUID());
    const fresh = result.drafts.filter(({ id }) => !rings[id]);
    setProperties((previous) => ({ ...previous, ...Object.fromEntries(fresh.map(({ id, properties: value }) => [id, value])) }));
    const rejected = controllerRef.current?.addDrafts(fresh) ?? [];
    const messages = [arEditor.transfer.imported(fresh.length - rejected.length), ...result.notes];
    if (rejected.length > 0) messages.push(arEditor.transfer.rejected(rejected.length));
    setNotes(messages);
  }

  const selected = selectedId ? drafts.find(({ id }) => id === selectedId) ?? null : null;
  const urlInvalid = selected ? !scopePropertiesSchema.shape.sourceUrl.safeParse(selected.properties.sourceUrl).success : false;

  return (
    <div className="fixed inset-0 flex flex-col bg-surface md:flex-row-reverse">
      <div className="relative h-[55dvh] md:h-full md:flex-1">
        <EditorMap
          mode={mode}
          initialDrafts={initial.drafts}
          image={image}
          controllerRef={controllerRef}
          onGeometry={handleGeometry}
          onSelect={(id) => {
            setSelectedId(id);
            setPendingDelete(null);
          }}
          onImageCorners={(corners: Position[]) => setImage((current) => (current ? { ...current, corners } : current))}
        />
        <div className="pointer-events-none absolute inset-x-3 top-3 flex justify-center">
          <div role="toolbar" aria-label={arEditor.title} className="pointer-events-auto flex flex-wrap gap-1 rounded-xl bg-white/95 p-1 shadow ring-1 ring-line">
            {(Object.keys(arEditor.modes) as EditorMode[]).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={mode === value}
                disabled={value === "align" && !image}
                onClick={() => setMode(value)}
                className={`${buttonClass} ${mode === value ? "bg-brand-700 text-white" : "text-ink hover:bg-surface"}`}
              >
                {arEditor.modes[value]}
              </button>
            ))}
          </div>
        </div>
        <p role="status" className="pointer-events-none absolute inset-x-3 bottom-8 mx-auto w-fit max-w-[90%] rounded-lg bg-ink/85 px-3 py-2 text-center text-xs leading-5 text-white">
          {arEditor.hints[mode]}
        </p>
      </div>

      <aside className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto border-line p-4 md:w-[380px] md:flex-none md:border-l">
        <header className="flex flex-col gap-2">
          <h1 className="text-xl font-bold text-ink">{arEditor.title}</h1>
          <p className="text-sm leading-6 text-ink-muted">{arEditor.subtitle}</p>
          <p className="rounded-lg bg-warning-50 px-3 py-2 text-xs leading-5 text-warning-900 ring-1 ring-warning-600/40">
            {arEditor.approximateNotice}
          </p>
        </header>

        <section aria-labelledby="image-title" className="flex flex-col gap-2 rounded-xl bg-white p-3 ring-1 ring-line">
          <h2 id="image-title" className="text-base font-bold text-ink">{arEditor.image.title}</h2>
          <p className="text-xs text-ink-muted">{arEditor.image.help}</p>
          <label className={`${buttonClass} w-fit cursor-pointer bg-surface text-ink ring-1 ring-line hover:bg-white`}>
            {arEditor.image.choose}
            <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="sr-only" onChange={chooseImage} />
          </label>
          {image && (
            <div className="flex flex-col gap-2">
              <label className="flex items-center gap-2 text-sm text-ink">
                {arEditor.image.opacity}
                <input
                  type="range"
                  min={0.1}
                  max={1}
                  step={0.05}
                  value={image.opacity}
                  onChange={(event) => setImage({ ...image, opacity: Number(event.target.value) })}
                  className="flex-1"
                />
              </label>
              <div className="flex flex-wrap items-center gap-1 text-sm text-ink">
                <span className="me-1">{arEditor.image.rotate}</span>
                {[-5, -1, 1, 5].map((degrees) => (
                  <button
                    key={degrees}
                    type="button"
                    aria-label={arEditor.image.rotateBy(degrees)}
                    disabled={!image.corners}
                    onClick={() =>
                      setImage((current) =>
                        current?.corners ? { ...current, corners: rotateCorners(current.corners, degrees) } : current)}
                    className={`${buttonClass} bg-surface px-2 py-1 text-ink ring-1 ring-line hover:bg-white`}
                  >
                    {degrees < 0 ? "↺" : "↻"} {Math.abs(degrees)}°
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={image.visible}
                  onChange={(event) => setImage({ ...image, visible: event.target.checked })}
                />
                {arEditor.image.show}
              </label>
              <button type="button" onClick={removeImage} className={`${buttonClass} w-fit text-warning-900 hover:bg-warning-50`}>
                {arEditor.image.remove}
              </button>
            </div>
          )}
        </section>

        <section aria-labelledby="scopes-title" className="flex flex-col gap-2">
          <h2 id="scopes-title" className="text-base font-bold text-ink">
            {arEditor.scopes.title} ({drafts.length})
          </h2>
          {drafts.length === 0 && <p className="text-sm text-ink-muted">{arEditor.scopes.empty}</p>}
          <ul className="flex flex-col gap-1">
            {drafts.map(({ id, ring, properties: value }) => (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => selectScope(id)}
                  aria-current={id === selectedId}
                  className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-start text-sm ring-1 ${
                    id === selectedId ? "bg-white ring-brand-700" : "bg-white/60 ring-line hover:bg-white"
                  }`}
                >
                  <span aria-hidden="true" className="size-3 shrink-0 rounded-full" style={{ backgroundColor: value.color }} />
                  <span className="flex-1 truncate font-medium text-ink">{value.nameAr}</span>
                  <span className="shrink-0 text-xs text-ink-muted">{formatArea(ring)}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        {selected && (
          <section aria-labelledby="scope-form-title" className="flex flex-col gap-3 rounded-xl bg-white p-3 ring-1 ring-line">
            <div className="flex items-center justify-between gap-2">
              <h2 id="scope-form-title" className="text-base font-bold text-ink">{selected.properties.nameAr}</h2>
              <span className="rounded-full bg-warning-50 px-2 py-0.5 text-xs font-medium text-warning-900 ring-1 ring-warning-600/40">
                {arEditor.scopes.approximate}
              </span>
            </div>
            <p className="text-xs text-ink-muted">{arEditor.scopes.area}: {formatArea(selected.ring)}</p>

            <label className="flex flex-col gap-1 text-sm text-ink">
              {arEditor.fields.nameAr}
              <input className={inputClass} value={selected.properties.nameAr} maxLength={120}
                onChange={(event) => updateField(selected.id, "nameAr", event.target.value)} />
            </label>
            <label className="flex flex-col gap-1 text-sm text-ink">
              {arEditor.fields.authority}
              <input className={inputClass} value={selected.properties.authority} maxLength={120}
                onChange={(event) => updateField(selected.id, "authority", event.target.value)} />
            </label>
            <label className="flex flex-col gap-1 text-sm text-ink">
              {arEditor.fields.kind}
              <select className={inputClass} value={selected.properties.kind}
                onChange={(event) => updateField(selected.id, "kind", event.target.value as ScopeProperties["kind"])}>
                {SCOPE_KINDS.map((value) => <option key={value} value={value}>{arEditor.kinds[value]}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm text-ink">
              {arEditor.fields.sourceTitle}
              <input className={inputClass} value={selected.properties.sourceTitle} maxLength={200}
                onChange={(event) => updateField(selected.id, "sourceTitle", event.target.value)} />
            </label>
            <label className="flex flex-col gap-1 text-sm text-ink">
              {arEditor.fields.sourceUrl}
              <input className={inputClass} dir="ltr" inputMode="url" value={selected.properties.sourceUrl} maxLength={500}
                aria-invalid={urlInvalid}
                onChange={(event) => updateField(selected.id, "sourceUrl", event.target.value)} />
              {urlInvalid && <span className="text-xs text-warning-900">{arEditor.fields.invalidUrl}</span>}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="flex flex-col gap-1 text-sm text-ink">
                {arEditor.fields.method}
                <select className={inputClass} value={selected.properties.method}
                  onChange={(event) => updateField(selected.id, "method", event.target.value as ScopeProperties["method"])}>
                  {SCOPE_METHODS.map((value) => <option key={value} value={value}>{arEditor.methods[value]}</option>)}
                </select>
              </label>
              <label className="flex flex-col gap-1 text-sm text-ink">
                {arEditor.fields.status}
                <select className={inputClass} value={selected.properties.status}
                  onChange={(event) => updateField(selected.id, "status", event.target.value as ScopeProperties["status"])}>
                  {SCOPE_STATUSES.map((value) => <option key={value} value={value}>{ar.statuses[value]}</option>)}
                </select>
              </label>
            </div>
            <label className="flex flex-col gap-1 text-sm text-ink">
              {arEditor.fields.accuracyNote}
              <textarea className={inputClass} rows={2} value={selected.properties.accuracyNote} maxLength={500}
                onChange={(event) => updateField(selected.id, "accuracyNote", event.target.value)} />
            </label>
            <label className="flex items-center gap-2 text-sm text-ink">
              {arEditor.fields.color}
              <input type="color" value={selected.properties.color}
                onChange={(event) => updateField(selected.id, "color", event.target.value)} />
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => controllerRef.current?.fitTo(selected.id)}
                className={`${buttonClass} bg-surface text-ink ring-1 ring-line`}>
                {arEditor.actions.zoomTo}
              </button>
              <button type="button" onClick={() => deleteScope(selected.id)}
                className={`${buttonClass} ${pendingDelete === selected.id ? "bg-warning-600 text-white" : "text-warning-900 ring-1 ring-warning-600/40"}`}>
                {pendingDelete === selected.id ? arEditor.actions.confirmDelete : arEditor.actions.delete}
              </button>
            </div>
          </section>
        )}

        <section aria-labelledby="transfer-title" className="flex flex-col gap-2 rounded-xl bg-white p-3 ring-1 ring-line">
          <h2 id="transfer-title" className="text-base font-bold text-ink">{arEditor.transfer.title}</h2>
          <p className="text-xs text-ink-muted">{arEditor.transfer.help}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={exportScopes} disabled={drafts.length === 0}
              className={`${buttonClass} bg-brand-700 text-white hover:bg-brand-800`}>
              {arEditor.actions.export}
            </button>
            <label className={`${buttonClass} cursor-pointer bg-surface text-ink ring-1 ring-line hover:bg-white`}>
              {arEditor.actions.import}
              <input type="file" accept=".geojson,.json,application/geo+json,application/json" className="sr-only" onChange={importScopes} />
            </label>
          </div>
          {notes.length > 0 && (
            <div role="status" className="flex flex-col gap-1 rounded-lg bg-surface p-2 text-xs leading-5 text-ink">
              {notes.map((note) => <p key={note}>{note}</p>)}
              <button type="button" onClick={() => setNotes([])} className="w-fit text-brand-700 underline">
                {arEditor.actions.clearNotes}
              </button>
            </div>
          )}
        </section>
      </aside>
    </div>
  );
}
