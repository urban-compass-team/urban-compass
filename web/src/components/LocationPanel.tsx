import { ar } from "@/content/ar";
import { formatCoordinate, type SelectedLocation } from "@/lib/coordinates";
import { StatusBadge } from "./StatusBadge";

export type LocationPanelProps = {
  location: SelectedLocation | null;
};

type FutureFeature = {
  id: string;
  title: string;
  description: string;
  icon: "parcel" | "use" | "guidelines" | "conflicts" | "model";
};

const futureFeatures: FutureFeature[] = [
  {
    id: "parcel",
    title: ar.parcelTitle,
    description: ar.parcelDescription,
    icon: "parcel",
  },
  {
    id: "use",
    title: ar.useTitle,
    description: ar.useDescription,
    icon: "use",
  },
  {
    id: "guidelines",
    title: ar.guidelinesTitle,
    description: ar.guidelinesDescription,
    icon: "guidelines",
  },
  {
    id: "conflicts",
    title: ar.conflictsTitle,
    description: ar.conflictsDescription,
    icon: "conflicts",
  },
  {
    id: "model",
    title: ar.modelTitle,
    description: ar.modelDescription,
    icon: "model",
  },
];

function FeatureIcon({ name }: { name: FutureFeature["icon"] }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="size-[18px] fill-none stroke-current"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {name === "parcel" && (
        <>
          <path d="m4 7 8-4 8 4v10l-8 4-8-4V7Z" />
          <path d="m4 7 8 4 8-4M12 11v10" />
        </>
      )}
      {name === "use" && (
        <>
          <path d="M4 20V8l8-5 8 5v12H4Z" />
          <path d="M9 20v-6h6v6M8 10h.01M16 10h.01" />
        </>
      )}
      {name === "guidelines" && (
        <>
          <path d="M6 3h9l4 4v14H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
          <path d="M14 3v5h5M8 12h8M8 16h6" />
        </>
      )}
      {name === "conflicts" && (
        <>
          <rect x="3.5" y="4" width="10" height="12" rx="2" />
          <rect x="10.5" y="8" width="10" height="12" rx="2" />
        </>
      )}
      {name === "model" && (
        <>
          <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" />
          <path d="m4.5 7.8 7.5 4.4 7.5-4.4M12 12.2V21" />
        </>
      )}
    </svg>
  );
}

function FutureFeatureCard({ feature }: { feature: FutureFeature }) {
  const titleId = `future-${feature.id}-title`;
  const descriptionId = `future-${feature.id}-description`;

  return (
    <section
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      role="group"
      aria-disabled="true"
      className="rounded-xl border border-dashed border-[#e0e3dc] bg-white/55 px-3 py-3"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#f2f3ef] text-[#7a827b]">
          <FeatureIcon name={feature.icon} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
            <h3 id={titleId} className="text-[13px] font-semibold text-[#59625b]">
              {feature.title}
            </h3>
            <StatusBadge tone="unavailable">{ar.unavailableStatus}</StatusBadge>
          </div>
          <p id={descriptionId} className="mt-1 text-xs leading-5 text-[#828982]">
            {feature.description}
          </p>
        </div>
      </div>
    </section>
  );
}

