import { ar } from "@/content/ar";
import { appliesToActivity } from "@/data/activity";
import type { DemoViewModel } from "@/data/spatialIdentityDemo";
import { formatCoordinate, type SelectedLocation } from "@/lib/coordinates";
import { ExplainBox } from "./ExplainBox";
import { CandidateList } from "../proposal/CandidateRequirements";
import { DemoParcelProposal } from "../proposal/DemoParcelProposal";
import type { ParcelCandidates } from "./useCandidateRequirements";
import { StatusChip } from "./StatusChip";

type ScopeView = DemoViewModel["scopes"][number];
type CandidateDocument = ScopeView["candidateDocuments"][number];

export type DemoSelectionState =
  | { kind: "parcel"; parcelId: string }
  | { kind: "point"; location: SelectedLocation; scopeIds: string[] }
  | { kind: "outside"; location: SelectedLocation }
  | null;

export type DemoPanelProps = {
  model: DemoViewModel;
  selection: DemoSelectionState;
  show3D: boolean;
  onToggle3D: () => void;
  showVilla: boolean;
  onToggleVilla: () => void;
  onOpenVillaModal: () => void;
  onOpenReferenceBuilding: () => void;
  onGoToParcel: () => void;
  onViewScopes: () => void;
  /** Requirement sets linked to the authority regions of the selected parcel; null when the map has no regions. */
  candidates?: ParcelCandidates | null;
};

const spatialLabel = (spatial: "inside" | "partial" | "outside" | "unknown") =>
  ar.demo.spatial[spatial];

const spatialOrder = { inside: 0, partial: 1, unknown: 2, outside: 3 } as const;

