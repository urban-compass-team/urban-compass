"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { ar } from "@/content/ar";
import { arEditor } from "@/content/arEditor";
import { arLayers, layersErrorMessage } from "@/content/arLayers";
import { approximateAreaM2 } from "@/lib/demoGeometry";
import type { Authority, AuthorityInput, Region } from "@/lib/layers/model";
import { createRegionIndex } from "@/lib/layers/spatial";
import type { AuthoritySuggestion } from "@/lib/layers/suggestions";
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
import { AuthorityTooltip, type HoverState } from "../map/AuthorityTooltip";
import EditorMap, { type EditorMapController, type EditorMode, type TraceImage } from "./EditorMap";
import { EditorSessionBox } from "./EditorSessionBox";
import { buttonClass, inputClass } from "./editorStyles";
import { createLayersClient, type LayersClient, type Result, type SessionInfo, type Storage } from "./layersClient";
import { LayersPanel } from "./LayersPanel";
import { draftToRegionInput, regionPatchFrom, regionToDraft, saveFingerprint } from "./regionDrafts";

export const STORAGE_KEY = "urban-compass.scope-editor.v1";
/** Which authority layer (and documents) each unsaved draft belongs to. */
export const LAYER_LINKS_KEY = "urban-compass.scope-editor.layer-links.v1";

type LayerLink = { authorityId: string; documentIds: string[] };
/** Server data the editor loads at start; each part loads (and can be retried) on its own. */
const SERVER_PARTS = ["session", "layers", "regions"] as const;
type ServerPart = (typeof SERVER_PARTS)[number];
type SavedRecord = { id: string; version: number; fingerprint: string };

function loadStoredDrafts(): { drafts: ScopeDraft[]; storageOk: boolean } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { drafts: [], storageOk: true };
    return { drafts: parseImport(JSON.parse(raw), () => crypto.randomUUID()).drafts, storageOk: true };
  } catch {
    return { drafts: [], storageOk: false };
  }
}

function loadLayerLinks(): Record<string, LayerLink> {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(LAYER_LINKS_KEY) ?? "{}") as Record<string, unknown>;
    return Object.fromEntries(Object.entries(parsed).filter(([, value]) => {
      const link = value as Partial<LayerLink> | null;
      return typeof link?.authorityId === "string" && Array.isArray(link.documentIds) && link.documentIds.every((id) => typeof id === "string");
    })) as Record<string, LayerLink>;
  } catch {
    return {};
  }
}

function formatArea(ring: Ring) {
  const m2 = approximateAreaM2(closeRing(ring));
  return m2 >= 1_000_000
    ? `≈ ${(m2 / 1_000_000).toLocaleString("ar-SA", { maximumFractionDigits: 1 })} كم²`
    : `≈ ${Math.round(m2).toLocaleString("ar-SA")} م²`;
}

/**
 * Internal tool: authority layers (team editors), plus drawing, tracing and
 * exporting approximate boundaries. Regions linked to a layer are saved to the
 * server; anything else stays a local draft that can be exported as GeoJSON.
 * `client` is for tests; the page uses the browser client.
 */
