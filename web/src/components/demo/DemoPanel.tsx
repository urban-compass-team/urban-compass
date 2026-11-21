import { ar } from "@/content/ar";
import { appliesToActivity, type DemoActivityId } from "@/data/activity";
import type { DemoViewModel } from "@/data/spatialIdentityDemo";
import { formatCoordinate, type SelectedLocation } from "@/lib/coordinates";
import { ExplainBox } from "./ExplainBox";
import { StatusChip } from "./StatusChip";

type ActivityId = DemoActivityId;

export type DemoSelectionState =
  | { kind: "parcel" }
  | { kind: "outside"; location: SelectedLocation }
  | null;

export type DemoPanelProps = {
  model: DemoViewModel;
  selection: DemoSelectionState;
  activity: ActivityId;
  onActivityChange: (activity: ActivityId) => void;
  show3D: boolean;
  onToggle3D: () => void;
  onGoToParcel: () => void;
  onViewScopes: () => void;
};

const spatialLabel = (spatial: "inside" | "partial" | "outside" | "unknown") =>
  ar.demo.spatial[spatial];

function ScopeLegend({ model }: { model: DemoViewModel }) {
  return (
    <div className="flex flex-col gap-2 rounded-lg bg-white p-3 ring-1 ring-line">
      <h3 className="text-sm font-bold text-ink">{ar.demo.legendTitle}</h3>
      <ul className="flex flex-col gap-1.5">
        {model.scopes.map((scope) => (
          <li key={scope.id} className="flex items-center gap-2 text-xs leading-5 text-ink">
            <span
              aria-hidden="true"
              className="size-3 shrink-0 rounded-sm"
              style={{ backgroundColor: scope.color }}
            />
            <span>
              <span className="font-medium">{scope.nameAr}</span> — {scope.roleAr}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Arabic sidebar for the public demo journey. Purely presentational. */
export function DemoPanel({
  model,
  selection,
  activity,
  onActivityChange,
  show3D,
  onToggle3D,
  onGoToParcel,
  onViewScopes,
}: DemoPanelProps) {
  const clauses = model.clauses.filter(({ appliesTo }) => appliesToActivity(appliesTo, activity));

  return (
    <aside
      aria-labelledby="panel-title"
      className="flex h-full flex-col gap-4 overflow-y-auto overscroll-contain bg-surface p-4 md:p-5"
    >
      <header className="flex flex-col gap-1">
        <span className="w-fit rounded-full bg-warning-50 px-2.5 py-0.5 text-xs font-bold text-warning-900 ring-1 ring-warning-600/50">
          {ar.demo.bannerTitle}
        </span>
        <h1 id="panel-title" className="text-xl font-bold text-brand-900 md:text-2xl">
          {ar.appName}
        </h1>
        <p className="text-sm leading-6 text-ink-muted">{ar.appTagline}</p>
      </header>

      <p
        role="note"
        className="rounded-lg border-s-4 border-warning-600 bg-warning-50 p-3 text-xs font-medium leading-5 text-warning-900"
      >
        {ar.demo.bannerBody}
      </p>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onGoToParcel}
          className="rounded-lg bg-brand-700 px-3 py-2 text-sm font-medium text-white hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
        >
          {ar.demo.goToParcel}
        </button>
        <button
          type="button"
          onClick={onViewScopes}
          className="rounded-lg bg-white px-3 py-2 text-sm font-medium text-brand-800 ring-1 ring-brand-200 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
        >
          {ar.demo.viewScopes}
        </button>
      </div>

      {selection === null && (
        <section aria-live="polite" className="flex flex-col gap-3">
          <div className="rounded-lg border border-dashed border-line p-4">
            <h2 className="text-base font-bold text-ink">{ar.demo.startTitle}</h2>
            <p className="mt-1 text-sm leading-6 text-ink-muted">{ar.demo.startBody}</p>
          </div>
          <ScopeLegend model={model} />
        </section>
      )}

      {selection?.kind === "outside" && (
        <section aria-live="polite" className="flex flex-col gap-3">
          <div role="alert" className="rounded-lg border-s-4 border-warning-600 bg-warning-50 p-3">
            <h2 className="text-base font-bold text-warning-900">{ar.demo.outsideTitle}</h2>
            <p className="mt-1 text-sm leading-6 text-warning-900">{ar.demo.outsideBody}</p>
          </div>
          <dl className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-white p-3 ring-1 ring-line">
              <dt className="text-xs text-ink-muted">{ar.latitudeLabel}</dt>
              <dd dir="ltr" className="mt-1 text-end font-mono text-base font-semibold tabular-nums text-ink">
                {formatCoordinate(selection.location.latitude)}
              </dd>
            </div>
            <div className="rounded-lg bg-white p-3 ring-1 ring-line">
              <dt className="text-xs text-ink-muted">{ar.longitudeLabel}</dt>
              <dd dir="ltr" className="mt-1 text-end font-mono text-base font-semibold tabular-nums text-ink">
                {formatCoordinate(selection.location.longitude)}
              </dd>
            </div>
          </dl>
          <p className="text-xs leading-5 text-ink-muted">{ar.unverifiedNotice}</p>
        </section>
      )}

      {selection?.kind === "parcel" && (
        <div aria-live="polite" className="flex flex-col gap-4">
          <section aria-labelledby="parcel-card-title" className="flex flex-col gap-2 rounded-lg bg-white p-3 ring-1 ring-line">
            <div className="flex items-center justify-between gap-2">
              <h2 id="parcel-card-title" className="text-base font-bold text-ink">
                {ar.demo.parcelCardTitle}
              </h2>
              <StatusChip status="demo" />
            </div>
            <dl className="flex flex-col gap-1.5 text-sm leading-6">
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">{ar.demo.parcelIdLabel}</dt>
                <dd className="font-mono font-semibold text-ink" dir="ltr">
                  {model.parcel.id}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">{ar.demo.approxAreaLabel}</dt>
                <dd className="font-semibold tabular-nums text-ink">
                  {model.parcel.approxAreaM2.toLocaleString("ar-SA")} {ar.demo.areaUnit}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-ink-muted">{ar.demo.landUseLabel}</dt>
                <dd>
                  <StatusChip status="unknown" />
                </dd>
              </div>
            </dl>
          </section>

          <section aria-labelledby="identity-title" className="flex flex-col gap-2">
            <h2 id="identity-title" className="text-base font-bold text-ink">
              {ar.demo.identityTitle}
            </h2>
            <p className="text-xs leading-5 text-ink-muted">{ar.demo.identityBody}</p>
            <ul className="flex flex-col gap-2">
              {model.scopes.map((scope) => (
                <li key={scope.id} className="flex flex-col gap-1 rounded-lg bg-white p-3 ring-1 ring-line">
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="size-3 shrink-0 rounded-sm"
                      style={{ backgroundColor: scope.color }}
                    />
                    <span className="text-sm font-bold text-ink">{scope.nameAr}</span>
                  </div>
                  <p className="text-xs leading-5 text-ink-muted">
                    {scope.roleAr} — {scope.documentTitle}
                  </p>
                  <div className="flex items-center gap-2">
                    <span
                      data-testid={`spatial-${scope.id}`}
                      className={`text-xs font-bold ${scope.spatial === "partial" ? "text-warning-900" : "text-ink"}`}
                    >
                      {spatialLabel(scope.spatial)}
                    </span>
                    <StatusChip status={scope.status} />
                  </div>
                </li>
              ))}
            </ul>
            <p className="text-xs leading-5 text-ink-muted">{ar.demo.precedenceNote}</p>
          </section>

          <section aria-labelledby="activity-title" className="flex flex-col gap-2">
            <h2 id="activity-title" className="text-base font-bold text-ink">
              {ar.demo.activityTitle}
            </h2>
            <p className="text-xs leading-5 text-ink-muted">{ar.demo.activityBody}</p>
            {/* Native radio inputs: arrow-key group navigation comes for free. */}
            <div role="radiogroup" aria-labelledby="activity-title" className="flex gap-2">
              {model.activities.map(({ id, labelAr }) => (
                <label
                  key={id}
                  className={`cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium ring-1 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand-700 ${
                    activity === id
                      ? "bg-brand-700 text-white ring-brand-700"
                      : "bg-white text-ink ring-line hover:bg-brand-50"
                  }`}
                >
                  <input
                    type="radio"
                    name="demo-activity"
                    value={id}
                    checked={activity === id}
                    onChange={() => onActivityChange(id)}
                    className="sr-only"
                  />
                  {labelAr}
                </label>
              ))}
            </div>
          </section>

          <section aria-labelledby="clauses-title" className="flex flex-col gap-2">
            <h2 id="clauses-title" className="text-base font-bold text-ink">
              {ar.demo.clausesTitle} ({clauses.length.toLocaleString("ar-SA")})
            </h2>
            <ul className="flex flex-col gap-2">
              {clauses.map((clause) => (
                <li key={clause.id} className="flex flex-col gap-1.5 rounded-lg bg-white p-3 ring-1 ring-line">
                  <p className="text-sm font-medium leading-6 text-ink">{clause.summary}</p>
                  <p className="text-xs leading-5 text-ink-muted">
                    {clause.documentTitle}
                    {clause.issuer ? ` — ${clause.issuer}` : ""} — {ar.demo.editionLabel}
                    {clause.page !== null ? ` — ${ar.demo.pageAbbrev}${clause.page}` : ""}
                  </p>
                  {clause.noteAr && (
                    <p className="rounded-md bg-warning-50 p-2 text-xs font-medium leading-5 text-warning-900">
                      {clause.noteAr}
                    </p>
                  )}
                  <StatusChip status={clause.status} />
                </li>
              ))}
            </ul>
          </section>

          {/* Offer the 3D view only when an envelope actually exists to draw. */}
          {model.envelope && (
            <section aria-labelledby="massing-title" className="flex flex-col gap-2">
              <h2 id="massing-title" className="sr-only">
                3D
              </h2>
              <button
                type="button"
                aria-pressed={show3D}
                onClick={onToggle3D}
                className="w-fit rounded-lg bg-white px-3 py-2 text-sm font-medium text-brand-800 ring-1 ring-brand-200 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
              >
                {show3D ? ar.demo.hide3D : ar.demo.show3D}
              </button>
              {show3D && (
                <p role="note" className="rounded-lg bg-violet-50 p-2 text-xs font-medium leading-5 text-violet-900 ring-1 ring-violet-200">
                  {ar.demo.massingNote(model.envelope.setbackM, model.envelope.heightM)}
                </p>
              )}
            </section>
          )}

          <ExplainBox activity={activity} />
        </div>
      )}

      <footer className="mt-auto flex flex-col gap-1.5 border-t border-line pt-4 text-xs leading-5 text-ink-muted">
        <h2 className="font-bold text-ink">{ar.dataSourceTitle}</h2>
        <p>{ar.dataSourceBody}</p>
        <p className="font-medium">{ar.dataStatus}</p>
      </footer>
    </aside>
  );
}
