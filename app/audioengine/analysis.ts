import { timeOf, type Anchor, type ScriptWord } from "./script";
import type { VoiceSample } from "./voice-types";

export type Band = { low: number; high: number };

export type WordStats = {
  n: number; // samples inside the word's time window
  voiced: number; // how many of those had a pitch
  hz: number | null; // medians over the window
  f1: number | null;
  f2: number | null;
  f3: number | null;
};

export type WordState = "in" | "low" | "high";

export type Summary = {
  words: number;
  inTargetPct: number;
  hz: number | null;
  f1: number | null;
  f2: number | null;
  f3: number | null;
};

const MIN_VOICED = 3; // frames with a pitch before a word counts (about 150 ms of voice)
const LAST_WORD_MS = 400;

function median(xs: number[]): number | null {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

// First index whose t >= target (the sample buffer is in time order)
function lowerBound(samples: VoiceSample[], t: number): number {
  let lo = 0;
  let hi = samples.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (samples[mid].t < t) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Stats for word i: the samples between its expected start and the next word's. */
export function statsForWord(
  words: ScriptWord[],
  i: number,
  anchors: Anchor[],
  samples: VoiceSample[],
): WordStats {
  const w = words[i];
  const next = words[i + 1];
  const t0 = timeOf(w.offsetMs, anchors);
  const t1 = timeOf(next ? next.offsetMs : w.offsetMs + LAST_WORD_MS, anchors);
  const a = lowerBound(samples, t0);
  const b = lowerBound(samples, t1);

  const hz: number[] = [];
  const f1: number[] = [];
  const f2: number[] = [];
  const f3: number[] = [];
  for (let k = a; k < b; k++) {
    const s = samples[k];
    if (s.hz !== null) hz.push(s.hz);
    if (s.f1 !== null) f1.push(s.f1);
    if (s.f2 !== null) f2.push(s.f2);
    if (s.f3 !== null) f3.push(s.f3);
  }
  return {
    n: b - a,
    voiced: hz.length,
    hz: median(hz),
    f1: median(f1),
    f2: median(f2),
    f3: median(f3),
  };
}

/** null = not enough voiced audio to judge (short words, pauses, mumbling). */
export function wordState(s: WordStats, band: Band): WordState | null {
  if (s.voiced < MIN_VOICED || s.hz === null) return null;
  return s.hz < band.low ? "low" : s.hz > band.high ? "high" : "in";
}

const r = (v: number | null) => (v === null ? "—" : String(Math.round(v)));

export function describeWord(s: WordStats): string {
  if (s.voiced < MIN_VOICED) return "not enough voiced audio";
  return `${r(s.hz)} Hz · F1 ${r(s.f1)} · F2 ${r(s.f2)} · F3 ${r(s.f3)}`;
}

/** Passage-level numbers: the median of each word's median. */
export function summarize(
  results: (WordStats | undefined)[],
  band: Band,
): Summary {
  const scored = results.filter(
    (x): x is WordStats => !!x && x.voiced >= MIN_VOICED,
  );
  const inTarget = scored.filter(
    (x) => x.hz !== null && x.hz >= band.low && x.hz <= band.high,
  ).length;
  const med = (k: "hz" | "f1" | "f2" | "f3") =>
    median(scored.map((x) => x[k]).filter((v): v is number => v !== null));

  return {
    words: scored.length,
    inTargetPct: scored.length
      ? Math.round((inTarget / scored.length) * 100)
      : 0,
    hz: med("hz"),
    f1: med("f1"),
    f2: med("f2"),
    f3: med("f3"),
  };
}
