import { ar } from "@/content/ar";
import { formatCoordinate, type SelectedLocation } from "@/lib/coordinates";

export type LocationPanelProps = {
  location: SelectedLocation | null;
};

/** Arabic side panel showing the selected coordinate and its (unverified) data status. */
export function LocationPanel({ location }: LocationPanelProps) {
  return (
    <aside
      aria-labelledby="panel-title"
      className="flex h-full flex-col gap-4 overflow-y-auto bg-surface p-4 md:gap-5 md:p-6"
    >
      <header className="flex flex-col gap-1 md:gap-1.5">
        <span className="w-fit rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-800 ring-1 ring-brand-200">
          {ar.prototypeBadge}
        </span>
        <h1 id="panel-title" className="text-xl font-bold text-brand-900 md:text-2xl">
          {ar.appName}
        </h1>
        <p className="hidden text-sm leading-6 text-ink-muted md:block">{ar.appTagline}</p>
      </header>

      <section aria-labelledby="location-title" aria-live="polite" className="flex flex-col gap-3">
        <h2 id="location-title" className="text-base font-bold text-ink">
          {ar.selectedLocationTitle}
        </h2>

        {location === null ? (
          <p className="rounded-lg border border-dashed border-line p-4 text-sm leading-6 text-ink-muted">
            {ar.emptySelection}
          </p>
        ) : (
          <>
            <dl className="grid grid-cols-2 gap-3">
              <div className="rounded-lg bg-white p-3 ring-1 ring-line">
                <dt className="text-xs text-ink-muted">
                  {ar.latitudeLabel} <span lang="en">(Latitude)</span>
                </dt>
                <dd
                  dir="ltr"
                  data-testid="latitude-value"
                  className="mt-1 text-end font-mono text-lg font-semibold tabular-nums text-ink"
                >
                  {formatCoordinate(location.latitude)}
                </dd>
              </div>
              <div className="rounded-lg bg-white p-3 ring-1 ring-line">
                <dt className="text-xs text-ink-muted">
                  {ar.longitudeLabel} <span lang="en">(Longitude)</span>
                </dt>
                <dd
                  dir="ltr"
                  data-testid="longitude-value"
                  className="mt-1 text-end font-mono text-lg font-semibold tabular-nums text-ink"
                >
                  {formatCoordinate(location.longitude)}
                </dd>
              </div>
            </dl>

            <div
              role="alert"
              className="flex items-start gap-3 rounded-lg border-s-4 border-warning-600 bg-warning-50 p-3 text-warning-900 md:p-4"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="mt-0.5 size-5 shrink-0 fill-none stroke-current stroke-2"
              >
                <path d="M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
              </svg>
              <p className="text-base font-bold leading-7">{ar.unverifiedNotice}</p>
            </div>

            <p className="text-sm leading-6 text-ink-muted">{ar.coordinateNotParcel}</p>
          </>
        )}
      </section>

      <footer className="mt-auto flex flex-col gap-1.5 border-t border-line pt-4 text-xs leading-5 text-ink-muted">
        <h2 className="font-bold text-ink">{ar.dataSourceTitle}</h2>
        <p>{ar.dataSourceBody}</p>
        <p className="font-medium">{ar.dataStatus}</p>
      </footer>
    </aside>
  );
}
