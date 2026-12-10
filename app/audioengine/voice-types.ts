export type Formants = {
  f1: number | null;
  f2: number | null;
  f3: number | null;
};

export type VoiceSample = { t: number; hz: number | null } & Formants;

// Shared by every graph so they scroll together. end = null means follow live.
export type TimeView = { end: number | null };
