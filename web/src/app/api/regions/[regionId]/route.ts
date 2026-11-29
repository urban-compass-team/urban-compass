// One region. Handlers and docs: src/server/layers/api.ts
import { layersApi } from "@/server/layers/runtime";

type Context = { params: Promise<{ regionId: string }> };

export async function PATCH(request: Request, { params }: Context) {
  return layersApi().updateRegion(request, (await params).regionId);
}

export async function DELETE(request: Request, { params }: Context) {
  return layersApi().deleteRegion(request, (await params).regionId);
}
