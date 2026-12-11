export type ScriptWord = {
  i: number;
  text: string;
  paragraph: number;
  offsetMs: number;
};
export type Anchor = { offsetMs: number; t: number }; // script offset -> performance.now() time
export type ScriptTrack = {
  words: ScriptWord[];
  anchorsRef: { current: Anchor[] };
};

export type ScriptOptions = {
  wpm: number;
  commaPauseMs: number;
  sentencePauseMs: number;
  paragraphPauseMs: number;
};

// All pauses 0 = purely flat cadence. Try 150 / 350 / 600 for something more speech-like.
export const DEFAULT_OPTIONS: ScriptOptions = {
  wpm: 150,
  commaPauseMs: 0,
  sentencePauseMs: 0,
  paragraphPauseMs: 0,
};

const BLOCKS = "p, h1, h2, h3, h4, h5, h6, li, blockquote";

/** Chapter HTML -> one string per block of text. Browser-only (uses DOMParser). */
export function extractParagraphs(html: string): string[] {
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc.querySelectorAll("script, style").forEach((el) => el.remove());

  const out: string[] = [];
  doc.querySelectorAll(BLOCKS).forEach((el) => {
    if (el.querySelector(BLOCKS)) return; // only leaf blocks, so nested text isn't counted twice
    const text = (el.textContent ?? "").replace(/\s+/g, " ").trim();
    if (text) out.push(text);
  });

  if (out.length === 0) {
    const text = (doc.body?.textContent ?? "").replace(/\s+/g, " ").trim();
    if (text) out.push(text);
  }
  return out;
}

export function buildScript(
  paragraphs: string[],
  opts: ScriptOptions = DEFAULT_OPTIONS,
): ScriptWord[] {
  const msPerWord = 60_000 / opts.wpm;
  const words: ScriptWord[] = [];
  let t = 0;
  paragraphs.forEach((p, paragraph) => {
    const tokens = p.split(" ");
    tokens.forEach((text, k) => {
      words.push({ i: words.length, text, paragraph, offsetMs: t });
      t += msPerWord;
      if (/[,;:]["')\]”’]*$/.test(text)) t += opts.commaPauseMs;
      if (/[.!?]["')\]”’]*$/.test(text)) t += opts.sentencePauseMs;
      if (k === tokens.length - 1) t += opts.paragraphPauseMs;
    });
  });
  return words;
}

/** Absolute time at which the word at this script offset is expected. Anchors are sorted ascending. */
export function timeOf(offsetMs: number, anchors: Anchor[]): number {
  const first = anchors[0];
  const last = anchors[anchors.length - 1];
  if (offsetMs <= first.offsetMs) return first.t + (offsetMs - first.offsetMs);
  if (offsetMs >= last.offsetMs) return last.t + (offsetMs - last.offsetMs);
  for (let k = 1; k < anchors.length; k++) {
    const b = anchors[k];
    if (offsetMs <= b.offsetMs) {
      const a = anchors[k - 1];
      return (
        a.t +
        ((offsetMs - a.offsetMs) / (b.offsetMs - a.offsetMs || 1)) * (b.t - a.t)
      );
    }
  }
  return last.t;
}

/** Inverse of timeOf: which script offset is being read at absolute time t. */
export function offsetAt(t: number, anchors: Anchor[]): number {
  const first = anchors[0];
  const last = anchors[anchors.length - 1];
  if (t <= first.t) return first.offsetMs + (t - first.t);
  if (t >= last.t) return last.offsetMs + (t - last.t);
  for (let k = 1; k < anchors.length; k++) {
    const b = anchors[k];
    if (t <= b.t) {
      const a = anchors[k - 1];
      return (
        a.offsetMs + ((t - a.t) / (b.t - a.t || 1)) * (b.offsetMs - a.offsetMs)
      );
    }
  }
  return last.offsetMs;
}

/** Index of the last word whose offset is <= offsetMs (0 if before the first word). */
export function wordIndexAt(words: ScriptWord[], offsetMs: number): number {
  let lo = 0;
  let hi = words.length - 1;
  let ans = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (words[mid].offsetMs <= offsetMs) {
      ans = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return ans;
}
