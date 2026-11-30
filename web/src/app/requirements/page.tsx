import type { Metadata } from "next";
import Link from "next/link";
import { AppHeader } from "@/components/AppHeader";
import { linkForIssuer } from "@/data/requirements/authorityLinks";
import { requirementSetSummaries } from "@/lib/requirements/catalog";

export const metadata: Metadata = {
  title: "مجموعات البنود المستخرجة — بوصلة العمران",
  description: "بنود مستخرجة من أدلة الأكواد العمرانية بحالة «جزئي»، مع أرقام الصفحات.",
};

/** Every requirement set in the catalog, grouped by issuing authority. Static. */
export default function RequirementSetsPage() {
  const sets = requirementSetSummaries();
  const issuers = [...new Set(sets.map(({ issuer }) => issuer))];
  const total = sets.reduce((sum, { counts }) => sum + counts.requirements, 0);
  return (
    <>
    <AppHeader active="requirements" />
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8">
      <header className="flex flex-col gap-2">
        <Link href="/" className="text-sm text-brand-700 underline">← الخريطة</Link>
        <h1 className="text-2xl font-bold text-ink">مجموعات البنود المستخرجة</h1>
        <p className="text-sm leading-6 text-ink-muted">
          {sets.length.toLocaleString("ar-SA")} مجموعة و{total.toLocaleString("ar-SA")} بنداً، استخرجها الفريق من ملفات PDF للأدلة:
          قيم وأرقام صفحات وصياغة مختصرة فقط، ولا يُعاد نشر الملفات الأصلية.
        </p>
        <p className="rounded-lg bg-warning-50 px-3 py-2 text-xs leading-5 text-warning-900 ring-1 ring-warning-600/40">
          كل البنود بحالة «جزئي» حتى تُراجع على الصفحة الأصلية، ولا تنطبق على قطعة إلا بعد إثبات تصنيفها والإصدار المعتمد.
        </p>
      </header>
      {issuers.map((issuer) => (
        <section key={issuer} className="flex flex-col gap-2">
          <h2 className="text-lg font-bold text-ink">{issuer}</h2>
          {linkForIssuer(issuer) && (
            <p className="text-xs leading-5 text-ink-muted">
              مرتبطة على الخريطة بنطاق هذه الجهة حصراً: تظهر بنودها مرشّحة للقطع الواقعة داخل نطاقها المرسوم (حدود تقريبية).
            </p>
          )}
          <ul className="flex flex-col gap-2">
            {sets.filter((set) => set.issuer === issuer).map((set) => (
              <li key={set.id}>
                <Link href={`/requirements/${set.id}`} className="flex flex-col gap-1 rounded-xl bg-white p-3 ring-1 ring-line hover:ring-brand-700">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-brand-50 px-1.5 py-0.5 text-xs font-bold text-brand-800">{set.code}</span>
                    {set.variant && <span className="text-xs text-ink-muted">{set.variant}</span>}
                    <span className="text-xs text-ink-muted">{set.id}</span>
                  </span>
                  <span className="text-sm font-medium text-ink">{set.title}</span>
                  <span className="text-xs text-ink-muted">
                    {[set.documentVersion && `الإصدار ${set.documentVersion}`, set.editionYear, `${set.counts.requirements} بنداً`]
                      .filter(Boolean).join(" · ")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
    </>
  );
}
