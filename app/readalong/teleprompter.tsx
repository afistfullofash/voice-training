import { useEffect, useMemo, useRef } from "react";
import { offsetAt, wordIndexAt, type ScriptWord } from "../audioengine/script";
import { useScriptContext } from "../audioengine/script-context";

export function Teleprompter() {
  const { track, recording, resyncTo } = useScriptContext();
  const { words, anchorsRef } = track;
  const rootRef = useRef<HTMLDivElement>(null);

  // Built once per script; the highlight below never touches React state
  const body = useMemo(() => {
    const paras: ScriptWord[][] = [];
    for (const w of words) (paras[w.paragraph] ??= []).push(w);
    return paras.map((ws, p) => (
      <p key={p} className="mb-3">
        {ws.map((w) => (
          <span
            key={w.i}
            data-i={w.i}
            className="cursor-pointer rounded px-0.5 hover:bg-white/10 data-[current]:bg-yellow-400/30"
          >
            {w.text}{" "}
          </span>
        ))}
      </p>
    ));
  }, [words]);

  useEffect(() => {
    if (!recording || words.length === 0) return;
    let shown = -1;
    const id = setInterval(() => {
      const root = rootRef.current;
      if (!root) return;
      const idx = wordIndexAt(
        words,
        offsetAt(performance.now(), anchorsRef.current),
      );
      if (idx === shown) return;
      shown = idx;

      root.querySelector("[data-current]")?.removeAttribute("data-current");
      const el = root.querySelector<HTMLElement>(`[data-i="${idx}"]`);
      if (!el) return;
      el.setAttribute("data-current", "");
      // Scroll only this panel (scrollIntoView would also scroll the page)
      root.scrollTo({
        top: el.offsetTop - root.clientHeight / 2,
        behavior: "smooth",
      });
    }, 100);
    return () => clearInterval(id);
  }, [recording, words, anchorsRef]);

  if (words.length === 0) return null;

  return (
    <div
      ref={rootRef}
      className="relative h-40 shrink-0 overflow-y-auto rounded border border-white/20 p-3 text-lg leading-relaxed"
      onClick={(e) => {
        const i = (e.target as HTMLElement).dataset.i;
        if (recording && i !== undefined) resyncTo(Number(i));
      }}
    >
      {body}
    </div>
  );
}
