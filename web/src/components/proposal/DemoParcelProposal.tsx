import { ar } from "@/content/ar";
import type { DemoViewModel } from "@/data/spatialIdentityDemo";
import { formatNumber } from "@/lib/proposal/evaluate";
import type { ParcelCandidates } from "../demo/useCandidateRequirements";
import { ProjectProposal } from "./ProjectProposal";

/**
 * The applicant's project check (activity, inputs, match ratio) for the
 * selected synthetic parcel. Rendered for residential parcels only. The
 * building system it checks against is an invented assumption, and
 * `ProjectProposal` says so above the form.
 */
export function DemoParcelProposal({ parcel, candidates = null }: {
  parcel: DemoViewModel["parcels"][number];
  /** Candidate requirement sets from the authority regions; null when the map has no regions. */
  candidates?: ParcelCandidates | null;
}) {
  const systemCode = parcel.facts?.buildingSystem ?? null;
  return (
    <section
      aria-labelledby="demo-proposal-title"
      className="flex flex-col gap-2 rounded-lg bg-white p-3 ring-1 ring-brand-200"
    >
      <h2 id="demo-proposal-title" className="text-base font-bold text-brand-900">
        {ar.demo.proposalTitle}
      </h2>
      <p className="text-sm leading-6 text-ink">
        <span dir="ltr">{parcel.id}</span> · {ar.demo.parcelPlace}
        {systemCode && (
          <>
            {" "}· {ar.demo.buildingSystemLabel} <span dir="ltr">{systemCode}</span>
          </>
        )}{" "}
        · {formatNumber(parcel.approxAreaM2)} {ar.demo.areaUnit}
      </p>
      <p className="text-xs leading-5 text-ink-muted">{ar.demo.proposalBody}</p>
      {/* Keyed by parcel: inputs typed for one parcel never carry over to another. */}
      <ProjectProposal
        key={parcel.id}
        systemCode={systemCode}
        systemIsDemo
        parcelAreaM2={parcel.approxAreaM2}
        parcelFrontageM={parcel.frontageM}
        landUseAr={parcel.landUse.valueAr}
        candidates={candidates}
      />
    </section>
  );
}
