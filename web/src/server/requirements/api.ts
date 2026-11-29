/**
 * Read-only HTTP API over the requirements catalog (static data, built from
 * the repository's requirement files; see src/lib/requirements/buildCatalog.ts).
 *
 *   GET /api/requirement-sets                    every set, without its records
 *   GET /api/requirement-sets/:setId[?type=id]   one set with its records,
 *                                                optionally narrowed to a development type
 */
import {
  requirementSet,
  requirementSetSummaries,
  requirementsOf,
  summarizeSet,
} from "@/lib/requirements/catalog";

const NOTE =
  "بنود مستخرجة من ملفات PDF رفعها الفريق: قيم وأرقام صفحات وصياغة مختصرة فقط، وكلها «جزئي» حتى تُراجع على الصفحة الأصلية. " +
  "لا تُطبق على قطعة إلا بعد إثبات تصنيفها والإصدار المعتمد.";

const headers = { "Cache-Control": "public, max-age=300" };

export const requirementsApi = {
  list(): Response {
    return Response.json({ note: NOTE, sets: requirementSetSummaries() }, { headers });
  },

  get(request: Request, setId: string): Response {
    const set = requirementSet(setId);
    if (!set) return Response.json({ error: "not_found", message: "Unknown requirement set." }, { status: 404, headers });
    const type = new URL(request.url).searchParams.get("type")?.trim() || undefined;
    return Response.json({
      note: NOTE,
      set: summarizeSet(set),
      developmentType: type ?? null,
      requirements: requirementsOf(set.id, type),
    }, { headers });
  },
};
