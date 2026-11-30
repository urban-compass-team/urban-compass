"use client";

import { useMemo, useState } from "react";
import { arProposal as t } from "@/content/arProposal";
import { activities, type ActivityId, type FieldDef, type FieldId } from "@/data/proposal/registry";
import {
  evaluateProposal, formatNumber, limitsForField, parseFieldValue,
  type Finding, type ProposalResult, type ProposalValues,
} from "@/lib/proposal/evaluate";
import { arCandidates as tc } from "@/content/arCandidates";
import { assessCandidates } from "@/lib/requirements/candidateCheck";
import type { ParcelCandidates } from "../demo/useCandidateRequirements";
import { CandidateAssessmentView } from "./CandidateRequirements";

type Raw = Partial<Record<FieldId, string>>;

// Inputs every activity with a form asks for. Their values survive a change of
// activity; activity-specific values are dropped so they cannot leak across.
const withFields = activities.filter(({ fields }) => fields.length > 0);
const sharedFields = new Set(
  withFields[0].fields.map(({ id }) => id).filter((id) => withFields.every(({ fields }) => fields.some((field) => field.id === id))),
);

const tone = {
  satisfied: "bg-emerald-100 text-emerald-900 ring-emerald-300",
  "needs-change": "bg-red-100 text-red-900 ring-red-300",
  "missing-input": "bg-amber-100 text-amber-900 ring-amber-300",
  "needs-review": "bg-violet-100 text-violet-900 ring-violet-300",
  muted: "bg-gray-200 text-gray-800 ring-gray-400",
} as const;

const order = (finding: Finding) =>
  finding.applicability === "not-applicable" ? 5 : finding.applicability === "unresolved" ? 3
    : { "needs-change": 0, "needs-review": 1, "missing-input": 2, satisfied: 4 }[finding.outcome!];

function Chip({ finding }: { finding: Finding }) {
  // A parcel below a lot limit is not something the applicant can "change".
  const label = finding.scope === "parcel" && finding.outcome === "needs-change" ? t.factNotMet
    : finding.outcome ? t.outcome[finding.outcome] : t.applicability[finding.applicability];
  return (
    <span className={`inline-flex w-fit shrink-0 items-center rounded-full px-2 py-0.5 text-xs font-bold ring-1 ${tone[finding.outcome ?? "muted"]}`}>
      {label}
    </span>
  );
}

