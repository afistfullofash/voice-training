import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useScript } from "./use-script";
import type { ScriptTrack } from "./script";

type ScriptApi = ReturnType<typeof useScript> & { recording: boolean };

const ScriptContext = createContext<ScriptApi | null>(null);

export function ScriptProvider({
  recording,
  children,
}: {
  recording: boolean;
  children: ReactNode;
}) {
  const script = useScript(recording);

  // The callbacks only touch refs and state setters (resyncTo also depends on words),
  // so these deps are enough to keep the value stable between unrelated renders
  const value = useMemo(
    () => ({ ...script, recording }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [script.words, script.wpm, script.track, recording],
  );

  return (
    <ScriptContext.Provider value={value}>{children}</ScriptContext.Provider>
  );
}

/** For components that need the book (teleprompter, picker). Throws outside a provider. */
export function useScriptContext(): ScriptApi {
  const ctx = useContext(ScriptContext);
  if (!ctx)
    throw new Error("useScriptContext must be used inside <ScriptProvider>");
  return ctx;
}

/** For things that can optionally show the book (graphs). Null when there's no book. */
export function useScriptTrack(): ScriptTrack | null {
  const ctx = useContext(ScriptContext);
  return ctx && ctx.words.length > 0 ? ctx.track : null;
}
