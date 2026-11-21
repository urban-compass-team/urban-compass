import { indexedGuides, linkedGuides } from "./guide-index/catalog"

const topics = {
  landUse: ["استخدام", "استعمال", "أنماط التطوير", "land use", "occupancy"],
  setbacks: ["ارتداد", "ارتدادات", "ارتد", "setback"],
  height: ["ارتفاع", "ارتفاعات", "علو", "height"],
  floors: ["الأدوار", "الدور", "الطوابق", "الطابق", "طابقين", "دورين", "storeys", "stories", "floors"],
  coverage: ["تغطية", "نسبة البناء", "نسب البناء", "lot coverage"],
  annexes: ["ملحق", "ملاحق", "annex"],
  parking: ["موقف", "مواقف", "parking"],
  access: ["مدخل", "مداخل", "منحدر", "access"],
  facades: ["واجهة", "واجهات", "facade"],
  fences: ["سور", "أسوار", "تسوير", "fence"],
  exceptions: ["حالات خاصة", "الحالات الخاصة", "استثناء", "المجاور", "الجار", "exception"],
  permits: ["ترخيص", "تراخيص", "تصريح", "permit"],
  heritage: ["تراث", "آثار", "heritage", "archaeological"],
  environment: ["تلوث", "محمية", "فيضانات", "سيول", "بيئية", "flood", "pollution", "protected area"],
  safety: ["السلامة", "الحريق", "fire", "structural"],
}
type Topic = keyof typeof topics

function normalize(value: string) {
  return value.normalize("NFKC").replace(/[\u064b-\u065f\u0670ـ\s]/gu, "")
    .replace(/[أإآٱ]/gu, "ا").replace(/ى/gu, "ي").toLowerCase()
}

const topicTerms = (Object.keys(topics) as Topic[]).map(topic => ({
  topic,
  terms: topics[topic].map(normalize),
}))

export type EvidenceQuery = {
  documentIds: readonly string[]
  use?: string
  editionIds?: readonly string[]
  /** Include readable pages without a recognized topic for full-source review. */
  includeAllPages?: boolean
}

export function retrieveGuideEvidence(query: EvidenceQuery) {
  return [...new Set(query.documentIds)].map(documentId => {
    const available = indexedGuides.filter(g => g.documentId === documentId || g.aliases?.includes(documentId))
    const linked = linkedGuides.filter(g => g.documentId === documentId || g.aliases?.includes(documentId))
    const editions = available.filter(g => !query.editionIds || query.editionIds.includes(g.editionId))
    return {
      documentId,
      use: query.use ?? null,
      status: editions.length ? "searched" : "not-indexed",
      reason: editions.length ? null : available.length || linked.length
        ? "requested-source-or-edition-unavailable" : "unknown-document",
      availableEditions: available.map(g => g.editionId),
      unindexedSources: linked.filter(g => !query.editionIds || !g.editionId || query.editionIds.includes(g.editionId))
        .map(({ title, url, editionId, reason }) => ({ title, url, editionId, reason })),
      editions: editions.map(g => {
        const pages = g.pages.filter(p => p.readable).map(p => {
          const body = normalize(p.text)
          const matches = topicTerms.filter(({ terms }) => terms.some(term => body.includes(term)))
            .map(({ topic }) => topic)
          return {
            pdfPage: p.page, text: p.text, topics: matches,
            extraction: p.extraction, url: g.url.split("#")[0] + "#page=" + p.page,
          }
        })
        return {
          editionId: g.editionId, title: g.title, url: g.url, sha256: g.sha256,
          verification: "machine-extracted",
          totalPages: g.pages.length,
          pages: query.includeAllPages ? pages : pages.filter(p => p.topics.length),
          unreadablePages: g.pages.filter(p => !p.readable).map(p => p.page),
          unclassifiedPages: pages.filter(p => !p.topics.length).map(p => p.pdfPage),
          topicsWithoutMatches: topicTerms.filter(({ topic }) => !pages.some(p => p.topics.includes(topic)))
            .map(({ topic }) => topic),
        }
      }),
    }
  })
}
