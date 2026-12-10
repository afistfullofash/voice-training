import { TimeGraph, type Series } from "./time-graph";
import type { TimeView, VoiceSample } from "../audioengine/voice-types";
import type { Reading } from "../audioengine/voice-engine";

const FORMANT_SERIES: Series[] = [
  { key: "f1", label: "F1", color: "#f97316" },
  { key: "f2", label: "F2", color: "#22c55e" },
  { key: "f3", label: "F3", color: "#a855f7" },
];
const FORMANT_DOMAIN: [number, number] = [0, 4000];
const FORMANT_TICKS = [500, 1000, 1500, 2000, 2500, 3000, 3500, 4000];

const show = (v: number | null) => (v === null ? "—" : `${Math.round(v)} Hz`);

type Props = {
  samplesRef: { current: VoiceSample[] };
  viewRef: { current: TimeView };
  reading: Reading;
  recording: boolean;
  visible: boolean;
};

export function FormantTracker({
  samplesRef,
  viewRef,
  reading,
  recording,
  visible,
}: Props) {
  if (!visible) return;
  
  return (
    <div className="flex w-full min-h-0 flex-1 flex-col">
      <TimeGraph
        samplesRef={samplesRef}
        viewRef={viewRef}
        recording={recording}
        series={FORMANT_SERIES}
        yDomain={FORMANT_DOMAIN}
        yTicks={FORMANT_TICKS}
        showLiveButton={false}
      />
      <p className="shrink-0">
        F1: {show(reading.f1)} | F2: {show(reading.f2)} | F3: {show(reading.f3)}
      </p>
    </div>
  );
}
