import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ar } from "@/content/ar";
import { requirementSet, requirementSetSummaries, type Requirement } from "@/lib/requirements/catalog";
import { categoryLabel, formatConstraint } from "@/lib/requirements/format";

type Props = { params: Promise<{ setId: string }> };

export function generateStaticParams() {
  return requirementSetSummaries().map(({ id }) => ({ setId: id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const set = requirementSet((await params).setId);
  return { title: set ? `${set.code} — ${set.issuer} — بوصلة العمران` : "مجموعة غير موجودة — بوصلة العمران" };
}

const statusLabel = (status: string) => (ar.statuses as Record<string, string>)[status] ?? status;

/**
 * One requirement set: its document, scope, caveats and records grouped by
 * category. Prerendered for every set; the URL is read inside <Suspense> so
 * client navigation stays instant.
 */
export default function RequirementSetPage({ params }: Props) {
  return (
    <Suspense fallback={<main className="mx-auto max-w-3xl px-4 py-8 text-sm text-ink-muted">جارٍ تحميل البنود…</main>}>
      <RequirementSetContent params={params} />
    </Suspense>
  );
}

async function RequirementSetContent({ params }: Props) {
  const set = requirementSet((await params).setId);
  if (!set) notFound();

  const types = new Map([...set.developmentTypes, ...set.applicabilityScopes].map(({ id, nameAr }) => [id, nameAr]));
  const appliesTo = (record: Requirement) =>
    record.appliesTo.map((id) => (id === "all" ? "الكل" : types.get(id) ?? id)).join("، ");
  const categories = [...new Set(set.requirements.map(({ category }) => category))];

  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8">
      <header className="flex flex-col gap-2">
        <Link href="/requirements" className="text-sm text-brand-700 underline">← كل المجموعات</Link>
        <p className="flex flex-wrap items-center gap-2 text-sm text-ink-muted">
          <span className="rounded bg-brand-50 px-1.5 py-0.5 font-bold text-brand-800">{set.code}</span>
          {set.variant && <span>{set.variant}</span>}
          <span>{set.id}</span>
          <span>{set.documentId}</span>
        </p>
        <h1 className="text-xl font-bold leading-8 text-ink">{set.title}</h1>
        <p className="text-sm text-ink-muted">
          {[set.issuer, set.documentVersion && `الإصدار ${set.documentVersion}`, set.editionYear, `${set.pages} صفحة`].filter(Boolean).join(" · ")}
        </p>
      </header>

      <section className="flex flex-col gap-2 rounded-xl bg-warning-50 p-3 text-sm leading-6 text-warning-900 ring-1 ring-warning-600/40">
        <p><strong>النطاق الجغرافي: </strong>{set.geographicScope}</p>
        <p><strong>شرط الانطباق: </strong>{set.applicabilityNote}</p>
        <p><strong>المصدر: </strong>{set.sourceNote}</p>
        <p><strong>الحالة: </strong>
          {Object.entries(set.counts.byStatus).map(([status, count]) => `${count} ${statusLabel(status)}`).join("، ")}
          {set.humanReviewed ? "" : " — لم تُراجع البنود على الصفحات الأصلية بعد."}
        </p>
        <p className="text-xs">{set.rights}</p>
      </section>

      {set.knownIssues.length > 0 && (
        <section className="flex flex-col gap-1">
          <h2 className="text-base font-bold text-ink">ملاحظات معروفة</h2>
          <ul className="list-disc ps-5 text-sm leading-6 text-ink-muted">
            {set.knownIssues.map((issue) => <li key={issue}>{issue}</li>)}
          </ul>
        </section>
      )}

      {categories.map((category) => (
        <section key={category} className="flex flex-col gap-2">
          <h2 className="text-lg font-bold text-ink">{categoryLabel(category)}</h2>
          <ul className="flex flex-col gap-2">
            {set.requirements.filter((record) => record.category === category).map((record) => {
              const constraint = formatConstraint(record.constraint as Parameters<typeof formatConstraint>[0]);
              return (
                <li key={record.id} id={record.id} className="flex flex-col gap-1 rounded-xl bg-white p-3 ring-1 ring-line">
                  <p className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                    <span dir="ltr">{record.id}</span>
                    <span>ص {record.page ?? "—"}</span>
                    {record.section && <span>{record.section}</span>}
                    <span className="rounded-full bg-warning-50 px-2 py-0.5 text-warning-900">{statusLabel(record.evidenceStatus)}</span>
                  </p>
                  <p className="font-medium text-ink">{record.title}</p>
                  <p className="text-sm leading-6 text-ink">{record.conditionText}</p>
                  {constraint && <p className="text-sm font-bold text-brand-800">{constraint}</p>}
                  <p className="text-xs text-ink-muted">ينطبق على: {appliesTo(record)}</p>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </main>
  );
}
