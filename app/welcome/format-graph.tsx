import { useEffect, useState } from "react";
import type { VoiceTarget } from "../audioengine/voice-target";
import { calculateLPC, extractFormants } from "../audioengine/formant-analyzer";

type Props = {
  microphoneState: {
    error: Error | null;
    stream: MediaStream | null;
    state: boolean;
  };
  recording: boolean;
  targetGender: VoiceTarget; // unused for now; will drive target bands later
};

type Formants = { f1: number | null; f2: number | null; f3: number | null };

const TARGET_RATE = 10_000; // voice formants live below ~5 kHz, so analyse at about 10 kHz
const FRAME_SAMPLES = 2048; // analyser window before decimation (about 43 ms at 48 kHz)
const MIN_RMS = 0.01; // about -40 dB; skip frames quieter than this

const show = (v: number | null) => (v === null ? "—" : `${Math.round(v)} Hz`);

export function FormatTracker({ microphoneState, recording }: Props) {
  const { stream, state: micOn } = microphoneState;
  const [formants, setFormants] = useState<Formants>({
    f1: null,
    f2: null,
    f3: null,
  });

  useEffect(() => {
    if (!recording || !micOn || !stream) return;

    const ctx = new AudioContext();
    ctx.resume();
    const source = ctx.createMediaStreamSource(stream);

    // Decimate by an integer factor: 48 kHz -> 9.6 kHz, 44.1 kHz -> 11.025 kHz
    const factor = Math.max(1, Math.round(ctx.sampleRate / TARGET_RATE));
    const rate = ctx.sampleRate / factor;
    const order = Math.round(2 + rate / 1000); // 12 or 13

    // Low-pass before taking every Nth sample so high frequencies can't alias into the formant range
    const lp1 = ctx.createBiquadFilter();
    const lp2 = ctx.createBiquadFilter();
    for (const lp of [lp1, lp2]) {
      lp.type = "lowpass";
      lp.frequency.value = rate * 0.45;
    }

    const analyser = ctx.createAnalyser();
    analyser.fftSize = FRAME_SAMPLES;
    source.connect(lp1);
    lp1.connect(lp2);
    lp2.connect(analyser);

    const input = new Float32Array(analyser.fftSize);
    const frame = new Float32Array(Math.floor(analyser.fftSize / factor));

    const tick = () => {
      analyser.getFloatTimeDomainData(input);

      // Decimate and remove DC offset
      let mean = 0;
      for (let i = 0; i < frame.length; i++) {
        frame[i] = input[i * factor];
        mean += frame[i];
      }
      mean /= frame.length;

      let energy = 0;
      for (let i = 0; i < frame.length; i++) {
        frame[i] -= mean;
        energy += frame[i] * frame[i];
      }
      if (Math.sqrt(energy / frame.length) < MIN_RMS) return; // too quiet: keep the last reading

      // Pre-emphasis (back to front so it can run in place), then a Hamming window
      for (let i = frame.length - 1; i > 0; i--)
        frame[i] -= 0.97 * frame[i - 1];
      for (let i = 0; i < frame.length; i++) {
        frame[i] *=
          0.54 - 0.46 * Math.cos((2 * Math.PI * i) / (frame.length - 1));
      }

      setFormants(extractFormants(calculateLPC(frame, order), rate));
    };

    const intervalId = setInterval(tick, 100);

    return () => {
      clearInterval(intervalId);
      source.disconnect();
      ctx.close();
    };
  }, [stream, micOn, recording]);

  if (!micOn && !recording) {
    return (
      <div className="shrink-0">
        <p>Cannot check formants</p>
      </div>
    );
  }

  return (
    <div className="shrink-0">
      <p>
        F1: {show(formants.f1)} | F2: {show(formants.f2)} | F3:{" "}
        {show(formants.f3)}
      </p>
    </div>
  );
}
