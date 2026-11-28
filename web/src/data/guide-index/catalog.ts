import guide0 from "./antiquities-museums-urban-heritage-law-unesco-archived-copy.json" with { type: "json" }
import guide1 from "./balady-residential-publisher-copy.json" with { type: "json" }
import guide2 from "./dgda-architectural-submission-archived-copy.json" with { type: "json" }
import guide3 from "./dgda-municipal-licensing-v1.json" with { type: "json" }
import guide4 from "./momah-residential-building-requirements-archived-copy.json" with { type: "json" }
import guide5 from "./protected-areas-regulation-archived-copy.json" with { type: "json" }
import guide6 from "./riyadh-central-commercial-spine-vol-1-archived-copy.json" with { type: "json" }
import guide7 from "./riyadh-land-subdivision-manual-2026-v1.0.json" with { type: "json" }
import guide8 from "./wadi-hanifa-t31-2024-v3.0.json" with { type: "json" }
import guide9 from "./wadi-hanifah-t2-2-2025-v4.0.json" with { type: "json" }
import guide10 from "./wadi-hanifah-t4-2-archived-copy.json" with { type: "json" }
import guide11 from "./water-media-protection-regulation-archived-copy.json" with { type: "json" }

type IndexedGuide = {
  documentId: string; editionId: string; title: string; url: string; sha256: string
  aliases?: readonly string[]
  pages: readonly { page: number; text: string; readable: boolean; extraction: string }[]
}

export const indexedGuides: readonly IndexedGuide[] = [
  guide0,
  { ...guide1, aliases: ["balady-residential-building-requirements", "IRQ-03-2024"] },
  guide2,
  guide3,
  guide4,
  guide5,
  { ...guide6, aliases: ["SRC-01"] },
  guide7,
  guide8,
  guide9,
  guide10,
  guide11,
]

type LinkedGuide = { documentId: string; title: string; url?: string; reason: string; editionId: string | null; aliases?: readonly string[] }
export const linkedGuides: readonly LinkedGuide[] = [
  {
    "documentId": "wadi-hanifa-t31",
    "title": "T3.1 municipal older edition",
    "url": "https://eservices.alriyadh.gov.sa/Documents/BuildingCodes/T3.1%20v2.2.pdf",
    "reason": "municipal PDF returned HTTP 503",
    "editionId": "wadi-hanifa-t31-2021-v2.0"
  },
  {
    "documentId": "riyadh-central-commercial-spine-vol-2",
    "title": "Central Commercial Spine Vol. II",
    "url": "https://www.rcrc.gov.sa/publications/",
    "reason": "repository provides catalogue only",
    "editionId": null
  },
  {
    "documentId": "sbc-201",
    "title": "Saudi Building Code SBC 201",
    "url": "https://www.sbc.gov.sa/ar/BC/Pages/BuildingCode/BCDetails.aspx?codeId=201&year=2024",
    "reason": "edition catalogue, no archived code text",
    "editionId": null
  },
  {
    "documentId": "sbc-1101-1102",
    "title": "Saudi Residential Building Code",
    "url": "https://sbc.gov.sa/En/BC/Pages/BuildingCode/BCDetails.aspx?codeId=1101&year=2024",
    "reason": "edition catalogue, no archived code text",
    "editionId": null
  },
  {
    "documentId": "sports-boulevard-design-code",
    "title": "Sports Boulevard Design Code",
    "url": "https://sportsboulevard.sa/en/design-code",
    "reason": "parcel lookup and catalogue, no archived guide",
    "editionId": null
  },
  {
    "documentId": "wadi-hanifah-existing-buildings",
    "title": "Wadi Hanifah existing-building adaptation guide",
    "url": "https://www.rcrc.gov.sa/publications/existing-buildings/",
    "reason": "publication link, no archived guide",
    "editionId": null
  },
  {
    "documentId": "real-estate-balance-program-villa-design",
    "title": "Real Estate Balance Program villa guides A–D",
    "url": "https://www.rcrc.gov.sa/publications/real-estate-balance-program-design-guide-villa-type-a-2/",
    "reason": "publication link, no archived guides",
    "editionId": null
  },
  {
    "documentId": "riyadh-construction-dust",
    "title": "Riyadh construction-dust guidance",
    "url": "https://www.rcrc.gov.sa/publications/mitigating-fugitive-dust-emissions-from-construction-activities-in-riyadh-2/",
    "reason": "publication link, no archived guide",
    "editionId": null
  },
  {
    "documentId": "gacar-part-77",
    "title": "GACAR Part 77",
    "url": "https://gaca.gov.sa/-/media/Files/PDF/LawsAndRegulation/Aviation-Safety-and-Environmental-Sustainability/GACAR-Safety-Regulations/Part-077---Safe-Efficient-Use-and-Preservation-of-the-Navigable-Airspace.pdf?as=0&hash=DFEDF596081409DB37ABD48BD642D32F",
    "reason": "source register reports download error",
    "editionId": null
  },
  {
    "documentId": "heritage-commission-pdf",
    "title": "Heritage Commission law PDF package",
    "url": "https://heritage.moc.gov.sa/-/media/Project/Ministries/Commission/heritage/Law-of-Antiquities-v2.pdf",
    "reason": "source register reports download error",
    "editionId": null
  },
  {
    "documentId": "environment-law",
    "title": "Saudi Environment Law",
    "url": "https://laws.boe.gov.sa/BoeLaws/Laws/LawDetails/63831ff6-63d9-4212-8b54-abf800e146bd/1",
    "reason": "online text only",
    "editionId": null
  },
  {
    "documentId": "heritage-implementing-regulation",
    "title": "Heritage implementing regulation",
    "url": "https://www.uqn.gov.sa/details?p=19022",
    "reason": "online text only",
    "editionId": null
  }
]
