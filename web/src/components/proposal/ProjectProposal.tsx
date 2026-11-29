"use client";

import { useMemo, useState } from "react";
import { arProposal as t } from "@/content/arProposal";
import { activities, type ActivityId, type FieldDef, type FieldId } from "@/data/proposal/registry";
import {
  evaluateProposal, formatNumber, limitsForField, parseFieldValue,
  type Finding, type ProposalResult, type ProposalValues,
} from "@/lib/proposal/evaluate";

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
  const label = finding.outcome ? t.outcome[finding.outcome] : t.applicability[finding.applicability];
  return (
    <span className={`inline-flex w-fit shrink-0 items-center rounded-full px-2 py-0.5 text-xs font-bold ring-1 ${tone[finding.outcome ?? "muted"]}`}>
      {label}
    </span>
  );
}

export function ProjectProposal({ systemCode, systemIsDemo = false, parcelAreaM2, landUseAr }: {
  /** Building-system code from the parcel card; null when unknown. */
  systemCode: string | null;
  systemIsDemo?: boolean;
  parcelAreaM2: number | null;
  landUseAr: string | null;
}) {
  const cardArea = parcelAreaM2 === null ? null : formatNumber(parcelAreaM2);
  const [activityId, setActivityId] = useState<ActivityId | "">("");
  const [raw, setRaw] = useState<Raw>(cardArea === null ? {} : { landAreaM2: cardArea });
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
          {field.id === "landAreaM2" && values.landAreaM2 !== null && values.landAreaM2 !== undefined && (
            <p>{cardArea === null ? t.areaDeclared : value.trim() === cardArea ? t.areaFromCard : t.areaDiffers(cardArea)}</p>
          )}
          {limits.map((limit) => (
            <p key={limit.recordId}>{limit.limitAr} · {t.page(limit.page)}</p>
          ))}
          {errors[field.id] && <p role="alert" className="font-semibold text-red-800">{errors[field.id]}</p>}
          {state === "needs-change" && <p className="font-semibold text-red-800">{t.outcome["needs-change"]}</p>}
          {state === "satisfied" && <p className="font-semibold text-emerald-800">{t.outcome.satisfied}</p>}
        </div>
      </div>
    );
  }

  const summary = result?.summary;
  const source = result?.source;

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

      {activity && result && result.coverage.kind !== "ready" && (
        <p role="status" className="rounded-lg bg-warning-50 p-3 text-warning-900">{t.coverage(result.coverage, activity.labelAr)}</p>
      )}

      {activity && result?.coverage.kind === "ready" && summary && source && (
        <>
          <fieldset className="space-y-3">
            <legend className="font-semibold">{t.inputsTitle}</legend>
            <p className="text-xs text-ink-muted">{t.inputsNote}</p>
            {activity.fields.map(renderField)}
          </fieldset>

          <div role="status" aria-label={t.summaryTitle} className="space-y-2 rounded-xl border border-line bg-brand-50 p-3">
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
            <p className="text-xs font-semibold">{t.disclaimer}</p>
            <p className="text-xs text-ink-muted">
              {t.source(source.title, source.documentVersion, source.editionYear)}. {t.sourceCaveat}
            </p>
          </div>

          <div className="space-y-2">
            <h4 className="font-semibold">{t.findingsTitle}</h4>
            <ul className="space-y-2">
              {[...result.findings].sort((a, b) => order(a) - order(b)).map((finding) => (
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
                  {(finding.outcome !== "satisfied" && finding.outcome !== "needs-change") && <p>{finding.reasonAr}</p>}
                  <details>
                    <summary className="cursor-pointer text-xs text-ink-muted">{t.detailsSummary}</summary>
                    <div className="space-y-1 pt-1 text-xs">
                      <p>{t.element} {finding.elementAr}</p>
                      <p>{finding.whyAr}</p>
                      {(finding.outcome === "satisfied" || finding.outcome === "needs-change") && <p>{finding.reasonAr}</p>}
                      <p className="rounded bg-surface p-2">{finding.textAr}</p>
                      {finding.exceptionsAr.length > 0 && <p>{t.exceptions} {finding.exceptionsAr.join(" ")}</p>}
                      <p className="text-ink-muted">
                        {t.recordSource(source.code, source.documentVersion, finding.page, finding.sectionAr, finding.recordId)}
                      </p>
                    </div>
                  </details>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </section>
  );
}
