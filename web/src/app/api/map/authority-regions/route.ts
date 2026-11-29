// GeoJSON of every authority region, for the public map. Handlers and docs: src/server/layers/api.ts
import { connection } from "next/server";
import { layersApi } from "@/server/layers/runtime";

export async function GET() {
  await connection();
  return layersApi().mapRegions();
}
