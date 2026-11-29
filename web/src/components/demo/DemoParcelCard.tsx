import { ar } from "@/content/ar";
import type { DemoViewModel } from "@/data/spatialIdentityDemo";
import { StatusChip } from "./StatusChip";

/**
 * The demo parcel's card. Shown on the map, just below the point the user
 * clicked inside the parcel (see `MapView`'s `card` prop).
 */
export function DemoParcelCard({ parcel, onClose }: { parcel: DemoViewModel["parcels"][number]; onClose: () => void }) {
  const { facts, landUse } = parcel;
  const building = !facts
    ? null
    : facts.building === "vacant"
      ? ar.demo.buildingVacant
      : facts.building === "existing"
        ? ar.demo.buildingExisting(facts.existingFloors)
        : ar.demo.buildingUncertain;
  return (
    <section
      dir="rtl"
      aria-labelledby="parcel-card-title"
      className="flex w-64 max-w-[80vw] cursor-default flex-col gap-2 rounded-lg bg-white p-3 text-start shadow-lg ring-1 ring-line"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id="parcel-card-title" className="text-sm font-bold text-ink">
          {ar.demo.parcelCardTitle}
        </h2>
        <div className="flex items-center gap-1.5">
          <StatusChip status="demo" />
          <button
            type="button"
            onClick={onClose}
            aria-label={ar.demo.parcelCardClose}
            className="grid size-6 place-items-center rounded-md text-base leading-none text-ink-muted hover:bg-surface focus-visible:outline-2 focus-visible:outline-brand-700"
          >
            ×
          </button>
        </div>
      </div>
      <dl className="flex flex-col gap-1 text-xs leading-5">
        <div className="flex justify-between gap-2">
          <dt className="text-ink-muted">{ar.demo.parcelIdLabel}</dt>
          <dd className="font-mono font-semibold text-ink" dir="ltr">
            {parcel.id}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-ink-muted">{ar.demo.parcelPlaceLabel}</dt>
          <dd className="font-semibold text-ink">{ar.demo.parcelPlace}</dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-ink-muted">{ar.demo.approxAreaLabel}</dt>
          <dd className="shrink-0 font-semibold tabular-nums text-ink">
            {parcel.approxAreaM2.toLocaleString("ar-SA")} {ar.demo.areaUnit}
          </dd>
        </div>
        <div className="flex justify-between gap-2">
          <dt className="text-ink-muted">{ar.demo.frontageLabel}</dt>
          <dd className="shrink-0 font-semibold tabular-nums text-ink">
            {parcel.frontageM.toLocaleString("ar-SA")} {ar.demo.lengthUnit}
          </dd>
        </div>
        <div className="flex items-center justify-between gap-2">
          <dt className="text-ink-muted">{ar.demo.landUseLabel}</dt>
          <dd className="flex items-center gap-1.5">
            {landUse.valueAr && <span className="font-semibold text-ink">{landUse.valueAr}</span>}
            <StatusChip status={landUse.valueAr ? "demo" : "unknown"} />
          </dd>
        </div>
        {facts && (
          <>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">{ar.demo.buildingLabel}</dt>
              <dd className="font-semibold text-ink">{building}</dd>
            </div>
            {facts.buildingSystem && (
              <div className="flex items-center justify-between gap-2">
                <dt className="text-ink-muted">{ar.demo.buildingSystemLabel}</dt>
                <dd className="flex items-center gap-1.5">
                  <span className="font-semibold text-ink" dir="ltr">
                    {facts.buildingSystem}
                  </span>
                  <StatusChip status="demo" />
                </dd>
              </div>
            )}
            {facts.streetWidthM !== null && (
              <div className="flex justify-between gap-2">
                <dt className="text-ink-muted">{ar.demo.streetWidthLabel}</dt>
                <dd className="shrink-0 font-semibold tabular-nums text-ink">
                  {facts.streetWidthM.toLocaleString("ar-SA")} {ar.demo.lengthUnit}
                  {facts.corner && ` · ${ar.demo.cornerParcel}`}
                </dd>
              </div>
            )}
          </>
        )}
      </dl>
      {!parcel.residential && (
        <p role="note" className="rounded-md bg-warning-50 p-2 text-xs font-medium leading-5 text-warning-900 ring-1 ring-warning-600/40">
          {ar.demo.residentialOnlyNote}
        </p>
      )}
      <p className="text-xs leading-5 text-ink-muted">{facts ? ar.demo.parcelFactsNote : ar.demo.parcelCardNote}</p>
    </section>
  );
}
