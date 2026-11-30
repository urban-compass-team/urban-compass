"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { arLayers } from "@/content/arLayers";

/**
 * Entry screen for the stakeholders' editor (e.g. Amanat Riyadh staff who
 * draw boundaries). In this demo, entry is a single Enter press; the map and
 * drawing tools stay hidden until then. Saving to the database is still
 * enforced on the server by the editor passcode inside the editor.
 */
export function EditorGate({ onEnter }: { onEnter: (name: string) => void }) {
  const [name, setName] = useState("");
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onEnter(name.trim());
  };

  return (
    <main className="flex min-h-full items-start justify-center bg-surface px-4 py-10">
      <section aria-labelledby="editor-gate-title" className="flex w-full max-w-md flex-col gap-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-line">
        <h1 id="editor-gate-title" className="text-xl font-bold text-ink">{arLayers.gate.title}</h1>
        <p className="text-sm leading-6 text-ink-muted">{arLayers.gate.audience}</p>

        <form onSubmit={submit} className="flex flex-col gap-2">
          <label className="flex flex-col gap-1 text-sm font-medium text-ink">
            {arLayers.gate.nameLabel}
            <input
              autoFocus
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="rounded-lg border border-line bg-white px-3 py-2 text-base"
            />
          </label>
          <button type="submit" className="w-fit rounded-lg bg-brand-700 px-4 py-2 text-sm font-bold text-white hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700">
            {arLayers.gate.enter}
          </button>
        </form>

        <p className="text-xs leading-5 text-ink-muted">{arLayers.gate.demoNote}</p>
        <Link href="/" className="w-fit text-sm font-medium text-brand-700 underline">{arLayers.gate.backToMap}</Link>
      </section>
    </main>
  );
}
