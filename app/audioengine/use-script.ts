import { useEffect, useMemo, useRef, useState } from "react";
import {
  buildScript,
  DEFAULT_OPTIONS,
  extractParagraphs,
  type Anchor,
  type ScriptTrack,
} from "./script";

export function useScript(recording: boolean) {
  const [paragraphs, setParagraphs] = useState<string[]>([]);
  const [wpm, setWpmState] = useState(DEFAULT_OPTIONS.wpm);
  const anchorsRef = useRef<Anchor[]>([{ offsetMs: 0, t: performance.now() }]);

  const words = useMemo(
    () => buildScript(paragraphs, { ...DEFAULT_OPTIONS, wpm }),
    [paragraphs, wpm],
  );
  const track = useMemo<ScriptTrack>(() => ({ words, anchorsRef }), [words]);

  // Word 0 is expected "now"
  const begin = () => {
    anchorsRef.current = [{ offsetMs: 0, t: performance.now() }];
  };

  // The clock starts whenever recording starts, so callers never need to remember to
  useEffect(() => {
    if (recording) begin();
  }, [recording]);

  const load = (html: string) => {
    setParagraphs(extractParagraphs(html));
    begin();
  };

  // Changing the pace changes every offset, so the anchors have to restart
  const setWpm = (v: number) => {
    setWpmState(v);
    begin();
  };

  // "I'm on this word right now"
  const resyncTo = (i: number) => {
    const w = words[i];
    if (!w) return;
    anchorsRef.current = [
      ...anchorsRef.current.filter((a) => a.offsetMs < w.offsetMs),
      { offsetMs: w.offsetMs, t: performance.now() },
    ];
  };

  return { words, track, wpm, setWpm, load, resyncTo };
}
