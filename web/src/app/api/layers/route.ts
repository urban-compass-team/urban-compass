// Authority layers. Handlers and docs: src/server/layers/api.ts
import { connection } from "next/server";
import { layersApi } from "@/server/layers/runtime";

export async function GET() {
  await connection();
  return layersApi().listLayers();
}

export async function POST(request: Request) {
  return layersApi().createLayer(request);
}
