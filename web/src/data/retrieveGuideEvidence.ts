import villa from "./fixtures/irqah-t31-pages.json" with { type: "json" }
import residential from "./fixtures/balady-residential-pages.json" with { type: "json" }

const guides = [villa, residential]
const topics = {
  landUse: ["استخدام", "استعمال", "أنماط التطوير"],
  setbacks: ["ارتداد", "ارتدادات", "ارتد"],
  height: ["ارتفاع", "ارتفاعات", "علو"],
  floors: ["الأدوار", "الدور", "الطوابق", "الطابق", "طابقين", "دورين"],
  coverage: ["تغطية", "نسبة البناء", "نسب البناء"],
  annexes: ["ملحق", "ملاحق"],
  parking: ["موقف", "مواقف"],
  access: ["مدخل", "مداخل", "منحدر"],
  facades: ["واجهة", "واجهات"],
  fences: ["سور", "أسوار", "تسوير"],
  exceptions: ["حالات خاصة", "الحالات الخاصة", "استثناء", "المجاور", "الجار"],
}
function normalize(value: string) {
  return value.normalize("NFKC").replace(/[\u064b-\u065f\u0670ـ\s]/gu, "")
    .replace(/[أإآٱ]/gu, "ا").replace(/ى/gu, "ي").toLowerCase()
}
const residentialUses = new Set(["residential", "residential villa", "villa", "سكني", "فيلا", "فيلا سكنية"].map(normalize))
export type EvidenceQuery = {
  documentIds: readonly string[]
  use?: string
  editionIds?: readonly string[]
}
export function retrieveGuideEvidence(query: EvidenceQuery) {
  return [...new Set(query.documentIds)].map(documentId => {
    const editions = guides.filter(g => g.documentId === documentId &&
      (!query.editionIds || query.editionIds.includes(g.editionId)))
    const useMatches = !query.use || residentialUses.has(normalize(query.use))
    return {
      documentId,
      status: !editions.length ? "not-indexed" : !useMatches ? "unsupported-use" : "searched",
      editions: !useMatches ? [] : editions.map(g => {
        const pages = g.pages.filter(p => p.readable).map(p => {
          const body = normalize(p.text)
          const matches = Object.entries(topics).filter(([, words]) =>
            words.some(word => body.includes(normalize(word)))).map(([topic]) => topic)
          return { pdfPage: p.page, text: p.text, topics: matches, url: g.url + "#page=" + p.page }
        }).filter(p => p.topics.length)
        return {
          editionId: g.editionId, title: g.title, sha256: g.sha256,
          verification: "machine-extracted", pages,
          unreadablePages: g.pages.filter(p => !p.readable).map(p => p.page),
          topicsWithoutMatches: Object.keys(topics).filter(topic => !pages.some(p => p.topics.includes(topic))),
        }
      }),
    }
  })
}
