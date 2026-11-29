"use client";

import { useState, type FormEvent } from "react";
import { arLayers } from "@/content/arLayers";
import { documentInputSchema, type Authority, type AuthorityInput } from "@/lib/layers/model";
import type { AuthoritySuggestion } from "@/lib/layers/suggestions";
import type { Storage } from "./layersClient";
import { NewLayerForm } from "./NewLayerForm";
import { buttonClass, inputClass } from "./editorStyles";

type Props = {
  layers: readonly Authority[];
  suggestions: readonly AuthoritySuggestion[];
  storage: Storage | null;
  canEdit: boolean;
  activeId: string | null;
  onActivate: (id: string) => void;
  onCreate: (input: AuthorityInput) => Promise<string | null>;
  onAddDocument: (authorityId: string, input: { titleAr: string; url: string }) => Promise<string | null>;
  error: string | null;
};

function AddDocument({ onAdd }: { onAdd: (input: { titleAr: string; url: string }) => Promise<string | null> }) {
  const [titleAr, setTitleAr] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const urlInvalid = !documentInputSchema.shape.url.safeParse(url).success;
  async function submit(event: FormEvent) {
    event.preventDefault();
    const message = await onAdd({ titleAr: titleAr.trim(), url: url.trim() });
    if (message) setError(message);
    else {
      setTitleAr("");
      setUrl("");
      setError(null);
    }
  }
  return (
    <form onSubmit={submit} className="flex flex-col gap-1">
      <input className={inputClass} aria-label={arLayers.form.docTitle} placeholder={arLayers.form.docTitle} value={titleAr}
        maxLength={200} onChange={(event) => setTitleAr(event.target.value)} />
      <input className={inputClass} aria-label={arLayers.form.docUrl} placeholder={arLayers.form.docUrl} dir="ltr" inputMode="url"
        value={url} maxLength={500} aria-invalid={urlInvalid} onChange={(event) => setUrl(event.target.value)} />
      {error && <p role="alert" className="text-xs text-warning-900">{error}</p>}
      <button type="submit" disabled={!titleAr.trim() || urlInvalid} className={`${buttonClass} w-fit bg-surface px-2 py-1 text-ink ring-1 ring-line`}>
        {arLayers.panel.addDocument}
      </button>
    </form>
  );
}

/** One layer per authority: pick the active layer, see its documents, add new layers with +. */
export function LayersPanel({ layers, suggestions, storage, canEdit, activeId, onActivate, onCreate, onAddDocument, error }: Props) {
  const [adding, setAdding] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  return (
    <section aria-labelledby="layers-title" className="flex flex-col gap-2 rounded-xl bg-white p-3 ring-1 ring-line">
      <div className="flex items-center justify-between gap-2">
        <h2 id="layers-title" className="text-base font-bold text-ink">{arLayers.panel.title} ({layers.length})</h2>
        <button
          type="button"
          aria-label={arLayers.panel.addLabel}
          title={arLayers.panel.addLabel}
          disabled={!canEdit || adding}
          onClick={() => setAdding(true)}
          className={`${buttonClass} grid size-9 place-items-center bg-brand-700 p-0 text-xl leading-none text-white hover:bg-brand-800`}
        >
          +
        </button>
      </div>
      <p className="text-xs leading-5 text-ink-muted">{arLayers.panel.help}</p>
      {storage === "memory" && <p className="text-xs text-warning-900">{arLayers.storage.memory}</p>}
      {storage === "unconfigured" && <p className="text-xs text-warning-900">{arLayers.storage.unconfigured}</p>}
      {error && <p role="alert" className="text-xs text-warning-900">{error}</p>}

      {adding && (
        <NewLayerForm
          suggestions={suggestions}
          existing={layers}
          onCancel={() => setAdding(false)}
          onSubmit={async (input) => {
            const message = await onCreate(input);
            if (!message) setAdding(false);
            return message;
          }}
        />
      )}

      {layers.length === 0 && !adding && <p className="text-sm text-ink-muted">{arLayers.panel.empty}</p>}
      {layers.length > 0 && (
        <fieldset className="flex flex-col gap-1">
          <legend className="sr-only">{arLayers.panel.active}</legend>
          <p className="text-xs text-ink-muted">{activeId ? arLayers.panel.activeHint : arLayers.panel.noActive}</p>
          {layers.map((layer) => (
            <div key={layer.id} className={`rounded-lg ring-1 ${layer.id === activeId ? "bg-brand-50 ring-brand-700" : "ring-line"}`}>
              <div className="flex items-center gap-2 px-2 py-2">
                <input
                  type="radio"
                  name="active-layer"
                  id={`layer-${layer.id}`}
                  checked={layer.id === activeId}
                  onChange={() => onActivate(layer.id)}
                />
                <label htmlFor={`layer-${layer.id}`} className="flex flex-1 items-center gap-2 text-sm">
                  <span aria-hidden="true" className="size-3 shrink-0 rounded-full" style={{ backgroundColor: layer.color }} />
                  <span className="flex-1 font-medium text-ink">{layer.nameAr}</span>
                  <span className="shrink-0 text-xs text-ink-muted">{arLayers.regionCount(layer.regionCount)}</span>
                </label>
                <button
                  type="button"
                  aria-expanded={openId === layer.id}
                  onClick={() => setOpenId(openId === layer.id ? null : layer.id)}
                  className={`${buttonClass} px-2 py-1 text-xs text-brand-800`}
                >
                  {arLayers.documentCount(layer.documents.length)}
                </button>
              </div>
              {openId === layer.id && (
                <div className="flex flex-col gap-2 border-t border-line px-3 py-2">
                  {layer.documents.length === 0 && <p className="text-xs text-ink-muted">{arLayers.panel.noDocuments}</p>}
                  <ul className="flex flex-col gap-1 text-sm">
                    {layer.documents.map((document) => (
                      <li key={document.id}>
                        {document.url
                          ? <a href={document.url} target="_blank" rel="noreferrer noopener" className="text-brand-800 underline">{document.titleAr}</a>
                          : <span className="text-ink">{document.titleAr}</span>}
                        {document.edition && <span className="block text-xs text-ink-muted">{document.edition}</span>}
                      </li>
                    ))}
                  </ul>
                  {canEdit && <AddDocument onAdd={(input) => onAddDocument(layer.id, input)} />}
                </div>
              )}
            </div>
          ))}
        </fieldset>
      )}
    </section>
  );
}