export default function ScopeEditor({ client: providedClient }: { client?: LayersClient } = {}) {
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

  // Authority layers (server).
  const client = useMemo(() => providedClient ?? createLayersClient(), [providedClient]);
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [layers, setLayers] = useState<Authority[]>([]);
  const [suggestions, setSuggestions] = useState<AuthoritySuggestion[]>([]);
  const [storage, setStorage] = useState<Storage | null>(null);
  const [loadFailed, setLoadFailed] = useState<readonly ServerPart[]>([]);
  const [retrying, setRetrying] = useState(false);
  const [activeLayerId, setActiveLayerId] = useState<string | null>(null);
  const [links, setLinks] = useState<Record<string, LayerLink>>(loadLayerLinks);
  const [saved, setSaved] = useState<Record<string, SavedRecord>>({});
  const [pendingRegions, setPendingRegions] = useState<Region[] | null>(null);
  const [mapReady, setMapReady] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [hover, setHover] = useState<{ state: HoverState; width: number }>({ state: null, width: 0 });
  const canEdit = Boolean(session?.editingEnabled && session.editor && storage && storage !== "unconfigured");

  useEffect(() => {
    imageRef.current = image;
  }, [image]);

  const drafts: ScopeDraft[] = Object.keys(rings)
    .filter((id) => properties[id])
    .map((id) => ({ id, ring: rings[id], properties: properties[id] }));

  // Keep a browser copy of UNSAVED drafts; saved regions come from the server.
  useEffect(() => {
    try {
      const unsaved = drafts.filter(({ id }) => !saved[id]);
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(toExportCollection(unsaved, new Date().toISOString())));
      window.localStorage.setItem(LAYER_LINKS_KEY, JSON.stringify(
        Object.fromEntries(unsaved.filter(({ id }) => links[id]).map(({ id }) => [id, links[id]]))));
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

  function markLoaded(part: ServerPart, ok: boolean) {
    setLoadFailed((previous) => {
      const others = previous.filter((value) => value !== part);
      return ok ? (others.length === previous.length ? previous : others) : [...others, part];
    });
  }

  function applySession(result: Result<SessionInfo>) {
    if (result.ok) setSession(result.data);
    markLoaded("session", result.ok);
  }

  function applyLayers(result: Awaited<ReturnType<LayersClient["layers"]>>) {
    markLoaded("layers", result.ok);
    if (!result.ok) return;
    setLayers(result.data.authorities);
    setSuggestions(result.data.suggestions);
    setStorage(result.data.storage);
    setActiveLayerId((current) => current ?? result.data.authorities[0]?.id ?? null);
  }

  function applyRegions(result: Result<Region[]>) {
    markLoaded("regions", result.ok);
    if (result.ok) setPendingRegions(result.data);
  }

  const loadSession = () => client.session().then(applySession);
  const loadLayers = () => client.layers().then(applyLayers);
  const loadRegions = () => client.regions().then(applyRegions);
  const loaders: Record<ServerPart, () => Promise<void>> = { session: loadSession, layers: loadLayers, regions: loadRegions };

  async function retryLoad() {
    setRetrying(true);
    await Promise.all(loadFailed.map((part) => loaders[part]()));
    setRetrying(false);
  }

  // First load. Each part loads on its own, so one slow or failing request (GET /api/regions
  // hung on 30 Nov 2026) cannot hide the sign-in box or the layers.
  useEffect(() => {
    let cancelled = false;
    const whileMounted = <T,>(apply: (result: T) => void) => (result: T) => {
      if (!cancelled) apply(result);
    };
    void client.session().then(whileMounted(applySession));
    void client.layers().then(whileMounted(applyLayers));
    void client.regions().then(whileMounted(applyRegions));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per client; the handlers use only state setters
  }, [client]);

  // Put saved regions on the map once both the map and the regions are ready.
  useEffect(() => {
    const controller = controllerRef.current;
    if (!mapReady || !pendingRegions || !controller) return;
    const byId = new Map(layers.map((layer) => [layer.id, layer]));
    const loaded = pendingRegions.map((region) => ({ region, draft: regionToDraft(region, byId.get(region.authorityId)) }));
    for (const { draft } of loaded) controller.remove(draft.id); // a stale local copy of a saved region
    setProperties((previous) => ({ ...previous, ...Object.fromEntries(loaded.map(({ draft }) => [draft.id, draft.properties])) }));
    setLinks((previous) => ({
      ...previous,
      ...Object.fromEntries(loaded.map(({ region }) => [region.id, { authorityId: region.authorityId, documentIds: region.documentIds }])),
    }));
    setSaved((previous) => ({
      ...previous,
      ...Object.fromEntries(loaded.map(({ region, draft }) => [region.id, {
        id: region.id,
        version: region.version,
        fingerprint: saveFingerprint(draftToRegionInput(draft, region.authorityId, region.documentIds)),
      }])),
    }));
    const rejected = controller.addDrafts(loaded.map(({ draft }) => draft));
    if (rejected.length > 0) setNotes([arEditor.transfer.rejected(rejected.length)]);
    setPendingRegions(null);
  }, [mapReady, pendingRegions, layers]);

  function handleGeometry(next: { id: string; ring: Ring }[], finishedId?: string) {
    const active = layers.find(({ id }) => id === activeLayerId);
    setRings(Object.fromEntries(next.map(({ id, ring }) => [id, ring])));
    setProperties((previous) => {
      const updated: Record<string, ScopeProperties> = {};
      let count = Object.keys(previous).length;
      for (const { id } of next) {
        if (previous[id]) updated[id] = previous[id];
        else {
          count += 1;
          const traced = Boolean(imageRef.current?.visible);
          const defaults = defaultScopeProperties(count, traced ? "traced-from-image" : "drawn-on-basemap");
          updated[id] = active ? { ...defaults, authority: active.nameAr, color: active.color } : defaults;
        }
      }
      return updated;
    });
    if (finishedId && active) {
      setLinks((previous) => (previous[finishedId] ? previous : { ...previous, [finishedId]: { authorityId: active.id, documentIds: [] } }));
    }
    if (finishedId) setSelectedId(finishedId);
  }

  function updateField<K extends keyof ScopeProperties>(id: string, key: K, value: ScopeProperties[K]) {
    setProperties((previous) => (previous[id] ? { ...previous, [id]: { ...previous[id], [key]: value } } : previous));
  }

  function assignLayer(id: string, authorityId: string) {
    const layer = layers.find((candidate) => candidate.id === authorityId);
    setLinks((previous) => {
      const next = { ...previous };
      if (layer) next[id] = { authorityId, documentIds: [] };
      else delete next[id];
      return next;
    });
    if (layer) {
      updateField(id, "authority", layer.nameAr);
      updateField(id, "color", layer.color);
    }
  }

  function toggleDocument(id: string, documentId: string, on: boolean) {
    setLinks((previous) => {
      const link = previous[id];
      if (!link) return previous;
      const documentIds = on ? [...new Set([...link.documentIds, documentId])] : link.documentIds.filter((value) => value !== documentId);
      return { ...previous, [id]: { ...link, documentIds } };
    });
  }

  function selectScope(id: string) {
    setSelectedId(id);
    setPendingDelete(null);
    setMode("edit");
    controllerRef.current?.select(id);
    controllerRef.current?.fitTo(id);
  }

  async function deleteScope(id: string) {
    if (pendingDelete !== id) {
      setPendingDelete(id);
      return;
    }
    const record = saved[id];
    if (record) {
      if (!canEdit) {
        setNotes([arLayers.panel.readOnly]);
        return;
      }
      const result = await client.deleteRegion(record.id);
      if (!result.ok && result.code !== "not_found") {
        setNotes([layersErrorMessage(result.code)]);
        if (result.code === "unauthorized") void loadSession();
        return;
      }
      setSaved((previous) => {
        const next = { ...previous };
        delete next[id];
        return next;
      });
      void loadLayers();
    }
    controllerRef.current?.remove(id);
    setPendingDelete(null);
    if (selectedId === id) setSelectedId(null);
  }

  async function saveScope(draft: ScopeDraft) {
    const link = links[draft.id];
    if (!link) {
      setNotes([arLayers.region.needsLayer]);
      return;
    }
    const input = draftToRegionInput(draft, link.authorityId, link.documentIds);
    const record = saved[draft.id];
    setSavingId(draft.id);
    const result = record ? await client.updateRegion(record.id, regionPatchFrom(input, record.version)) : await client.createRegion(input);
    setSavingId(null);
    if (!result.ok) {
      setNotes([layersErrorMessage(result.code)]);
      if (result.code === "unauthorized") void loadSession();
      return;
    }
    setSaved((previous) => ({ ...previous, [draft.id]: { id: result.data.id, version: result.data.version, fingerprint: saveFingerprint(input) } }));
    setNotes([]);
    void loadLayers();
  }

  async function createLayer(input: AuthorityInput): Promise<string | null> {
    const result = await client.createLayer(input);
    if (!result.ok) {
      if (result.code === "unauthorized") void loadSession();
      return layersErrorMessage(result.code);
    }
    setLayers((previous) => [...previous, result.data]);
    setActiveLayerId(result.data.id);
    return null;
  }

  async function addDocument(authorityId: string, input: { titleAr: string; url: string }): Promise<string | null> {
    const result = await client.addDocument(authorityId, input);
    if (!result.ok) return layersErrorMessage(result.code);
    setLayers((previous) => previous.map((layer) =>
      layer.id === authorityId ? { ...layer, documents: [...layer.documents, result.data] } : layer));
    return null;
  }

  async function signIn(name: string, passcode: string): Promise<string | null> {
    const result = await client.signIn(name, passcode);
    if (!result.ok) return layersErrorMessage(result.code);
    await loadSession();
    return null;
  }

  async function signOut() {
    await client.signOut();
    await loadSession();
  }

  // Hover: which authority layers cover the pointer, from the drafts linked to a layer.
  const hoverIndex = useMemo(() => {
    const linked = Object.keys(rings).filter((id) => links[id] && properties[id]).map((id) => ({
      id,
      authorityId: links[id].authorityId,
      nameAr: properties[id].nameAr,
      geometry: { type: "Polygon" as const, coordinates: [closeRing(rings[id])] },
    })) as unknown as Region[];
    return createRegionIndex(linked, layers);
  }, [rings, links, properties, layers]);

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
  const selectedLink = selected ? links[selected.id] : undefined;
  const selectedLayer = selectedLink ? layers.find(({ id }) => id === selectedLink.authorityId) : undefined;
  const selectedRecord = selected ? saved[selected.id] : undefined;
  const selectedDirty = Boolean(selected && selectedLink &&
    (!selectedRecord || selectedRecord.fingerprint !== saveFingerprint(draftToRegionInput(selected, selectedLink.authorityId, selectedLink.documentIds))));

  const isSaved = (draft: ScopeDraft) => {
    const record = saved[draft.id];
    const link = links[draft.id];
    return Boolean(record && link && record.fingerprint === saveFingerprint(draftToRegionInput(draft, link.authorityId, link.documentIds)));
  };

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
          onReady={() => setMapReady(true)}
          onPointer={(pointer) => {
            const hits = pointer ? hoverIndex.at(pointer.lngLat) : [];
            setHover(pointer && hits.length > 0 ? { state: { x: pointer.x, y: pointer.y, hits }, width: pointer.width } : { state: null, width: 0 });
          }}
        />
        {mode === "browse" && <AuthorityTooltip hover={hover.state} width={hover.width} />}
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
          {mode === "draw" && canEdit && !activeLayerId ? arLayers.panel.noActive : arEditor.hints[mode]}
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

        {loadFailed.length > 0 && (
          <div role="alert" className="flex flex-col gap-2 rounded-lg bg-warning-50 px-3 py-2 text-sm leading-6 text-warning-900 ring-1 ring-warning-600/40">
            {SERVER_PARTS.filter((part) => loadFailed.includes(part)).map((part) => <p key={part}>{arLayers.load[part]}</p>)}
            <button type="button" onClick={retryLoad} disabled={retrying}
              className={`${buttonClass} w-fit bg-white px-2 py-1 text-ink ring-1 ring-line hover:bg-surface`}>
              {retrying ? arLayers.load.retrying : arLayers.load.retry}
            </button>
          </div>
        )}

        <EditorSessionBox session={session} onSignIn={signIn} onSignOut={signOut} />

        <LayersPanel
          layers={layers}
          suggestions={suggestions}
          storage={storage}
          canEdit={canEdit}
          activeId={activeLayerId}
          onActivate={setActiveLayerId}
          onCreate={createLayer}
          onAddDocument={addDocument}
        />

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
            {drafts.map((draft) => (
              <li key={draft.id}>
                <button
                  type="button"
                  onClick={() => selectScope(draft.id)}
                  aria-current={draft.id === selectedId}
                  className={`flex w-full items-center gap-2 rounded-lg px-3 py-2 text-start text-sm ring-1 ${
                    draft.id === selectedId ? "bg-white ring-brand-700" : "bg-white/60 ring-line hover:bg-white"
                  }`}
                >
                  <span aria-hidden="true" className="size-3 shrink-0 rounded-full" style={{ backgroundColor: draft.properties.color }} />
                  <span className="flex-1 truncate font-medium text-ink">{draft.properties.nameAr}</span>
                  {links[draft.id] && (
                    <span className={`shrink-0 text-[11px] ${isSaved(draft) ? "text-brand-800" : "text-warning-900"}`}>
                      {isSaved(draft) ? arLayers.region.saved : arLayers.region.unsaved}
                    </span>
                  )}
                  <span className="shrink-0 text-xs text-ink-muted">{formatArea(draft.ring)}</span>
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
              {arLayers.region.layer}
              <select
                className={inputClass}
                value={selectedLink?.authorityId ?? ""}
                disabled={Boolean(selectedRecord)}
                onChange={(event) => assignLayer(selected.id, event.target.value)}
              >
                <option value="">—</option>
                {layers.map((layer) => <option key={layer.id} value={layer.id}>{layer.nameAr}</option>)}
              </select>
            </label>

            {selectedLayer && (
              <fieldset className="flex flex-col gap-1">
                <legend className="text-sm text-ink">{arLayers.region.documents}</legend>
                {selectedLayer.documents.length === 0 && <p className="text-xs text-ink-muted">{arLayers.panel.noDocuments}</p>}
                {selectedLayer.documents.map((document) => (
                  <label key={document.id} className="flex items-start gap-2 text-sm text-ink">
                    <input
                      type="checkbox"
                      className="mt-1"
                      checked={selectedLink?.documentIds.includes(document.id) ?? false}
                      onChange={(event) => toggleDocument(selected.id, document.id, event.target.checked)}
                    />
                    {document.titleAr}
                  </label>
                ))}
              </fieldset>
            )}

            <label className="flex flex-col gap-1 text-sm text-ink">
              {arEditor.fields.nameAr}
              <input className={inputClass} value={selected.properties.nameAr} maxLength={120}
                onChange={(event) => updateField(selected.id, "nameAr", event.target.value)} />
            </label>
            {!selectedLayer && (
              <label className="flex flex-col gap-1 text-sm text-ink">
                {arEditor.fields.authority}
                <input className={inputClass} value={selected.properties.authority} maxLength={120}
                  onChange={(event) => updateField(selected.id, "authority", event.target.value)} />
              </label>
            )}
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
            {!selectedLayer && (
              <label className="flex items-center gap-2 text-sm text-ink">
                {arEditor.fields.color}
                <input type="color" value={selected.properties.color}
                  onChange={(event) => updateField(selected.id, "color", event.target.value)} />
              </label>
            )}

            {selectedLink && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={!canEdit || !selectedDirty || urlInvalid || savingId === selected.id}
                  onClick={() => void saveScope(selected)}
                  className={`${buttonClass} bg-brand-700 text-white hover:bg-brand-800`}
                >
                  {savingId === selected.id ? arLayers.region.saving : selectedRecord ? arLayers.region.update : arLayers.region.save}
                </button>
                <span className={`text-xs ${selectedDirty ? "text-warning-900" : "text-brand-800"}`}>
                  {selectedDirty ? arLayers.region.unsaved : arLayers.region.saved}
                </span>
                {!canEdit && <span className="w-full text-xs text-ink-muted">{arLayers.panel.readOnly}</span>}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => controllerRef.current?.fitTo(selected.id)}
                className={`${buttonClass} bg-surface text-ink ring-1 ring-line`}>
                {arEditor.actions.zoomTo}
              </button>
              <button type="button" onClick={() => void deleteScope(selected.id)}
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
