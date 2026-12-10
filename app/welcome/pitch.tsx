import { pipe, pluck, reduce, reject } from "ramda";

import { GenderTargets, type VoiceTarget } from "../audioengine/voice-target";
import { rangeStatus } from "../utils";
import { TimeGraph, type Series } from "./time-graph";
import type { TimeView, VoiceSample } from "../audioengine/voice-types";
import type { Reading } from "../audioengine/voice-engine";

const PITCH_SERIES: Series[] = [
  { key: "hz", label: "Pitch", color: "#3b82f6" },
];
const PITCH_DOMAIN: [number, number] = [70, 400];
const PITCH_TICKS = [80, 100, 150, 200, 300, 400];

type Props = {
  samplesRef: { current: VoiceSample[] };
  viewRef: { current: TimeView };
  reading: Reading;
  recording: boolean;
  targetGender: VoiceTarget;
};

export function PitchTracker({
  samplesRef,
  viewRef,
  reading,
  recording,
  targetGender,
}: Props) {
  const { low, high } = GenderTargets.find((t) => t.id === targetGender)!;
  const status = rangeStatus(reading.pitch, low, high);

  const pitchColor =
    status === "in-range"
      ? "text-green-400"
      : status === "below"
        ? "text-red-400"
        : "text-red-900";

  // Share of voiced samples in the session that fall inside the target band
  const percentageInTargetRange = pipe(
    pluck("hz"),
    reject((el) => el === null),
    (hertzList: number[]) => {
      if (hertzList.length === 0) return 0;
      const inRange = reduce(
        (acc: number, el: number) => (el > low && el < high ? acc + 1 : acc),
        0,
        hertzList,
      );
      return (inRange / hertzList.length) * 100;
    },
    Math.ceil,
  )(samplesRef.current);

  return (
    <div className="flex w-full min-h-0 flex-1 flex-col">
      <TimeGraph
        samplesRef={samplesRef}
        viewRef={viewRef}
        recording={recording}
        series={PITCH_SERIES}
        yDomain={PITCH_DOMAIN}
        yTicks={PITCH_TICKS}
        yScale="log"
        band={{ low, high }}
      />
      <div className="flex shrink-0 flex-col">
        {!recording && reading.pitch === 0 ? (
          <p>
            Press Start Recording to begin (this will ask for microphone access)
          </p>
        ) : (
          <>
            <p className={pitchColor}>
              {status === "in-range" && "In range"}
              {status === "below" && "Below target, go up"}
              {status === "above" && "Above target, come down"}
            </p>
            <h1>
              Pitch: {reading.pitch}Hz Clarity {reading.clarity}% Percentage In
              Target: {percentageInTargetRange}%
            </h1>
          </>
        )}
      </div>
    </div>
  );
}