function CandidateDocuments({ documents }: { documents: CandidateDocument[] }) {
  if (documents.length === 0) return null;
  return (
    <div className="flex flex-col gap-1.5 border-s-2 border-line ps-2">
      <p className="text-[11px] font-bold text-ink-muted">{ar.demo.candidateDocsTitle}</p>
      <ul className="flex flex-col gap-1.5">
        {documents.map((doc) => (
          <li key={doc.id} className="flex flex-col gap-0.5 text-xs leading-5">
            <span className="font-medium text-ink">
              {doc.titleAr}
              {doc.issuerAr ? ` — ${doc.issuerAr}` : ""}
            </span>
            {doc.editionLabel && (
              <span className="text-ink-muted">
                {ar.demo.editionObservedLabel}: {doc.editionLabel}
              </span>
            )}
            <span className="flex items-center gap-2">
              <a
                href={doc.officialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-brand-800 underline underline-offset-2 hover:text-brand-700"
              >
                {ar.demo.openOfficialSource}
              </a>
              <StatusChip status={doc.status} />
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function CoordinateCards({ location }: { location: SelectedLocation }) {
  return (
    <dl className="grid grid-cols-2 gap-3">
      <div className="rounded-lg bg-white p-3 ring-1 ring-line">
        <dt className="text-xs text-ink-muted">{ar.latitudeLabel}</dt>
        <dd dir="ltr" className="mt-1 text-end font-mono text-base font-semibold tabular-nums text-ink">
          {formatCoordinate(location.latitude)}
        </dd>
      </div>
      <div className="rounded-lg bg-white p-3 ring-1 ring-line">
        <dt className="text-xs text-ink-muted">{ar.longitudeLabel}</dt>
        <dd dir="ltr" className="mt-1 text-end font-mono text-base font-semibold tabular-nums text-ink">
          {formatCoordinate(location.longitude)}
        </dd>
      </div>
    </dl>
  );
}

function ScopeLegend({ model }: { model: DemoViewModel }) {
  if (model.scopes.length === 0) {
    return (
      <div role="status" className="flex flex-col gap-1 rounded-lg bg-warning-50 p-3 ring-1 ring-warning-600/40">
        <h3 className="text-sm font-bold text-warning-900">{ar.demo.noScopesTitle}</h3>
        <p className="text-xs leading-5 text-warning-900">{ar.demo.noScopesBody}</p>
      </div>
    );
  }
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

function DocumentRegister({ model }: { model: DemoViewModel }) {
  return (
    <details className="rounded-lg bg-white p-3 ring-1 ring-line">
      <summary className="cursor-pointer text-sm font-bold text-ink">
        {ar.demo.documentsTitle} ({model.documents.length.toLocaleString("ar-SA")})
      </summary>
      <p className="mt-2 text-xs leading-5 text-ink-muted">{ar.demo.documentsBody}</p>
      <ul className="mt-2 flex flex-col gap-3">
        {model.documents.map((doc) => (
          <li key={doc.id} className="flex flex-col gap-1 border-t border-line pt-2 text-xs leading-5">
            <span className="flex items-start justify-between gap-2">
              <span className="font-bold text-ink">{doc.titleAr}</span>
              <StatusChip status={doc.status} />
            </span>
            <span className="text-ink-muted">
              {doc.issuerAr}
              {doc.editionLabel ? ` — ${doc.editionLabel}` : ""}
            </span>
            <span className="text-ink-muted">
              {ar.demo.publisherScopeLabel}: {doc.scopeAsPublishedAr}
            </span>
            <span className="text-warning-900">
              {ar.demo.missingEvidenceLabel}: {doc.missingEvidenceAr}
            </span>
            <a
              href={doc.officialUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-fit font-medium text-brand-800 underline underline-offset-2 hover:text-brand-700"
            >
              {ar.demo.openOfficialSource}
            </a>
          </li>
        ))}
      </ul>
    </details>
  );
}

/** Arabic sidebar for the public demo journey. Purely presentational. */
export function DemoPanel({
  model,
  selection,
  show3D,
  onToggle3D,
  showVilla,
  onToggleVilla,
  onOpenVillaModal,
  onOpenReferenceBuilding,
  onGoToParcel,
  onViewScopes,
  candidates = null,
}: DemoPanelProps) {
  const candidateCount = candidates?.groups.reduce((sum, { sets }) => sum + sets.reduce((n, { requirements }) => n + requirements.length, 0), 0) ?? 0;
  // MVP: residential land only, so the candidate clauses are the residential ones.
  const clauses = model.clauses.filter(({ appliesTo }) => appliesToActivity(appliesTo, "residential"));
  // The selected parcel (any of the synthetic ones); scope relations and the 3D envelope are its own.
  const selectedParcel =
    (selection?.kind === "parcel" && model.parcels.find(({ id }) => id === selection.parcelId)) || model.parcel;
  const isPrimaryParcel = selectedParcel.id === model.parcel.id;
  // The land use on the parcel card decides what is offered: requirements, the
  // 3D model and the project check appear for residential parcels only.
  const residentialSelected = selection?.kind === "parcel" && selectedParcel.residential;
  const envelope = selectedParcel.envelope;
  const sortedScopes = model.scopes
    .map((scope) => ({ ...scope, ...selectedParcel.identity[scope.id] }))
    .sort((a, b) => spatialOrder[a.spatial] - spatialOrder[b.spatial]);
  const pointScopes =
    selection?.kind === "point"
      ? model.scopes.filter(({ id }) => selection.scopeIds.includes(id))
      : [];

  const explainLocation =
    selection?.kind === "point" || selection?.kind === "outside" ? selection.location : undefined;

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
        {model.scopes.length > 0 && (
          <button
            type="button"
            onClick={onViewScopes}
            className="rounded-lg bg-white px-3 py-2 text-sm font-medium text-brand-800 ring-1 ring-brand-200 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
          >
            {ar.demo.viewScopes}
          </button>
        )}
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
          <CoordinateCards location={selection.location} />
          <p className="text-xs leading-5 text-ink-muted">{ar.unverifiedNotice}</p>
        </section>
      )}

      {selection?.kind === "point" && (
        <section aria-live="polite" aria-labelledby="point-card-title" className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 id="point-card-title" className="text-base font-bold text-ink">
              {ar.demo.pointCardTitle}
            </h2>
            <StatusChip status="demo" />
          </div>
          <p className="text-xs leading-5 text-ink-muted">{ar.demo.pointCardBody}</p>
          <CoordinateCards location={selection.location} />
          <ul className="flex flex-col gap-2">
            {pointScopes.map((scope) => (
              <li
                key={scope.id}
                data-testid={`point-scope-${scope.id}`}
                className="flex flex-col gap-1.5 rounded-lg bg-white p-3 ring-1 ring-line"
              >
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="size-3 shrink-0 rounded-sm"
                    style={{ backgroundColor: scope.color }}
                  />
                  <span className="text-sm font-bold text-ink">{scope.nameAr}</span>
                </div>
                <p className="text-xs leading-5 text-ink-muted">{scope.roleAr}</p>
                <p className="text-xs leading-5 text-warning-900">{ar.demo.boundaryDemoNote}</p>
                <CandidateDocuments documents={scope.candidateDocuments} />
              </li>
            ))}
          </ul>
          <p className="text-xs leading-5 text-ink-muted">{ar.unverifiedNotice}</p>
        </section>
      )}

      {selection?.kind === "parcel" && (
        <div aria-live="polite" className="flex flex-col gap-4">
          <section aria-labelledby="identity-title" className="flex flex-col gap-2">
            <h2 id="identity-title" className="text-base font-bold text-ink">
              {ar.demo.identityTitle}
            </h2>
            <p className="text-xs leading-5 text-ink-muted">{ar.demo.identityBody}</p>
            <ul className="flex flex-col gap-2">
              {sortedScopes.map((scope) => (
                <li key={scope.id} className="flex flex-col gap-1.5 rounded-lg bg-white p-3 ring-1 ring-line">
                  <div className="flex items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="size-3 shrink-0 rounded-sm"
                      style={{ backgroundColor: scope.color }}
                    />
                    <span className="text-sm font-bold text-ink">{scope.nameAr}</span>
                  </div>
                  <p className="text-xs leading-5 text-ink-muted">
                    {scope.roleAr}
                    {scope.documentTitle ? ` — ${scope.documentTitle}` : ""}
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
                  {scope.spatial !== "outside" && (
                    <CandidateDocuments documents={scope.candidateDocuments} />
                  )}
                </li>
              ))}
            </ul>
            <p className="text-xs leading-5 text-ink-muted">{ar.demo.precedenceNote}</p>
          </section>

          {!residentialSelected && (
            <p role="note" className="rounded-lg border-s-4 border-warning-600 bg-warning-50 p-3 text-sm font-medium leading-6 text-warning-900">
              {ar.demo.residentialOnlyNote}
            </p>
          )}

          {residentialSelected && (
            <>
              <section aria-labelledby="clauses-title" className="flex flex-col gap-2">
                <h2 id="clauses-title" className="text-base font-bold text-ink">
                  {ar.demo.clausesTitle} ({(candidates ? candidateCount : clauses.length).toLocaleString("ar-SA")})
                </h2>
                {/* With authority regions on the map, candidates are the records linked to the parcel's regions. */}
                {candidates && <CandidateList candidates={candidates} />}
                {!candidates && clauses.length === 0 && <p className="text-xs leading-5 text-ink-muted">{ar.demo.clausesEmpty}</p>}
                <ul className="flex flex-col gap-2">
                  {clauses.map((clauseItem) => (
                    <li key={clauseItem.id} className="flex flex-col gap-1.5 rounded-lg bg-white p-3 ring-1 ring-line">
                      <p className="text-sm font-medium leading-6 text-ink">{clauseItem.summary}</p>
                      <p className="text-xs leading-5 text-ink-muted">
                        {clauseItem.documentTitle}
                        {clauseItem.issuer ? ` — ${clauseItem.issuer}` : ""} — {ar.demo.editionLabel}
                        {clauseItem.page !== null ? ` — ${ar.demo.pageAbbrev}${clauseItem.page}` : ""}
                      </p>
                      {clauseItem.noteAr && (
                        <p className="rounded-md bg-warning-50 p-2 text-xs font-medium leading-5 text-warning-900">
                          {clauseItem.noteAr}
                        </p>
                      )}
                      <StatusChip status={clauseItem.status} />
                    </li>
                  ))}
                </ul>
              </section>

              {/* Offer the 3D view only when an envelope actually exists to draw. */}
              {envelope && (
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
                      {ar.demo.massingNote(envelope.setbackM, envelope.heightM)}
                    </p>
                  )}
                  {show3D && isPrimaryParcel && (
                    <>
                      <button
                        type="button"
                        aria-pressed={showVilla}
                        onClick={onToggleVilla}
                        className="w-fit rounded-lg bg-white px-3 py-2 text-sm font-medium text-brand-800 ring-1 ring-brand-200 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
                      >
                        {showVilla ? ar.demo.hideVilla : ar.demo.showVilla}
                      </button>
                      {showVilla && (
                        <p role="note" className="rounded-lg bg-violet-50 p-2 text-xs font-medium leading-5 text-violet-900 ring-1 ring-violet-200">
                          {ar.demo.villaNote}
                        </p>
                      )}
                    </>
                  )}
                </section>
              )}

              <section aria-labelledby="villa-popup-title" className="flex flex-col gap-2">
                <h2 id="villa-popup-title" className="sr-only">
                  {ar.demo.villaModalTitle}
                </h2>
                <button
                  type="button"
                  onClick={onOpenVillaModal}
                  className="w-fit rounded-lg bg-white px-3 py-2 text-sm font-medium text-brand-800 ring-1 ring-brand-200 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
                >
                  {ar.demo.openVillaModal}
                </button>
                <button
                  type="button"
                  onClick={onOpenReferenceBuilding}
                  className="w-fit rounded-lg bg-brand-700 px-3 py-2 text-sm font-medium text-white hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
                >
                  {ar.referenceBuilding.open}
                </button>
              </section>

              <DemoParcelProposal parcel={selectedParcel} candidates={candidates} />
            </>
          )}
        </div>
      )}

      {/* The explanation agent sits below the applicant's inputs. A free point
          sends its coordinates; otherwise the question is about the demo parcel. */}
      <ExplainBox
        key={explainLocation ? `${explainLocation.longitude},${explainLocation.latitude}` : selectedParcel.id}
        activity="residential"
        location={explainLocation}
        parcelId={explainLocation || isPrimaryParcel ? undefined : selectedParcel.id}
      />

      <DocumentRegister model={model} />

      <footer className="mt-auto flex flex-col gap-1.5 border-t border-line pt-4 text-xs leading-5 text-ink-muted">
        <h2 className="font-bold text-ink">{ar.dataSourceTitle}</h2>
        <p>{ar.dataSourceBody}</p>
        <p className="font-medium">{ar.dataStatus}</p>
      </footer>
    </aside>
  );
}
