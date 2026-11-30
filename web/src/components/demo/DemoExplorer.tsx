"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import type { DemoViewModel } from "@/data/spatialIdentityDemo";
import type { SelectedLocation } from "@/lib/coordinates";
import { ringContains, type Ring } from "@/lib/demoGeometry";
import { AuthorityLayersError, AuthorityLegend } from "../map/AuthorityLegend";
import type { DemoOverlay, ViewCommand } from "../map/MapView";
import { LazyMapView } from "../map/LazyMapView";
import { RequirementsAtPointCard, useRequirementsAt } from "../map/RequirementsAtPoint";
import { useAuthorityRegions } from "../map/useAuthorityRegions";
import { useCandidateRequirements } from "./useCandidateRequirements";
import { DemoPanel, type DemoSelectionState } from "./DemoPanel";
import { DemoParcelCard } from "./DemoParcelCard";
import { VillaModal } from "./VillaModal";

const ReferenceBuildingModal = dynamic(() => import("./ReferenceBuildingModal").then(module => module.ReferenceBuildingModal), { ssr: false });

/**
 * Public demo shell: synthetic overlapping scopes + one DEMO parcel.
 * The heavy topology work happened on the server (see `demoViewModel`);
 * the client only resolves clicks with a tiny point-in-ring test.
 */
export function DemoExplorer({ model }: { model: DemoViewModel }) {
  const [selection, setSelection] = useState<DemoSelectionState>(null);
  const [location, setLocation] = useState<SelectedLocation | null>(null);
  const [show3D, setShow3D] = useState(false);
  const [showVilla, setShowVilla] = useState(false);
  const [villaModalOpen, setVillaModalOpen] = useState(false);
  const [referenceOpen, setReferenceOpen] = useState(false);
  const [view, setView] = useState<ViewCommand | null>(null);
  const authorityRegions = useAuthorityRegions();
  // "What applies here": only asked when the map has authority regions at all.
  const [clicked, setClicked] = useState<{ lon: number; lat: number } | null>(null);
  // Where the parcel card hangs on the map: the point clicked inside the parcel.
  const [parcelCardAt, setParcelCardAt] = useState<[number, number] | null>(null);
  const requirements = useRequirementsAt(clicked, (authorityRegions.data?.features.length ?? 0) > 0);

  const selectedParcel =
    selection?.kind === "parcel" ? model.parcels.find(({ id }) => id === selection.parcelId) ?? model.parcel : null;

  // Candidate requirements: the sets linked to the authority regions this parcel lies in (residential parcels only).
  const candidates = useCandidateRequirements(
    selectedParcel?.residential && authorityRegions.status === "ready" ? selectedParcel.ring : null,
    authorityRegions.data,
  );

  const overlay: DemoOverlay = useMemo(
    () => ({
      scopes: model.scopes.map(({ id, color, geometry }) => ({ id, color, geometry })),
      parcel: { id: model.parcel.id, geometry: model.parcel.geometry },
      parcels: model.parcels.map(({ id, geometry }) => ({ id, geometry })),
      parcelSelected: selectedParcel !== null,
      selectedParcelId: selectedParcel?.id ?? null,
      // 3D is offered for residential parcels only (MVP), so nothing is drawn for any other selection.
      envelope: show3D && selectedParcel?.residential ? selectedParcel.envelope : null,
      // The villa model is anchored on the primary parcel only.
      villaVisible: show3D && showVilla && Boolean(selectedParcel?.residential) && selectedParcel?.id === model.parcel.id,
    }),
    [model, selectedParcel, show3D, showVilla],
  );

  const handleSelect = (next: SelectedLocation) => {
    setLocation(next);
    setClicked({ lon: next.longitude, lat: next.latitude });
    const hit = model.parcels.find(({ ring }) => ringContains(ring as Ring, next.longitude, next.latitude));
    if (hit) {
      setSelection({ kind: "parcel", parcelId: hit.id });
      setParcelCardAt([next.longitude, next.latitude]);
      return;
    }
    setParcelCardAt(null);
    // Spatial identity of a free point: which DEMO scope boundaries contain it.
    const scopeIds = model.scopes
      .filter(({ ring }) => ringContains(ring as Ring, next.longitude, next.latitude))
      .map(({ id }) => id);
    setSelection(
      scopeIds.length > 0
        ? { kind: "point", location: next, scopeIds }
        : { kind: "outside", location: next },
    );
  };

  const goToParcel = () => setView({ ...model.views.parcel, pitch: show3D ? 55 : 0 });
  const viewScopes = () => setView({ ...model.views.scopes, pitch: 0 });
  const toggle3D = () => {
    const next = !show3D;
    setShow3D(next);
    if (!next) setShowVilla(false);
    setView({ ...model.views.parcel, pitch: next ? 55 : 0 });
  };
  const toggleVilla = () => setShowVilla((value) => !value);

  return (
    // `fixed`, below the 3.5rem AppHeader: the demo owns the rest of the viewport and its panels scroll
    // internally, so none of its (clipped) content can ever create page-level
    // scroll via wheel chaining — without locking scrolling for other routes.
    <div className="fixed inset-x-0 bottom-0 top-14 flex flex-col-reverse md:flex-row">
      <div className="h-[48dvh] shrink-0 border-t border-line md:h-full md:w-[26rem] md:border-t-0 md:border-e">
        <DemoPanel
          model={model}
          selection={selection}
          show3D={show3D}
          onToggle3D={toggle3D}
          showVilla={showVilla}
          onToggleVilla={toggleVilla}
          onOpenVillaModal={() => setVillaModalOpen(true)}
          onOpenReferenceBuilding={() => setReferenceOpen(true)}
          onGoToParcel={goToParcel}
          onViewScopes={viewScopes}
          candidates={candidates}
        />
      </div>
      <main className="relative min-h-0 flex-1">
        <LazyMapView
          selected={location}
          onSelect={handleSelect}
          overlay={overlay}
          view={view}
          authorityRegions={authorityRegions.data}
          card={parcelCardAt && selectedParcel && {
            lngLat: parcelCardAt,
            content: <DemoParcelCard parcel={selectedParcel} onClose={() => setParcelCardAt(null)} />,
          }}
        />
        <AuthorityLegend authorities={authorityRegions.data?.metadata.authorities ?? []} />
        {authorityRegions.status === "error" && <AuthorityLayersError onRetry={authorityRegions.retry} />}
        <RequirementsAtPointCard state={requirements} onClose={() => setClicked(null)} />
      </main>
      {villaModalOpen && <VillaModal onClose={() => setVillaModalOpen(false)} />}
      {referenceOpen && <ReferenceBuildingModal onClose={() => setReferenceOpen(false)} />}
    </div>
  );
}
