// One requirement set with its records: ?type= narrows to a development type. Docs: src/server/requirements/api.ts
import { requirementsApi } from "@/server/requirements/api";

export async function GET(request: Request, { params }: { params: Promise<{ setId: string }> }) {
  return requirementsApi.get(request, (await params).setId);
}
