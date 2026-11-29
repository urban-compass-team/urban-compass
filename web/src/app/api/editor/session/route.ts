// Editor sign-in state (GET), sign in (POST), sign out (DELETE). Docs: src/server/auth/editorSession.ts
import { connection } from "next/server";
import { layersApi } from "@/server/layers/runtime";

export async function GET(request: Request) {
  await connection();
  return layersApi().session.get(request);
}

export async function POST(request: Request) {
  return layersApi().session.signIn(request);
}

export async function DELETE() {
  return layersApi().session.signOut();
}
