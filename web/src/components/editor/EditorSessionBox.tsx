"use client";

import { useState, type FormEvent } from "react";
import { arLayers } from "@/content/arLayers";
import type { SessionInfo } from "./layersClient";
import { buttonClass, inputClass } from "./editorStyles";

type Props = {
  session: SessionInfo | null;
  /** Resolves to an Arabic error message, or null when signed in. */
  onSignIn: (name: string, passcode: string) => Promise<string | null>;
  onSignOut: () => void;
};

/** Team editors sign in with their name (for the audit trail) and the shared passcode. */
export function EditorSessionBox({ session, onSignIn, onSignOut }: Props) {
  const [name, setName] = useState("");
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!session) return null;
  if (!session.editingEnabled) {
    return <p className="rounded-lg bg-surface px-3 py-2 text-xs leading-5 text-ink-muted ring-1 ring-line">{arLayers.session.disabled}</p>;
  }
  if (session.editor) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-lg bg-brand-50 px-3 py-2 text-sm text-ink ring-1 ring-brand-200">
        <span>{arLayers.session.signedInAs(session.editor.name)}</span>
        <button type="button" onClick={onSignOut} className={`${buttonClass} px-2 py-1 text-brand-800 hover:bg-white`}>
          {arLayers.session.signOut}
        </button>
      </div>
    );
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const message = await onSignIn(name.trim(), passcode);
    setBusy(false);
    if (message) setError(message);
    else setPasscode("");
  }

  return (
    <form onSubmit={submit} aria-labelledby="editor-session-title" className="flex flex-col gap-2 rounded-xl bg-white p-3 ring-1 ring-line">
      <h2 id="editor-session-title" className="text-base font-bold text-ink">{arLayers.session.title}</h2>
      <p className="text-xs text-ink-muted">{arLayers.panel.readOnly}</p>
      <label className="flex flex-col gap-1 text-sm text-ink">
        {arLayers.session.name}
        <input className={inputClass} value={name} maxLength={40} required autoComplete="name" onChange={(event) => setName(event.target.value)} />
      </label>
      <label className="flex flex-col gap-1 text-sm text-ink">
        {arLayers.session.passcode}
        <input className={inputClass} type="password" value={passcode} required autoComplete="current-password"
          onChange={(event) => setPasscode(event.target.value)} />
      </label>
      {error && <p role="alert" className="text-sm text-warning-900">{error}</p>}
      <button type="submit" disabled={busy || !name.trim() || !passcode} className={`${buttonClass} w-fit bg-brand-700 text-white hover:bg-brand-800`}>
        {arLayers.session.signIn}
      </button>
    </form>
  );
}
