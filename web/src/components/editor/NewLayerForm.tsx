"use client";

import { useId, useState, type FormEvent } from "react";
import { ar } from "@/content/ar";
import { arLayers } from "@/content/arLayers";
import {
  authorityNameKey,
  documentInputSchema,
  EDITOR_STATUSES,
  nextLayerColor,
  type AuthorityInput,
  type DocumentInput,
  type EditorStatus,
} from "@/lib/layers/model";
import type { AuthoritySuggestion } from "@/lib/layers/suggestions";
import { buttonClass, inputClass } from "./editorStyles";

type ManualRow = { key: number; titleAr: string; url: string; edition: string; effectiveFrom: string; status: EditorStatus };

const emptyRow = (key: number): ManualRow => ({ key, titleAr: "", url: "", edition: "", effectiveFrom: "", status: "partial" });

type Props = {
  suggestions: readonly AuthoritySuggestion[];
  existing: readonly { nameAr: string; color: string }[];
  /** Resolves to an Arabic error message, or null when saved. */
  onSubmit: (input: AuthorityInput) => Promise<string | null>;
  onCancel: () => void;
};

/** The "+" flow: pick or type an authority, choose its documents, save the layer. */
export function NewLayerForm({ suggestions, existing, onSubmit, onCancel }: Props) {
  const ids = useId();
  const taken = new Set(existing.map(({ nameAr }) => authorityNameKey(nameAr)));
  const available = suggestions.filter(({ nameAr }) => !taken.has(authorityNameKey(nameAr)));
  const [nameAr, setNameAr] = useState("");
  const [color, setColor] = useState(() => nextLayerColor(existing.map(({ color: value }) => value)));
  const [unchecked, setUnchecked] = useState<Set<string>>(new Set());
  const [rows, setRows] = useState<ManualRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const match = available.find((suggestion) => authorityNameKey(suggestion.nameAr) === authorityNameKey(nameAr));
  const duplicate = nameAr.trim() !== "" && taken.has(authorityNameKey(nameAr));
  const badUrl = rows.some(({ url }) => !documentInputSchema.shape.url.safeParse(url).success);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!nameAr.trim() || duplicate || badUrl) return;
    const fromRegister: DocumentInput[] = (match?.documents ?? [])
      .filter(({ registerId }) => !registerId || !unchecked.has(registerId))
      // `requirementSet` is a display label only; the API takes the document fields.
      .map(({ titleAr, url, edition, effectiveFrom, registerId }) => ({
        titleAr, url, edition, effectiveFrom, registerId, status: "partial", note: "",
      }));
    const manual: DocumentInput[] = rows
      .filter(({ titleAr }) => titleAr.trim())
      .map(({ titleAr, url, edition, effectiveFrom, status }) => ({
        titleAr: titleAr.trim(), url: url.trim(), edition: edition.trim(), effectiveFrom: effectiveFrom || null, status, note: "", registerId: null,
      }));
    setSaving(true);
    setError(null);
    const message = await onSubmit({ nameAr: nameAr.trim(), color, documents: [...fromRegister, ...manual] });
    setSaving(false);
    if (message) setError(message);
  }

  const updateRow = (key: number, patch: Partial<ManualRow>) =>
    setRows((current) => current.map((row) => (row.key === key ? { ...row, ...patch } : row)));

  return (
    <form onSubmit={submit} aria-labelledby={`${ids}-title`} className="flex flex-col gap-3 rounded-xl bg-white p-3 ring-1 ring-brand-700">
      <h3 id={`${ids}-title`} className="text-base font-bold text-ink">{arLayers.form.title}</h3>

      <label className="flex flex-col gap-1 text-sm text-ink">
        {arLayers.form.name}
        <input
          className={inputClass}
          list={`${ids}-names`}
          value={nameAr}
          maxLength={120}
          required
          placeholder={arLayers.form.namePlaceholder}
          aria-invalid={duplicate}
          onChange={(event) => setNameAr(event.target.value)}
        />
        <datalist id={`${ids}-names`}>
          {available.map(({ nameAr: value }) => <option key={value} value={value} />)}
        </datalist>
        {duplicate && <span className="text-xs text-warning-900">{arLayers.errors.duplicate}</span>}
      </label>

      <label className="flex items-center gap-2 text-sm text-ink">
        {arLayers.form.color}
        <input type="color" value={color} onChange={(event) => setColor(event.target.value)} />
      </label>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-bold text-ink">{arLayers.form.documentsTitle}</legend>
        <p className="text-xs text-ink-muted">{arLayers.form.documentsHelp}</p>

        {match && match.documents.length > 0 && (
          <div className="flex flex-col gap-1 rounded-lg bg-surface p-2">
            <p className="text-xs font-medium text-ink-muted">{arLayers.form.fromRegister}</p>
            {match.documents.map((document) => {
              const key = document.registerId ?? document.titleAr;
              return (
                <label key={key} className="flex items-start gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    className="mt-1"
                    checked={!unchecked.has(key)}
                    onChange={(event) => setUnchecked((current) => {
                      const next = new Set(current);
                      if (event.target.checked) next.delete(key);
                      else next.add(key);
                      return next;
                    })}
                  />
                  <span>
                    {document.requirementSet && (
                      <span className="me-1 rounded bg-brand-50 px-1.5 py-0.5 text-xs font-bold text-brand-800">
                        {document.requirementSet.code}
                      </span>
                    )}
                    {document.titleAr}
                    {(document.edition || document.requirementSet) && (
                      <span className="block text-xs text-ink-muted">
                        {[document.edition, document.requirementSet && arLayers.requirementCount(document.requirementSet.requirements)]
                          .filter(Boolean).join(" · ")}
                      </span>
                    )}
                  </span>
                </label>
              );
            })}
          </div>
        )}

        {rows.map((row) => {
          const urlInvalid = !documentInputSchema.shape.url.safeParse(row.url).success;
          return (
            <div key={row.key} className="flex flex-col gap-2 rounded-lg p-2 ring-1 ring-line">
              <label className="flex flex-col gap-1 text-sm text-ink">
                {arLayers.form.docTitle}
                <input className={inputClass} value={row.titleAr} maxLength={200}
                  onChange={(event) => updateRow(row.key, { titleAr: event.target.value })} />
              </label>
              <label className="flex flex-col gap-1 text-sm text-ink">
                {arLayers.form.docUrl}
                <input className={inputClass} dir="ltr" inputMode="url" value={row.url} maxLength={500} aria-invalid={urlInvalid}
                  onChange={(event) => updateRow(row.key, { url: event.target.value })} />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1 text-sm text-ink">
                  {arLayers.form.docEdition}
                  <input className={inputClass} value={row.edition} maxLength={80}
                    onChange={(event) => updateRow(row.key, { edition: event.target.value })} />
                </label>
                <label className="flex flex-col gap-1 text-sm text-ink">
                  {arLayers.form.docEffective}
                  <input className={inputClass} type="date" value={row.effectiveFrom}
                    onChange={(event) => updateRow(row.key, { effectiveFrom: event.target.value })} />
                </label>
              </div>
              <div className="flex items-end justify-between gap-2">
                <label className="flex flex-1 flex-col gap-1 text-sm text-ink">
                  {arLayers.form.docStatus}
                  <select className={inputClass} value={row.status}
                    onChange={(event) => updateRow(row.key, { status: event.target.value as EditorStatus })}>
                    {EDITOR_STATUSES.map((value) => <option key={value} value={value}>{ar.statuses[value]}</option>)}
                  </select>
                </label>
                <button type="button" onClick={() => setRows((current) => current.filter(({ key }) => key !== row.key))}
                  className={`${buttonClass} text-warning-900 ring-1 ring-warning-600/40`}>
                  {arLayers.form.removeRow}
                </button>
              </div>
            </div>
          );
        })}
        <button type="button" onClick={() => setRows((current) => [...current, emptyRow(Date.now() + current.length)])}
          className={`${buttonClass} w-fit bg-surface text-ink ring-1 ring-line hover:bg-white`}>
          + {rows.length === 0 && !match ? arLayers.form.manual : arLayers.form.addRow}
        </button>
      </fieldset>

      {error && <p role="alert" className="rounded-lg bg-warning-50 px-3 py-2 text-sm text-warning-900">{error}</p>}

      <div className="flex gap-2">
        <button type="submit" disabled={saving || !nameAr.trim() || duplicate || badUrl}
          className={`${buttonClass} bg-brand-700 text-white hover:bg-brand-800`}>
          {saving ? arLayers.form.saving : arLayers.form.save}
        </button>
        <button type="button" onClick={onCancel} className={`${buttonClass} text-ink ring-1 ring-line`}>
          {arLayers.form.cancel}
        </button>
      </div>
    </form>
  );
}
