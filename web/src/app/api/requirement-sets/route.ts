// Every requirement set (static catalog, no records). Handlers and docs: src/server/requirements/api.ts
import { requirementsApi } from "@/server/requirements/api";

export async function GET() {
  return requirementsApi.list();
}
