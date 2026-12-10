import { useEffect, useRef, useState } from "react";
import { PitchDetector } from "pitchy";
import { calculateLPC, extractFormants } from "./formant-analyzer";
import type { Formants, VoiceSample } from "./voice-types";

const MAX_SAMPLES = 72_000; // about an hour at one sample per 50ms
const TRIM_BATCH = 2_000;
const MIN_HZ = 70;
const MAX_HZ = 800;
const FORMANT_RATE = 10_000; // analyse formants at about 10 kHz
const MIN_RMS = 0.01;
const NO_FORMANTS: Formants = { f1: null, f2: null, f3: null };

export type Reading = { pitch: number; clarity: number } & Formants;

export function VoiceEngine(stream: MediaStream | null, recording: boolean) {
  const samplesRef = useRef<VoiceSample[]>([]);
  const [reading, setReading] = useState<Reading>({
    pitch: 0,
    clarity: 0,
    ...NO_FORMANTS,
  });

  useEffect(() => {
    if (!recording || !stream) return;
    samplesRef.current = []; // Start begins a new session; Stop keeps the history

    const ctx = new AudioContext();
    ctx.resume();
    const source = ctx.createMediaStreamSource(stream);

    // Pitch branch: full rate
    const pitchAnalyser = ctx.createAnalyser();
    pitchAnalyser.fftSize = 2048;
    source.connect(pitchAnalyser);

    // Formant branch: low-pass, then decimate to about 10 kHz
    const factor = Math.max(1, Math.round(ctx.sampleRate / FORMANT_RATE));
    const fRate = ctx.sampleRate / factor;
    const order = Math.round(2 + fRate / 1000);
    const lp1 = ctx.createBiquadFilter();
    const lp2 = ctx.createBiquadFilter();
    for (const lp of [lp1, lp2]) {
      lp.type = "lowpass";
      lp.frequency.value = fRate * 0.45;
    }
    const formantAnalyser = ctx.createAnalyser();
    formantAnalyser.fftSize = 2048;
    source.connect(lp1);
    lp1.connect(lp2);
    lp2.connect(formantAnalyser);

    const detector = PitchDetector.forFloat32Array(pitchAnalyser.fftSize);
    detector.minVolumeDecibels = -40;
    const pitchInput = new Float32Array(detector.inputLength);
    const formantInput = new Float32Array(formantAnalyser.fftSize);
    const frame = new Float32Array(
      Math.floor(formantAnalyser.fftSize / factor),
    );

    const analyseFormants = (): Formants => {
      formantAnalyser.getFloatTimeDomainData(formantInput);

      let mean = 0;
      for (let i = 0; i < frame.length; i++) {
        frame[i] = formantInput[i * factor];
        mean += frame[i];
      }
      mean /= frame.length;

      let energy = 0;
      for (let i = 0; i < frame.length; i++) {
        frame[i] -= mean;
        energy += frame[i] * frame[i];
      }
      if (Math.sqrt(energy / frame.length) < MIN_RMS) return NO_FORMANTS;

      // Pre-emphasis (back to front so it runs in place), then a Hamming window
      for (let i = frame.length - 1; i > 0; i--)
        frame[i] -= 0.97 * frame[i - 1];
      for (let i = 0; i < frame.length; i++) {
        frame[i] *=
          0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (frame.length - 1));
      }
      return extractFormants(calculateLPC(frame, order), fRate) as Formants;
    };

    let lastUi = 0;
    const tick = () => {
      pitchAnalyser.getFloatTimeDomainData(pitchInput);

      // Remove DC offset before pitch detection
      let sum = 0;
      for (let i = 0; i < pitchInput.length; i++) sum += pitchInput[i];
      const mean = sum / pitchInput.length;
      for (let i = 0; i < pitchInput.length; i++) pitchInput[i] -= mean;

      const [hz, clarity] = detector.findPitch(pitchInput, ctx.sampleRate);
      const voiced = hz > MIN_HZ && hz < MAX_HZ && clarity > 0.8;
      const f = voiced ? analyseFormants() : NO_FORMANTS;

      const now = performance.now();
      const samples = samplesRef.current;
      samples.push({ t: now, hz: voiced ? hz : null, ...f });
      if (samples.length > MAX_SAMPLES) samples.splice(0, TRIM_BATCH);

      // Throttle React state; the graphs read the ref directly
      if (voiced && now - lastUi > 250) {
        lastUi = now;
        setReading((prev) => ({
          pitch: Math.round(hz * 10) / 10,
          clarity: Math.round(clarity * 100),
          f1: f.f1 ?? prev.f1,
          f2: f.f2 ?? prev.f2,
          f3: f.f3 ?? prev.f3,
        }));
      }
    };

    const intervalId = setInterval(tick, 50);
    return () => {
      clearInterval(intervalId);
      source.disconnect();
      ctx.close();
    };
  }, [stream, recording]);

  return { samplesRef, reading };
}
