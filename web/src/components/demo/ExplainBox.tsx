"use client";

import { useState } from "react";
import { ar } from "@/content/ar";

type ActivityId = "residential" | "restaurant";
type ExplainAnswer = { answer: string; source: "model" | "deterministic" };
type ExplainLocation = { latitude: number; longitude: number };

/**
 * Question box for the explanation agent. The browser only ever talks to our
 * own `/api/explain` route; the model key stays on the server. With a
 * `location`, the server itself re-derives the point's containing scopes.
 */
export function ExplainBox({ activity, location, parcelId }: {
  activity: ActivityId;
  location?: ExplainLocation;
  /** Parcel flow: a synthetic parcel other than the primary one. */
  parcelId?: string;
}) {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<ExplainAnswer | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || loading) return;
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          activity,
          question: trimmed,
          ...(location ? { location: { lat: location.latitude, lon: location.longitude } } : {}),
          ...(parcelId && !location ? { parcelId } : {}),
        }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setAnswer(null);
        setError(typeof payload?.error === "string" ? payload.error : ar.demo.explainError);
        return;
      }
      setAnswer(payload as ExplainAnswer);
    } catch {
      setAnswer(null);
      setError(ar.demo.explainError);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section aria-labelledby="explain-title" className="flex flex-col gap-2">
      <h3 id="explain-title" className="text-sm font-bold text-ink">
        {ar.demo.explainTitle}
      </h3>
      <p className="text-xs leading-5 text-ink-muted">{ar.demo.explainBody}</p>
      <form onSubmit={submit} className="flex flex-col gap-2">
        <textarea
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          maxLength={300}
          rows={2}
          placeholder={ar.demo.explainPlaceholder}
          aria-label={ar.demo.explainTitle}
          className="w-full resize-none rounded-lg border border-line bg-white p-2 text-sm leading-6 text-ink placeholder:text-ink-muted/70 focus-visible:outline-2 focus-visible:outline-brand-700"
        />
        <button
          type="submit"
          disabled={loading || question.trim().length === 0}
          className="w-fit rounded-lg bg-brand-700 px-3 py-1.5 text-sm font-medium text-white enabled:hover:bg-brand-800 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
        >
          {loading ? ar.demo.explainLoading : ar.demo.explainSubmit}
        </button>
      </form>
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-2 text-xs leading-5 text-red-900 ring-1 ring-red-200">
          {error}
        </p>
      )}
      {answer && (
        <div className="flex flex-col gap-1.5 rounded-lg bg-white p-3 ring-1 ring-line">
          <p className="w-fit rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-bold text-violet-900 ring-1 ring-violet-300">
            {answer.source === "model" ? ar.demo.explainModelBadge : ar.demo.explainDeterministicBadge}
          </p>
          <p data-testid="explain-answer" className="whitespace-pre-wrap text-sm leading-6 text-ink">
            {answer.answer}
          </p>
        </div>
      )}
    </section>
  );
}