export function ProjectProposal({ systemCode, systemIsDemo = false, parcelAreaM2, parcelFrontageM = null, landUseAr, candidates = null }: {
  /**
   * Candidate requirement sets from the authority regions the parcel lies in.
   * When given, the check runs on this list: prepared checks count only if
   * their guide is among the candidates, and the two ratios are reported on it.
   * Null (no regions to decide from): the check runs on the building system alone.
   */
  candidates?: ParcelCandidates | null;
  /** Building-system code from the parcel card; null when unknown. */
  systemCode: string | null;
  systemIsDemo?: boolean;
  parcelAreaM2: number | null;
  /** Width on the main street from the parcel card; null when the card does not hold it. */
  parcelFrontageM?: number | null;
  landUseAr: string | null;
}) {
  // Facts the parcel card holds. They are shown read-only and never typed.
  const card = useMemo(() => {
    const facts: Raw = {};
    if (parcelAreaM2 !== null) facts.landAreaM2 = formatNumber(parcelAreaM2);
    if (parcelFrontageM !== null) facts.frontageM = formatNumber(parcelFrontageM);
    return facts;
  }, [parcelAreaM2, parcelFrontageM]);
  const [activityId, setActivityId] = useState<ActivityId | "">("");
  const [raw, setRaw] = useState<Raw>(card);
  const activity = activities.find(({ id }) => id === activityId);

  const { values, errors } = useMemo(() => {
    const values: ProposalValues = {};
    const errors: Partial<Record<FieldId, string>> = {};
    for (const field of activity?.fields ?? []) {
      const parsed = parseFieldValue(field, raw[field.id] ?? "");
      values[field.id] = parsed.value;
      if (parsed.errorAr) errors[field.id] = parsed.errorAr;
    }
    return { values, errors };
  }, [activity, raw]);

  const result: ProposalResult | null = useMemo(
    () => (activity ? evaluateProposal({ systemCode, activityId: activity.id, values }) : null),
    [activity, systemCode, values],
  );

  function changeActivity(next: ActivityId | "") {
    setActivityId(next);
    setRaw((current) => Object.fromEntries(Object.entries(current).filter(([id]) => sharedFields.has(id as FieldId))));
  }

  const inputClass = "w-full rounded-lg border bg-white px-3 py-2 text-sm";

  function renderField(field: FieldDef) {
    const id = `proposal-${field.id}`;
    const limits = result ? limitsForField(result, field.id) : [];
    const measures = result?.findings.flatMap((finding) => finding.measures.filter((measure) => measure.field === field.id)) ?? [];
    const state = errors[field.id] ? "error" : measures.some(({ ok }) => !ok) ? "needs-change" : measures.length ? "satisfied" : "idle";
    const notMetLabel = field.parcelFact ? t.factNotMet : t.outcome["needs-change"];
    if (field.parcelFact && card[field.id] !== undefined) {
      return (
        <div key={field.id} className="space-y-0.5">
          <div className="flex items-baseline justify-between gap-2">
            <dt className="font-semibold">{field.labelAr}</dt>
            <dd className="shrink-0 font-semibold tabular-nums" data-testid={`parcel-fact-${field.id}`}>
              {card[field.id]} {field.unitAr}
            </dd>
          </div>
          <dd className="space-y-0.5 text-xs text-ink-muted">
            <p>{[t.factFromCard, ...limits.map((limit) => `${limit.limitAr} · ${t.page(limit.page)}`)].join(" · ")}</p>
            {state === "needs-change" && <p className="font-semibold text-red-800">{notMetLabel}</p>}
            {state === "satisfied" && <p className="font-semibold text-emerald-800">{t.outcome.satisfied}</p>}
          </dd>
        </div>
      );
    }
    const border = { error: "border-red-500", "needs-change": "border-red-500", satisfied: "border-emerald-600", idle: "border-line" }[state];
    const describedBy = `${id}-notes`;
    const value = raw[field.id] ?? "";
    const set = (next: string) => setRaw((current) => ({ ...current, [field.id]: next }));
    return (
      <div key={field.id} className="space-y-1">
        <label htmlFor={id} className="block text-sm font-semibold">
          {field.labelAr}{field.unitAr && <span className="font-normal text-ink-muted"> ({field.unitAr})</span>}
        </label>
        {field.kind === "select" ? (
          <select id={id} className={`${inputClass} ${border}`} value={value} aria-describedby={describedBy}
            onChange={(event) => set(event.target.value)}>
            <option value="">—</option>
            {field.options.map((option) => <option key={option.value} value={option.value}>{option.labelAr}</option>)}
          </select>
        ) : (
          <input id={id} className={`${inputClass} ${border}`} dir="ltr" inputMode={field.integer ? "numeric" : "decimal"}
            autoComplete="off" value={value} aria-invalid={state === "error"} aria-describedby={describedBy}
            onChange={(event) => set(event.target.value)} />
        )}
        <div id={describedBy} className="space-y-0.5 text-xs text-ink-muted">
          {field.helpAr && <p>{field.helpAr}</p>}
          {field.parcelFact && <p>{t.factNotOnCard}</p>}
          {limits.map((limit) => (
            <p key={limit.recordId}>{limit.limitAr} · {t.page(limit.page)}</p>
          ))}
          {errors[field.id] && <p role="alert" className="font-semibold text-red-800">{errors[field.id]}</p>}
          {state === "needs-change" && <p className="font-semibold text-red-800">{notMetLabel}</p>}
          {state === "satisfied" && <p className="font-semibold text-emerald-800">{t.outcome.satisfied}</p>}
        </div>
      </div>
    );
  }

  function renderFinding(finding: Finding) {
    if (!source) return null;
    const measured = finding.outcome === "satisfied" || finding.outcome === "needs-change";
    return (
      <li key={finding.recordId} data-testid={`finding-${finding.recordId}`}
        className={`space-y-1 rounded-lg border border-line bg-white p-3 ${finding.applicability === "not-applicable" ? "opacity-70" : ""}`}>
        <div className="flex items-start justify-between gap-2">
          <p className="font-semibold">{finding.titleAr}</p>
          <Chip finding={finding} />
        </div>
        {finding.measures.map((measure) => (
          <p key={measure.field} className={measure.ok ? "text-emerald-900" : "text-red-900"}>
            {measure.labelAr}: <bdi>{formatNumber(measure.value)}</bdi> {measure.unitAr} · {t.limit} {measure.limitAr}. {measure.detailAr}
          </p>
        ))}
        {!measured && <p>{finding.reasonAr}</p>}
        <details>
          <summary className="cursor-pointer text-xs text-ink-muted">{t.detailsSummary}</summary>
          <div className="space-y-1 pt-1 text-xs">
            <p>{t.element} {finding.elementAr}</p>
            <p>{finding.whyAr}</p>
            {measured && <p>{finding.reasonAr}</p>}
            <p className="rounded bg-surface p-2">{finding.textAr}</p>
            {finding.exceptionsAr.length > 0 && <p>{t.exceptions} {finding.exceptionsAr.join(" ")}</p>}
            <p className="text-ink-muted">
              {t.recordSource(source.code, source.documentVersion, finding.page, finding.sectionAr, finding.recordId)}
            </p>
          </div>
        </details>
      </li>
    );
  }

  const summary = result?.summary;
  const source = result?.source;
  // The prepared checks belong to one guide; they count only when that guide is a candidate for this parcel.
  const preparedInScope = !candidates
    || (candidates.status === "ready" && Boolean(source) && candidates.groups.some(({ sets }) => sets.some(({ documentId }) => documentId === source?.id)));
  const assessment = useMemo(
    () => (candidates?.status === "ready"
      ? assessCandidates({
          groups: candidates.groups, buildingSystem: systemCode, activityId: activityId || null,
          findings: preparedInScope ? result?.findings ?? [] : [], findingsDocumentId: source?.id ?? null,
        })
      : null),
    [candidates, systemCode, activityId, preparedInScope, result, source],
  );
  const parcelFields = activity?.fields.filter(({ parcelFact }) => parcelFact) ?? [];
  const designFields = activity?.fields.filter(({ parcelFact }) => !parcelFact) ?? [];
  const parcelFindings = result?.findings.filter(({ scope }) => scope === "parcel") ?? [];
  const designFindings = result?.findings.filter(({ scope }) => scope === "design") ?? [];
  const missingFacts = parcelFields.filter(({ id }) => parcelFindings.some(({ missingFields }) => missingFields.includes(id)));
  const verdictTone = { meets: "bg-emerald-50 text-emerald-900 ring-emerald-300", fails: "bg-red-50 text-red-900 ring-red-300",
    incomplete: "bg-amber-50 text-amber-900 ring-amber-300" } as const;

  return (
    <section aria-label={t.title} className="space-y-3 border-t border-line pt-3 text-sm">
      <h3 className="font-bold text-brand-900">{t.title}</h3>
      <p className="text-ink-muted">{t.landUse(landUseAr)}</p>
      {systemIsDemo && systemCode && (
        <p className="rounded-lg bg-violet-100 p-2 text-xs text-violet-900">{t.demoSystem(systemCode)}</p>
      )}

      <div className="space-y-1">
        <label htmlFor="proposal-activity" className="block font-semibold">{t.activityLabel}</label>
        <select id="proposal-activity" className={`${inputClass} border-line`} value={activityId}
          onChange={(event) => changeActivity(event.target.value as ActivityId | "")}>
          <option value="">{t.activityPlaceholder}</option>
          {activities.map(({ id, labelAr }) => <option key={id} value={id}>{labelAr}</option>)}
        </select>
      </div>

      {activity && result && result.coverage.kind !== "ready" && !candidates && (
        <p role="status" className="rounded-lg bg-warning-50 p-3 text-warning-900">{t.coverage(result.coverage, activity.labelAr)}</p>
      )}

      {candidates?.status === "loading" && <p className="text-xs text-ink-muted">{tc.loading}</p>}
      {candidates?.status === "error" && <p role="alert" className="text-xs text-warning-900">{tc.error}</p>}
      {candidates && !activity && <p className="text-xs text-ink-muted">{tc.chooseActivity}</p>}
      {candidates?.status === "ready" && activity && !(result?.coverage.kind === "ready" && preparedInScope) && (
        <p role="status" data-testid="no-prepared-checks" className="rounded-lg bg-warning-50 p-3 text-xs text-warning-900">{tc.noPreparedChecks}</p>
      )}

      {activity && result?.coverage.kind === "ready" && summary && source && preparedInScope && candidates?.status !== "loading" && candidates?.status !== "error" && (
        <>
          {parcelFields.length > 0 && (
            <section aria-label={t.parcelFactsTitle} className="space-y-2 rounded-xl border border-line bg-surface p-3">
              <h4 className="font-semibold">{t.parcelFactsTitle}</h4>
              <p className="text-xs text-ink-muted">{t.parcelFactsNote}</p>
              <dl className="space-y-2">{parcelFields.map(renderField)}</dl>
              <p role="status" data-testid="parcel-verdict"
                className={`rounded-lg p-2 text-xs font-semibold ring-1 ${verdictTone[summary.parcel.status]}`}>
                {summary.parcel.status === "incomplete"
                  ? t.parcelVerdict.incomplete(missingFacts.map(({ labelAr }) => labelAr))
                  : t.parcelVerdict[summary.parcel.status]}
              </p>
              <ul className="space-y-2">{parcelFindings.map(renderFinding)}</ul>
            </section>
          )}

          <fieldset className="space-y-3">
            <legend className="font-semibold">{t.inputsTitle}</legend>
            <p className="text-xs text-ink-muted">{t.inputsNote}</p>
            {designFields.map(renderField)}
          </fieldset>

          {!candidates && <div role="status" aria-label={t.summaryTitle} className="space-y-2 rounded-xl border border-line bg-brand-50 p-3">
            <p className="font-semibold">{t.summaryTitle}</p>
            <p className="text-2xl font-bold text-brand-900" data-testid="match-ratio">
              {summary.ratio === null ? t.ratioUnavailable : t.ratio(summary.satisfied, summary.checked, Math.round(summary.ratio * 100))}
            </p>
            {summary.ratio === null && <p className="text-xs">{t.ratioUnavailableNote}</p>}
            <ul className="flex flex-wrap gap-x-3 gap-y-1 text-xs" data-testid="match-counts">
              <li>{t.outcome["needs-change"]}: {summary.needsChange}</li>
              <li>{t.outcome["missing-input"]}: {summary.missingInput}</li>
              <li>{t.outcome["needs-review"]}: {summary.needsReview}</li>
              <li>{t.applicability.unresolved}: {summary.unresolved}</li>
              <li>{t.applicability["not-applicable"]}: {summary.notApplicable}</li>
            </ul>
            <p data-testid="match-completeness"
              className={`text-xs ${summary.missingInput + summary.unresolved > 0 ? "font-semibold text-warning-900" : ""}`}>
              {t.completeness(summary.checked, summary.prepared)}
              {summary.numericInGuide !== null && ` ${t.guideSize(summary.numericInGuide)}`}
            </p>
            {summary.parcel.total > 0 && <p className="text-xs text-ink-muted">{t.ratioExcludesParcel}</p>}
            <p className="text-xs font-semibold">{t.disclaimer}</p>
            <p className="text-xs text-ink-muted">
              {t.source(source.title, source.documentVersion, source.editionYear)}. {t.sourceCaveat}
            </p>
          </div>}

          <div className="space-y-2">
            <h4 className="font-semibold">{t.findingsTitle}</h4>
            <ul className="space-y-2">
              {[...designFindings].sort((a, b) => order(a) - order(b)).map(renderFinding)}
            </ul>
          </div>
        </>
      )}

      {assessment && <CandidateAssessmentView assessment={assessment} />}
    </section>
  );
}
