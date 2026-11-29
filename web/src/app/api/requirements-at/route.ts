// Point → regions → documents → requirement sets: ?lon=&lat=. Handlers and docs: src/server/layers/api.ts
import { connection } from "next/server";
import { layersApi } from "@/server/layers/runtime";

export async function GET(request: Request) {
  await connection();
  return layersApi().requirementsAt(request);
}
