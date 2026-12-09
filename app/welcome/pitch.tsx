import { useEffect, useRef, useState } from "react";
import { PitchDetector } from "pitchy";

import { pipe, pluck, reduce, reject, map } from "ramda";

import {
  type GenderTarget,
  GenderTargets,
  type VoiceTarget,
} from "../audioengine/voice-target";
import { rangeStatus } from "../utils";
import { PitchGraph, type PitchSample } from "./pitch-graph";

const MAX_SAMPLES = 72_000; // about an hour at one sample per 50ms
const TRIM_BATCH = 2_000; // drop in batches so we aren't shifting every tick

type PitchTrackerProps = {
  microphoneState: {
    error: Error | null;
    stream: MediaStream | null;
    state: boolean;
  };
  recording: boolean;
  targetGender: VoiceTarget;
};

type PitchTracker = {
  pitch: number;
  clarity: number;
};

export function PitchTracker({
  microphoneState,
  targetGender,
  recording,
}: PitchTrackerProps) {
  const { stream, state: micOn } = microphoneState;
  const [pitch, setPitch] = useState<PitchTracker>({ pitch: 0, clarity: 0 });
  const samplesRef = useRef<PitchSample[]>([]);

  useEffect(() => {
    if (!recording || !micOn || !stream) return;
    samplesRef.current = [];

    const audioContext = new AudioContext();
    audioContext.resume();

    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 2048;

    const source = audioContext.createMediaStreamSource(stream);
    source.connect(analyser);

    const detector = PitchDetector.forFloat32Array(analyser.fftSize);
    detector.minVolumeDecibels = -40;
    const input = new Float32Array(detector.inputLength);

    let lastUiUpdate = 0;

    const tick = () => {
      analyser.getFloatTimeDomainData(input);

      let sum = 0,
        sumSq = 0,
        peak = 0;
      for (let i = 0; i < input.length; i++) {
        sum += input[i];
        sumSq += input[i] * input[i];
        peak = Math.max(peak, Math.abs(input[i]));
      }
      const mean = sum / input.length; // DC offset
      const rms = Math.sqrt(sumSq / input.length);
      const rmsDb = 20 * Math.log10(rms || 1e-12);

      // Remove DC offset before detection
      const clean = input.map((v) => v - mean);
      const [rawPitch, rawClarity] = detector.findPitch(
        clean,
        audioContext.sampleRate,
      );
      const [rawPitchNoDc, rawClarityNoDc] = [rawPitch, rawClarity];
      const [pitchOrig, clarityOrig] = detector.findPitch(
        input,
        audioContext.sampleRate,
      );

      // Feed the graph (null = gap in the line), and drop samples older than the window
      const [hz, clarity] = detector.findPitch(clean, audioContext.sampleRate);
      const now = performance.now();
      const voiced = hz > 0 && clarity > 0.8;

      const samples = samplesRef.current;
      samples.push({ t: now, hz: voiced ? hz : null });

      if (samples.length > MAX_SAMPLES) samples.splice(0, TRIM_BATCH);

      if (rawPitch > 0 && rawClarity > 0.8) {
        setPitch({
          pitch: Math.round(rawPitch * 10) / 10,
          clarity: Math.round(rawClarity * 100),
        });
      }
    };

    // First read happens after 500ms, once the analyser has real audio
    const intervalId = setInterval(tick, 50);

    return () => {
      clearInterval(intervalId);
      source.disconnect();
      audioContext.close();
    };
  }, [stream, micOn, recording]);

  if (!micOn && !recording) {
    return (
      <div className="flex flex-row justify-center">
        <h1>Please allow Microphone Access by pressing Start Recording</h1>
      </div>
    );
  }

  const { low, high } = GenderTargets.find(
    (t: GenderTarget) => t.id === targetGender,
  )!;
  const status = rangeStatus(pitch.pitch, low, high);

  const pitchColor =
    status === "in-range"
      ? "text-green-400"
      : status === "below"
        ? "text-red-400"
        : "text-red-900";

  // Get the percentage of frequencys in the target range
  const hertzList = samplesRef.current
    .map((sample) => sample.hz)
    .filter((hz): hz is number => hz !== null);

  const percentageInTargetRange = Math.ceil(
    (hertzList.filter((hz) => hz > low && hz < high).length /
      hertzList.length) *
      100,
  );

  return (
    <div className="flex flex-col w-full flex-1 min-h-0">
      <PitchGraph
        samplesRef={samplesRef}
        lowPitch={low}
        highPitch={high}
        recording={recording}
      />
      <div className="flex flex-col shrink-0">
        <h1 className={pitchColor}>Pitch: {pitch.pitch}</h1>
        <p className={pitchColor}>
          {status === "in-range" && "In range"}
          {status === "below" && "Below target, go up"}
          {status === "above" && "Above target, come down"}
        </p>
        <h1>
          Pitch: {pitch.pitch}Hz Clarity {pitch.clarity}% Percentage In Target:{" "}
          {percentageInTargetRange}%
        </h1>
      </div>
    </div>
  );
}
