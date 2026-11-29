// Regions of authority layers. Handlers and docs: src/server/layers/api.ts
import { connection } from "next/server";
import { layersApi } from "@/server/layers/runtime";

export async function GET(request: Request) {
  await connection();
  return layersApi().listRegions(request);
}

export async function POST(request: Request) {
  return layersApi().createRegion(request);
}
