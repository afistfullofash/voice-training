const NOTE_NAMES = [
  "C",
  "C#",
  "D",
  "D#",
  "E",
  "F",
  "F#",
  "G",
  "G#",
  "A",
  "A#",
  "B",
];

export function hzToNote(hz: number) {
  if (hz <= 0) return null;
  const midi = 69 + 12 * Math.log2(hz / 440);
  const nearest = Math.round(midi);
  const cents = Math.round((midi - nearest) * 100);
  const name = NOTE_NAMES[((nearest % 12) + 12) % 12];
  const octave = Math.floor(nearest / 12) - 1;
  return { note: `${name}${octave}`, cents };
}

export function rangeStatus(hz: number, low: number, high: number) {
  if (hz <= 0) return "none";
  return hz < low ? "below" : hz > high ? "above" : "in-range";
}
