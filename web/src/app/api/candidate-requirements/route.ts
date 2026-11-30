// Requirement sets linked to authorities: ?authorityId=…&authorityId=… . Reads the catalog only (no database).
import { connection } from "next/server";
import { candidateSetsForAuthority } from "@/lib/requirements/candidateSets";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(request: Request) {
  await connection();
  const ids = [...new Set(new URL(request.url).searchParams.getAll("authorityId"))];
  if (ids.length === 0 || ids.length > 8 || !ids.every((id) => UUID.test(id))) {
    return Response.json({ error: "invalid", message: "Pass 1 to 8 authorityId values (UUIDs)." }, { status: 400 });
  }
  const authorities = ids.flatMap((authorityId) => {
    const linked = candidateSetsForAuthority(authorityId);
    return linked ? [{ authorityId, ...linked }] : [];
  });
  return Response.json(
    { note: "بنود مستخرجة بحالة «جزئي» لم تُراجع بشرياً؛ ربطها بنطاق الجهة قرار عرض للفريق وليس إثبات انطباق.", authorities },
    { headers: { "Cache-Control": "public, max-age=300" } },
  );
}
