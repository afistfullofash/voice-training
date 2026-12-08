import "../app.css";
import { useState } from "react";

import { PitchTracker } from "./pitch";
import { VoiceTargetSelector, type VoiceTarget } from "./voice-target";

type MicState = { stream: MediaStream | null; state: boolean };

function RecordingButton({
  recording,
  onStart,
  onStop,
}: {
  recording: boolean;
  onStart: () => void;
  onStop: () => void;
}) {
  return (
    <button
      className="bg-blue-500 hover:bg-blue-700 text-white font-bold py-2 px-4 rounded"
      onClick={recording ? onStop : onStart}
    >
      {recording ? "Stop Recording" : "Start Recording"}
    </button>
  );
}

export function Welcome() {
  const [mic, setMic] = useState<MicState>({ stream: null, state: false });
  const [micError, setMicError] = useState<Error | null>(null);
  const [recording, setRecording] = useState(false);
  const [targetGender, setTargetGender] = useState<VoiceTarget>("female");

  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: false,
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      setMicError(null);
      setMic({ stream, state: true });
      setRecording(true);
    } catch (err) {
      setMicError(err instanceof Error ? err : new Error(String(err)));
      setMic({ stream: null, state: false });
    }
  };

  const stop = () => {
    mic.stream?.getTracks().forEach((t) => t.stop());
    setMic({ stream: null, state: false });
    setRecording(false);
  };

  return (
    <main className="flex flex-col items-center justify-center pt-16 pb-4 gap-4">
      {micError && <p>Couldn't access the microphone: {micError.message}</p>}
      <PitchTracker
        microphoneState={{ ...mic, error: micError }}
        targetGender={targetGender}
      />
      <VoiceTargetSelector value={targetGender} onChange={setTargetGender} />
      <RecordingButton recording={recording} onStart={start} onStop={stop} />
    </main>
  );
}
