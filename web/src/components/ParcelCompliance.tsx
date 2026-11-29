"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import type { urbanComplianceAgent } from "@/server/agents/compliance";
import type { AgentLayerContext } from "@/server/agents/layerContext";

type Answer = Awaited<ReturnType<typeof urbanComplianceAgent>> & { authorityLayers?: AgentLayerContext | null };

/** Candidate requirement sets from authority layers at the parcel: shown apart from the reviewed answer. */
function CandidateLayers({ layers }: { layers: AgentLayerContext }) {
  const documents = layers.authorities.flatMap(({ nameAr, regions }) =>
    regions.flatMap((region) => region.documents.map((document) => ({ authority: nameAr, region: region.nameAr, document }))));
  if (documents.length === 0) return null;
  return (
    <div className="space-y-1 rounded border border-warning-600/40 bg-warning-50 p-2 text-sm">
      <p className="font-semibold">مجموعات بنود مرشّحة من طبقات الجهات (غير مراجعة)</p>
      <ul className="space-y-1">
        {documents.map(({ authority, region, document }) => (
          <li key={`${region}-${document.titleAr}`}>
            {authority} · {region}:{" "}
            {document.requirementSet
              ? <Link className="underline" href={document.requirementSet.link}>
                {document.requirementSet.code} — {document.requirementSet.totalRequirements} بنداً مستخرجاً
              </Link>
              : document.titleAr}
          </li>
        ))}
      </ul>
      <p className="text-xs">{layers.note}</p>
    </div>
  );
}

export function ParcelCompliance({ planNumber, parcelNumber }: {
  planNumber: string;
  parcelNumber: string;
}) {
  const [answer, setAnswer] = useState<Answer>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const question = String(new FormData(event.currentTarget).get("question")).trim();
    if (!question || pending) return;
    setPending(true);
    setAnswer(undefined);
    setError(false);
    try {
      const response = await fetch("/api/compliance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planNumber, parcelNumber, question }),
      });
      if (!response.ok) throw new Error("Compliance request failed");
      setAnswer(await response.json());
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <section aria-label="وكيل الامتثال العمراني" className="space-y-3 border-t border-line pt-3">
      <form className="space-y-2" onSubmit={submit}>
        <label className="block font-semibold">
          اسأل وكيل الامتثال العمراني
          <textarea name="question" className="w-full rounded border border-line p-2 font-normal"
            defaultValue="ما الارتدادات المذكورة في دليل الفلل الكبيرة؟" required maxLength={1000} />
        </label>
        <button type="submit" disabled={pending} className="rounded bg-brand-700 px-3 py-2 text-white">
          {pending ? "جارٍ تحليل الأدلة…" : "تحليل الاشتراطات"}
        </button>
      </form>
      {error && <p role="alert">تعذّر إكمال التحليل. حاول مرة أخرى.</p>}
      {answer && <div role="status" className="space-y-2">
        <p className="whitespace-pre-line">{answer.answerAr}</p>
        {answer.citations.length > 0 && <ul className="space-y-2">
          {answer.citations.map((citation) => <li key={citation.clauseId}>
            <a className="underline" href={citation.url} target="_blank" rel="noreferrer">
              {citation.document} · {citation.edition} · ص {citation.printedPage} · {citation.section}
            </a>
            <p>{citation.summary}</p>
            <p>{citation.applicability === "verified" ? "ثبت الانطباق" : "مرجع محتمل · لم يُتحقق من الانطباق"}</p>
          </li>)}
        </ul>}
        {answer.gapsAr.length > 0 && <ul className="list-inside list-disc">
          {answer.gapsAr.map((gap) => <li key={gap}>{gap}</li>)}
        </ul>}
        {answer.authorityLayers && <CandidateLayers layers={answer.authorityLayers} />}
      </div>}
    </section>
  );
}
