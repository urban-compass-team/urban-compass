// Which authorities' regions cover a point: ?lon=&lat=. Handlers and docs: src/server/layers/api.ts
import { connection } from "next/server";
import { layersApi } from "@/server/layers/runtime";

export async function GET(request: Request) {
  await connection();
  return layersApi().authoritiesAt(request);
}
