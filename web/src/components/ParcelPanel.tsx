import type { FormEvent } from "react";
import { normalizeIdentifier, type Parcel, type SiteResolution } from "@/lib/site-resolution";

import evidence from "@/data/fixtures/parcel-001.json";
import coverageAreas from "@/data/fixtures/coverage-areas.json";
import { ParcelCompliance } from "./ParcelCompliance";
import { ProjectProposal } from "./proposal/ProjectProposal";

const statusLabels = {
  demo: "تجريبي",
  verified: "موثّق",
  partial: "توثيق جزئي",
  unknown: "غير معروف",
  conflicting: "متعارض",
};

export function ParcelPanel({ result, parcel, hasDemo, onSearch, onChoose }: {
  result: SiteResolution | null;
  parcel: Parcel | null;
  hasDemo: boolean;
  onSearch: (planNumber: string, parcelNumber: string) => void;
  onChoose: (parcel: Parcel) => void;
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const plan = normalizeIdentifier(String(fields.get("plan")));
    const lot = normalizeIdentifier(String(fields.get("parcel")));
    if (plan && lot) onSearch(plan, lot);
  }

  const inputClass = "w-full rounded-lg border border-line bg-white px-3 py-2 text-sm";
  return (
    <section className="space-y-4 border-b border-line bg-surface p-5" aria-label="بحث قطع الأراضي">
      <h1 className="text-xl font-bold text-brand-900">بوصلة العمران</h1>
      <p className="text-sm text-ink-muted">حي عرقة، الرياض</p>
      {hasDemo && <p className="rounded-lg bg-warning-50 p-3 text-sm text-warning-900">
        القطع التجريبية مرسومة للتوضيح. بيانات القطع الكاملة للحي غير متاحة في هذه النسخة.
      </p>}
      <form onSubmit={submit} className="grid grid-cols-2 gap-2">
        <label className="text-sm">رقم المخطط<input className={inputClass} name="plan" dir="ltr" required /></label>
        <label className="text-sm">رقم القطعة<input className={inputClass} name="parcel" dir="ltr" required /></label>
        <button className="col-span-2 rounded-lg bg-brand-700 px-3 py-2 font-semibold text-white" type="submit">بحث</button>
      </form>
      <div aria-live="polite">
        {!result && <p className="text-sm text-ink-muted">اختاري قطعة على الخريطة أو ابحثي برقم المخطط والقطعة.</p>}
        {result?.outcome === "none" && <p className="text-sm text-ink-muted">ما وجدنا قطعة مطابقة في البيانات المتاحة.</p>}
        {result?.outcome === "ambiguous" && !parcel && (
          <div className="space-y-2">
            <p>وجدنا أكثر من قطعة مطابقة. اختاري القطعة المطلوبة.</p>
            {result.matches.map((match) => (
              <button key={match.id} type="button" className="block w-full rounded-lg border border-line bg-white p-2 text-start"
                onClick={() => onChoose(match)}>قطعة {match.parcelNumber} · مخطط {match.planNumber}</button>
            ))}
          </div>
        )}
        {parcel && <article className="space-y-3 rounded-xl border border-line bg-white p-4">
          <h2 className="font-bold text-brand-900">قطعة {parcel.parcelNumber} · مخطط {parcel.planNumber}</h2>
          <span className="inline-block rounded bg-brand-50 px-2 py-1 text-xs">{statusLabels[parcel.status]}</span>
          <dl className="grid grid-cols-2 gap-2 text-sm">
            <dt>المساحة</dt><dd>{parcel.areaM2 === null ? "غير متاحة" : `${Number(parcel.areaM2.toFixed(2))} م²`}</dd>
            <dt>استعمال الأرض</dt><dd>{parcel.landUse ?? "غير متاح"}</dd>
            <dt>المصدر</dt><dd>{parcel.source.url
              ? <a className="underline" href={parcel.source.url} target="_blank" rel="noreferrer">{parcel.source.label}</a>
              : parcel.source.label}</dd>
          </dl>
          {parcel.id === evidence.id ? <div className="space-y-3 text-sm">
            <dl className="grid grid-cols-2 gap-2">
              <dt>رمز القطعة</dt><dd>{evidence.id}</dd>
              <dt>البلوك</dt><dd>{evidence.blockNumber}</dd>
              <dt>نظام البناء</dt><dd>{evidence.classification.value} · {evidence.classification.labelAr}</dd>
              <dt>تاريخ توثيق البطاقة</dt><dd>{evidence.source.loggedAt.slice(0, 10)}</dd>
            </dl>
            <p>هوية القطعة واستخدامها ونظامها موثقة في بطاقة الأمانة. العلامة تحدد موقعًا داخل القطعة، وحدودها المساحية غير معروضة.</p>
            <details><summary className="cursor-pointer font-semibold">ما مصدر كل دليل؟</summary>
              <ul className="space-y-2 pt-2">{coverageAreas.filter(area => area.parcelLink.parcelId === parcel.id).map(area =>
                <li key={area.id}><a className="underline" href={area.scopeSource} target="_blank" rel="noreferrer">{area.titleAr}</a>
                  <p>{area.editionNoteAr}</p></li>)}</ul>
            </details>
            <details><summary className="cursor-pointer font-semibold">ماذا نحتاج لتقييم التصميم؟</summary>
              <ul className="list-inside list-disc">{evidence.missingEvidence.map(gap => <li key={gap}>{gap}</li>)}</ul>
            </details>
          </div> : !parcel.buildingSystem && <p className="text-sm text-ink-muted">الاشتراطات المنطبقة على هذه القطعة غير متوفرة بعد.</p>}
          {/* Keyed by parcel so a new selection starts from that parcel's own facts. */}
          {parcel.buildingSystem && <ProjectProposal key={parcel.id} systemCode={parcel.buildingSystem.code}
            systemIsDemo={parcel.buildingSystem.status === "demo"} parcelAreaM2={parcel.areaM2} landUseAr={parcel.landUse} />}
          {parcel.id === evidence.id && <div className="text-sm">
            <ParcelCompliance planNumber={evidence.planNumber} parcelNumber={evidence.parcelNumber} />
          </div>}
        </article>}
      </div>
    </section>
  );
}
