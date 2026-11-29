// Add a document reference to an authority layer. Handlers and docs: src/server/layers/api.ts
import { layersApi } from "@/server/layers/runtime";

export async function POST(request: Request, { params }: { params: Promise<{ authorityId: string }> }) {
  return layersApi().addDocument(request, (await params).authorityId);
}
