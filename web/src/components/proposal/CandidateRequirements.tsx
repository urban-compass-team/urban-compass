"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { arCandidates as t } from "@/content/arCandidates";
import type { AssessedItem, CandidateAssessment, CandidateGroup, Counts, ItemStatus } from "@/lib/requirements/candidateCheck";
import type { ParcelCandidates } from "../demo/useCandidateRequirements";

/** Renders its children only once opened: a guide holds about a hundred records. */
function Lazy({ summary, children, testId }: { summary: ReactNode; children: () => ReactNode; testId?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <details data-testid={testId} onToggle={(event) => setOpen(event.currentTarget.open)} className="rounded-lg bg-white ring-1 ring-line">
      <summary className="cursor-pointer p-2 text-xs leading-5">{summary}</summary>
      {open && <div className="border-t border-line p-2">{children()}</div>}
    </details>
  );
}

function AuthorityHeading({ group }: { group: Pick<CandidateGroup, "authorityNameAr" | "color" | "regions"> }) {
  return (
    <div className="flex flex-col gap-0.5">
      <p className="flex items-center gap-2 text-sm font-bold text-ink">
        <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: group.color }} />
        {group.authorityNameAr}
      </p>
      {group.regions.map((region) => (
        <p key={region.id} className="ps-4 text-xs text-ink-muted">
          {region.nameAr} · {t.relation[region.relation]} · {t.approximate}
        </p>
      ))}
    </div>
  );
}

/** «الاشتراطات المرشّحة»: the sets linked to each authority region the parcel lies in. */
export function CandidateList({ candidates }: { candidates: ParcelCandidates }) {
  if (candidates.status === "loading") return <p className="text-xs text-ink-muted">{t.loading}</p>;
  if (candidates.status === "error") return <p role="alert" className="text-xs text-warning-900">{t.error}</p>;
  if (candidates.groups.length === 0) return <p data-testid="candidates-outside" className="text-xs leading-5 text-ink-muted">{t.outside}</p>;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-xs leading-5 text-ink-muted">{t.listIntro}</p>
      {candidates.groups.map((group) => (
        <section key={group.authorityId} data-testid={`candidate-authority-${group.authorityId}`} className="flex flex-col gap-1.5">
          <AuthorityHeading group={group} />
          <p className="ps-4 text-xs text-ink-muted">
            {t.total(group.sets.reduce((sum, { requirements }) => sum + requirements.length, 0), group.sets.length)}
          </p>
          <ul className="flex flex-col gap-1.5">
            {group.sets.map((set) => (
              <li key={set.id}>
                <Lazy
                  testId={`candidate-set-${set.id}`}
                  summary={
                    <>
                      <span className="me-1 rounded bg-brand-50 px-1.5 py-0.5 font-bold text-brand-800" dir="ltr">{set.code}</span>
                      <span className="font-medium text-ink">{set.title}</span>
                      <span className="block text-ink-muted">{t.setMeta(set.documentVersion, set.editionYear, set.requirements.length)} · {set.id}</span>
                    </>
                  }
                >
                  {() => (
                    <>
                      <Link href={`/requirements/${set.id}`} className="text-xs text-brand-700 underline">{t.openSet}</Link>
                      <ul className="mt-1 flex flex-col gap-1">
                        {set.requirements.map((record) => (
                          <li key={record.id} className="text-xs leading-5 text-ink">
                            {record.title} <span className="text-ink-muted">· {t.page(record.page)} · <span dir="ltr">{record.id}</span></span>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </Lazy>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

const statusTone: Record<ItemStatus, string> = {
  applicable: "bg-emerald-50 text-emerald-900 ring-emerald-300",
  "not-applicable": "bg-slate-100 text-slate-700 ring-slate-300",
  unresolved: "bg-amber-50 text-amber-900 ring-amber-300",
};

function Ratio({ title, help, part, whole, testId }: { title: string; help: string; part: number; whole: number; testId: string }) {
  return (
    <div className="rounded-lg bg-white p-2 ring-1 ring-line">
      <p className="text-xs font-semibold text-ink">{title}</p>
      <p data-testid={testId} className="text-lg font-bold tabular-nums text-brand-900">{whole === 0 ? t.unavailable : t.ratio(part, whole)}</p>
      <p className="text-[11px] leading-4 text-ink-muted">{help}</p>
    </div>
  );
}

const countsText = ({ applicable, notApplicable, unresolved }: Counts) => t.countsLine(applicable, notApplicable, unresolved);

function Item({ item }: { item: AssessedItem }) {
  return (
    <li data-testid={`candidate-item-${item.record.id}`} className="flex flex-col gap-0.5 border-t border-line pt-1 text-xs leading-5 first:border-t-0">
      <span className="flex items-start justify-between gap-2">
        <span className="text-ink">{item.record.title}</span>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ring-1 ${statusTone[item.status]}`}>{t.status[item.status]}</span>
      </span>
      <span className="text-ink-muted">
        {item.reasonAr}
        {item.check && <> · <span className="font-semibold text-ink">{t.check[item.check]}</span></>}
      </span>
      <span className="text-ink-muted">{[t.page(item.record.page), item.record.id].filter(Boolean).join(" · ")}</span>
    </li>
  );
}

/** The two ratios and, under each authority, every candidate record with its status. */
export function CandidateAssessmentView({ assessment }: { assessment: CandidateAssessment }) {
  const { counts } = assessment;
  return (
    <section aria-label={t.checkTitle} className="space-y-2 rounded-xl border border-line bg-surface p-3">
      <h4 className="font-semibold">{t.checkTitle}</h4>
      <p role="note" className="rounded-lg bg-warning-50 p-2 text-xs leading-5 text-warning-900 ring-1 ring-warning-600/40">{t.caveat}</p>
      <div className="grid grid-cols-2 gap-2">
        <Ratio title={t.applicabilityTitle} help={t.applicabilityHelp} part={counts.applicable} whole={counts.candidates} testId="applicability-ratio" />
        <Ratio title={t.matchTitle} help={t.matchHelp} part={counts.matched} whole={counts.checked} testId="match-ratio" />
      </div>
      <p data-testid="applicability-counts" className="text-xs text-ink">{countsText(counts)}</p>
      <p className="text-xs text-ink-muted">{t.unresolvedImpact(counts.unresolved)}</p>
      {counts.applicable > 0 && <p data-testid="match-coverage" className="text-xs text-ink-muted">{t.matchCoverage(counts.checked, counts.applicable)}</p>}
      {assessment.groups.length === 0 && <p className="text-xs text-ink-muted">{t.outside}</p>}
      {assessment.groups.map((group) => (
        <div key={group.authorityId} data-testid={`assessed-authority-${group.authorityId}`} className="space-y-1.5">
          <AuthorityHeading group={group} />
          <p className="ps-4 text-xs text-ink">{countsText(group.counts)}</p>
          {group.sets.map(({ set, items, counts: setCounts }) => (
            <Lazy
              key={set.id}
              testId={`assessed-set-${set.id}`}
              summary={
                <>
                  <span className="me-1 rounded bg-brand-50 px-1.5 py-0.5 font-bold text-brand-800" dir="ltr">{set.code}</span>
                  <span className="font-medium text-ink">{set.title}</span>
                  <span className="block text-ink-muted">{t.source(set.issuer, set.id, set.documentVersion)}</span>
                  <span className="block text-ink">{countsText(setCounts)}</span>
                </>
              }
            >
              {() => <ul className="flex flex-col gap-1">{items.map((item) => <Item key={item.record.id} item={item} />)}</ul>}
            </Lazy>
          ))}
        </div>
      ))}
    </section>
  );
}