/** Arabic side panel showing the selected coordinate and honest feature states. */
export function LocationPanel({ location }: LocationPanelProps) {
  return (
    <aside
      aria-labelledby="panel-title"
      className="flex h-full min-h-0 flex-col bg-[#fbfaf7]"
    >
      <header className="shrink-0 border-b border-[#e8e8e1] px-4 py-4 md:px-5">
        <p className="text-[10px] font-bold tracking-[0.16em] text-[#879087]">{ar.sidebarEyebrow}</p>
        <div className="mt-1 flex items-center justify-between gap-3">
          <h1 id="panel-title" className="text-lg font-bold text-[#203b30]">
            {ar.selectedLocationTitle}
          </h1>
          <span className="rounded-lg border border-[#e5e6df] bg-white px-2 py-1 text-[10px] font-semibold text-[#758077]">
            01
          </span>
        </div>
        <p className="mt-1 text-xs leading-5 text-[#747d75]">{ar.sidebarIntro}</p>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 md:px-5">
        <section
          aria-labelledby="location-title"
          aria-live="polite"
          className="flex flex-col gap-3"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold tracking-[0.14em] text-[#89928a]">
                {ar.locationStep}
              </p>
              <h2 id="location-title" className="mt-0.5 text-sm font-bold text-[#293a30]">
                {ar.selectedLocationTitle}
              </h2>
            </div>
            <StatusBadge tone={location ? "unverified" : "prototype"}>
              {location ? ar.unverifiedStatus : ar.waitingStatus}
            </StatusBadge>
          </div>

          {location === null ? (
            <div className="rounded-xl border border-dashed border-[#d8ded7] bg-white/70 p-4">
              <div className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-[#edf3ee] text-[#3a6a52]">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="size-[18px] fill-none stroke-current"
                    strokeWidth="1.7"
                  >
                    <path d="M12 21s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12Z" />
                    <circle cx="12" cy="9" r="2.2" />
                  </svg>
                </span>
                <div>
                  <p className="text-sm font-semibold text-[#34443a]">{ar.mapTab}</p>
                  <p className="mt-1 text-xs leading-5 text-[#7b847c]">{ar.emptySelection}</p>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="rounded-xl border border-[#e1e6df] bg-white p-3.5 shadow-[0_8px_24px_-22px_rgba(29,51,40,0.5)]">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#566158]">{ar.pointOnMap}</span>
                  <StatusBadge tone="unverified">{ar.unverifiedStatus}</StatusBadge>
                </div>
                <dl className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-lg bg-[#f5f6f2] p-2.5">
                    <dt className="text-[11px] text-[#758078]">
                      {ar.latitudeLabel} <span lang="en">(Latitude)</span>
                    </dt>
                    <dd
                      dir="ltr"
                      data-testid="latitude-value"
                      className="mt-1 text-end font-mono text-base font-semibold tabular-nums text-[#23372d] md:text-[17px]"
                    >
                      {formatCoordinate(location.latitude)}
                    </dd>
                  </div>
                  <div className="rounded-lg bg-[#f5f6f2] p-2.5">
                    <dt className="text-[11px] text-[#758078]">
                      {ar.longitudeLabel} <span lang="en">(Longitude)</span>
                    </dt>
                    <dd
                      dir="ltr"
                      data-testid="longitude-value"
                      className="mt-1 text-end font-mono text-base font-semibold tabular-nums text-[#23372d] md:text-[17px]"
                    >
                      {formatCoordinate(location.longitude)}
                    </dd>
                  </div>
                </dl>
              </div>

              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-[#e8d7ad] bg-[#fff8e9] p-3 text-[#714f16]"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="mt-0.5 size-[18px] shrink-0 fill-none stroke-current"
                  strokeWidth="1.7"
                >
                  <path d="M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" />
                </svg>
                <p className="text-xs font-semibold leading-5">{ar.unverifiedNotice}</p>
              </div>
              <p className="text-xs leading-5 text-[#737c74]">{ar.coordinateNotParcel}</p>
              <p className="rounded-lg bg-[#f3f4f0] px-3 py-2 text-xs leading-5 text-[#687169]">
                {ar.dataDoesNotMeanPermitted}
              </p>
            </>
          )}
        </section>

        <section aria-labelledby="future-title" className="mt-5">
          <div className="mb-2.5 flex items-center justify-between gap-3">
            <h2 id="future-title" className="text-xs font-bold text-[#59645b]">
              {ar.futureSectionsLabel}
            </h2>
            <span className="text-[10px] text-[#929991]">{ar.comingSoon}</span>
          </div>
          <div className="space-y-2">
            {futureFeatures.map((feature) => (
              <FutureFeatureCard key={feature.id} feature={feature} />
            ))}
          </div>
        </section>

        <section
          aria-labelledby="assistant-title"
          role="group"
          aria-disabled="true"
          className="mt-4 rounded-xl border border-[#dfe5de] bg-[#f2f5f1] p-3.5"
        >
          <div className="flex items-start gap-3">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#5a7664] shadow-sm">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="size-[17px] fill-none stroke-current"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 5.5A3.5 3.5 0 0 1 8.5 2h7A3.5 3.5 0 0 1 19 5.5v7a3.5 3.5 0 0 1-3.5 3.5H10l-5 4v-5.1A3.5 3.5 0 0 1 3 12V7.5a2 2 0 0 1 2-2Z" />
                <path d="M8 8h8M8 11h5" />
              </svg>
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                <h2 id="assistant-title" className="text-xs font-bold text-[#47574c]">
                  {ar.assistantTitle}
                </h2>
                <StatusBadge tone="unavailable">{ar.unavailableStatus}</StatusBadge>
              </div>
              <p className="mt-1 text-[11px] leading-5 text-[#788279]">
                {ar.assistantDescription}
              </p>
            </div>
          </div>
        </section>
      </div>

      <footer className="shrink-0 border-t border-[#e5e6df] bg-[#f7f7f3] px-4 py-3 text-[11px] leading-[1.65] text-[#747d75] md:px-5">
        <h2 className="font-bold text-[#556057]">{ar.dataSourceTitle}</h2>
        <p className="mt-1">{ar.dataSourceBody}</p>
        <p className="mt-1 font-medium text-[#5f6c61]">{ar.dataStatus}</p>
      </footer>
    </aside>
  );
}
