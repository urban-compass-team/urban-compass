import Link from "next/link";
import { arLayers } from "@/content/arLayers";
import { EditorSessionBox } from "./EditorSessionBox";
import type { SessionInfo } from "./layersClient";

type Props = {
  session: SessionInfo | null;
  sessionFailed: boolean;
  onSignIn: (name: string, passcode: string) => Promise<string | null>;
};

const noop = () => {};

/**
 * Shown instead of the editor until a team editor signs in. The drawing tools,
 * layers panel and map stay hidden from everyone else; saving is still enforced
 * on the server (session cookie + passcode), this only keeps the UI out of view.
 */
export function EditorGate({ session, sessionFailed, onSignIn }: Props) {
  return (
    <main className="flex min-h-full items-start justify-center bg-surface px-4 py-10">
      <section aria-labelledby="editor-gate-title" className="flex w-full max-w-md flex-col gap-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-line">
        <h1 id="editor-gate-title" className="text-xl font-bold text-ink">{arLayers.gate.title}</h1>
        <p className="text-sm leading-6 text-ink-muted">{arLayers.gate.audience}</p>

        {session ? (
          <EditorSessionBox session={session} onSignIn={onSignIn} onSignOut={noop} />
        ) : (
          <p role={sessionFailed ? "alert" : "status"} className="rounded-lg bg-surface px-3 py-2 text-sm text-ink-muted ring-1 ring-line">
            {sessionFailed ? arLayers.gate.sessionFailed : arLayers.gate.checking}
          </p>
        )}

        <p className="text-xs leading-5 text-ink-muted">{arLayers.gate.sharedPasscode}</p>
        <Link href="/" className="w-fit text-sm font-medium text-brand-700 underline">{arLayers.gate.backToMap}</Link>
      </section>
    </main>
  );
}
