import Link from "next/link";
import { irqahDataset } from "@/data/irqah";
import { formatNumber } from "@/lib/proposal/evaluate";
import { ProjectProposal } from "./ProjectProposal";

/** Parcel 193 in Irqah: the one real parcel the project check can run on. */
const parcel = irqahDataset.parcels[0];

/**
 * The applicant's project check (activity, inputs, match ratio) on the home
 * page, for the real Irqah parcel. The same check stays under the parcel card
 * on `/irqah`, with the map and the compliance agent.
 */
export function HomeProposalCard() {
  const system = parcel.buildingSystem ?? null;
  return (
    <section
      aria-labelledby="home-proposal-title"
      className="flex flex-col gap-2 rounded-lg bg-white p-3 ring-1 ring-brand-200"
    >
      <h2 id="home-proposal-title" className="text-base font-bold text-brand-900">
        فحص مشروع على قطعة حقيقية
      </h2>
      <p className="text-sm leading-6 text-ink">
        عرقة · المخطط {parcel.planNumber} · القطعة {parcel.parcelNumber}
        {system && <> · نظام البناء {system.code}</>}
        {parcel.areaM2 !== null && <> · {formatNumber(parcel.areaM2)} م²</>}
      </p>
      <p className="text-xs leading-5 text-ink-muted">
        بيانات القطعة من بطاقتها في بوابة أمانة الرياض. اختر النشاط وأدخل تصوّر مشروعك لترى ما يطابق الاشتراطات.
      </p>
      <Link href="/irqah" className="w-fit text-sm font-medium text-brand-700 underline">
        عرض القطعة على الخريطة مع وكيل الامتثال ←
      </Link>
      <ProjectProposal
        systemCode={system?.code ?? null}
        systemIsDemo={system?.status === "demo"}
        parcelAreaM2={parcel.areaM2}
        landUseAr={parcel.landUse}
      />
    </section>
  );
}
