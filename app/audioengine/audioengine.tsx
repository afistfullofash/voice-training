import { type VoiceTarget } from "./voice-target";

type Props = {
  microphoneState: {
    error: Error | null;
    stream: MediaStream | null;
    state: boolean;
  };
  recording: boolean;
  targetGender: VoiceTarget; // unused for now; will drive target bands later
  analysisResults: {
    pitch: {
      hz: number;
    };
    formants: {
      f1: number;
      f2: number;
      f3: number;
    };
  };
};

export function AudioEngine({
  microphoneState,
  recording,
  analysisResults,
}: Props) {
  const { stream, state: micOn } = microphoneState;
}
