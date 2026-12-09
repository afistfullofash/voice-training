import "../app.css";
import { useState } from "react";

import { PitchTracker } from "./pitch";
import {
  VoiceTargetSelector,
  type VoiceTarget,
} from "../audioengine/voice-target";
import { FormatTracker } from "./format-graph";

import { Button } from "../components/button";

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
    <Button onClick={recording ? onStop : onStart}>
      {recording ? "Stop Recording" : "Start Recording"}
    </Button>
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
    setRecording(false);
  };

  return (
    <div className="flex h-full flex-col gap-4 px-4 py-4">
      {micError && (
        <p className="shrink-0">
          Couldn't access the microphone: {micError.message}
        </p>
      )}
      <div className="flex min-h-0 flex-1 flex-col">
        <PitchTracker
          microphoneState={{ ...mic, error: micError }}
          targetGender={targetGender}
          recording={recording}
        />
        <FormatTracker
          microphoneState={{ ...mic, error: micError }}
          targetGender={targetGender}
          recording={recording}
        />
      </div>
      <div className="flex shrink-0 flex-col items-center gap-4">
        <VoiceTargetSelector value={targetGender} onChange={setTargetGender} />
        <RecordingButton recording={recording} onStart={start} onStop={stop} />
      </div>
    </div>
  );
}
