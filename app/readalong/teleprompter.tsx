import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { offsetAt, wordIndexAt, type ScriptWord } from "../audioengine/script";
import { useScriptContext } from "../audioengine/script-context";
import {
  describeWord,
  statsForWord,
  summarize,
  wordState,
  type Band,
  type Summary,
  type WordStats,
} from "../audioengine/analysis";
import type { VoiceSample } from "../audioengine/voice-types";

type Props = {
  // Optional: with both, finished words are scored and coloured against the target band
  samplesRef?: { current: VoiceSample[] };
  band?: Band;
};

const fmt = (v: number | null) => (v === null ? "—" : Math.round(v));

export function Teleprompter({ samplesRef, band }: Props) {
  const { track, recording, resyncTo } = useScriptContext();
  const { words, anchorsRef } = track;

  const rootRef = useRef<HTMLDivElement>(null);
  const elsRef = useRef<HTMLElement[]>([]); // span for word i (spans render in word order)
  const currentRef = useRef<HTMLElement | null>(null);
  const resultsRef = useRef<(WordStats | undefined)[]>([]);
  const scoredRef = useRef(0); // words [0, scoredRef) have been scored
  const idxRef = useRef(0); // the word being read right now
  const [summary, setSummary] = useState<Summary | null>(null);

  // Built once per script; highlighting and scoring below never touch React state per word
  const body = useMemo(() => {
    const paras: ScriptWord[][] = [];
    for (const w of words) (paras[w.paragraph] ??= []).push(w);
    return paras.map((ws, p) => (
      <p key={p} className="mb-3">
        {ws.map((w) => (
          <span
            key={w.i}
            data-i={w.i}
            className="cursor-pointer rounded px-0.5 hover:bg-white/10 data-[current]:bg-yellow-400/30 data-[state=in]:text-green-400 data-[state=low]:text-sky-400 data-[state=high]:text-amber-400"
          >
            {w.text}{" "}
          </span>
        ))}
      </p>
    ));
  }, [words]);

  // Forget scores from word `from` onward, including the marks in the DOM
  const clearScores = useCallback((from = 0) => {
    for (let i = from; i < elsRef.current.length; i++) {
      elsRef.current[i].removeAttribute("data-state");
      elsRef.current[i].removeAttribute("title");
    }
    resultsRef.current.length = Math.min(resultsRef.current.length, from);
    scoredRef.current = Math.min(scoredRef.current, from);
  }, []);

  // Score every word before `upTo`: those are finished, so their time window is complete
  const scoreUpTo = useCallback(
    (upTo: number) => {
      if (!samplesRef || !band) return;
      const samples = samplesRef.current;
      const anchors = anchorsRef.current;
      const from = scoredRef.current;
      for (let i = from; i < upTo; i++) {
        const st = statsForWord(words, i, anchors, samples);
        resultsRef.current[i] = st;
        const el = elsRef.current[i];
        if (!el) continue;
        const state = wordState(st, band);
        if (state) el.setAttribute("data-state", state);
        else el.removeAttribute("data-state");
        el.title = describeWord(st);
      }
      if (upTo > from) {
        scoredRef.current = upTo;
        setSummary(summarize(resultsRef.current, band));
      }
    },
    [words, anchorsRef, samplesRef, band],
  );

  // New chapter: the spans were rebuilt, so re-index them and drop old scores
  useEffect(() => {
    elsRef.current = Array.from(
      rootRef.current?.querySelectorAll<HTMLElement>("[data-i]") ?? [],
    );
    currentRef.current = null;
    clearScores(0);
    setSummary(null);
  }, [body, clearScores]);

  // New recording: old scores point at samples that no longer exist
  useEffect(() => {
    if (recording) {
      clearScores(0);
      setSummary(null);
    }
  }, [recording, clearScores]);

  // A different target band changes every verdict, so rescore from the start.
  // While recording, the interval below catches up on its next tick.
  useEffect(() => {
    clearScores(0);
    if (!recording) scoreUpTo(idxRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [band?.low, band?.high]);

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
      idxRef.current = idx;
      if (idx === shown) return;
      shown = idx;

      currentRef.current?.removeAttribute("data-current");
      const el = elsRef.current[idx];
      if (el) {
        el.setAttribute("data-current", "");
        currentRef.current = el;
        // Scroll only this panel (scrollIntoView would also scroll the page)
        root.scrollTo({
          top: el.offsetTop - root.clientHeight / 2,
          behavior: "smooth",
        });
      }
      scoreUpTo(idx);
    }, 100);
    return () => clearInterval(id);
  }, [recording, words, anchorsRef, scoreUpTo]);

  if (words.length === 0) return null;

  return (
    <div className="flex shrink-0 flex-col gap-1">
      {summary && summary.words > 0 && (
        <p className="text-sm">
          {summary.words} words scored · {summary.inTargetPct}% in target ·
          pitch {fmt(summary.hz)} Hz · F1 {fmt(summary.f1)} · F2{" "}
          {fmt(summary.f2)} · F3 {fmt(summary.f3)}
        </p>
      )}
      <div
        ref={rootRef}
        className="relative h-40 overflow-y-auto rounded border border-white/20 p-3 text-lg leading-relaxed"
        onClick={(e) => {
          const i = (e.target as HTMLElement).dataset.i;
          if (!recording || i === undefined) return;
          const n = Number(i);
          resyncTo(n);
          // The anchors moved, so earlier words are re-timed: rescore them all.
          // Words from the clicked one onward haven't been read yet, so drop their marks.
          clearScores(n);
          scoredRef.current = 0;
        }}
      >
        {body}
      </div>
    </div>
  );
}
