import "../app.css";
import { useRef, useState } from "react";

import { PitchTracker } from "./pitch";
import {
  VoiceTargetSelector,
  type VoiceTarget,
} from "../audioengine/voice-target";
import { FormantTracker } from "./formant-graph";
import { VoiceEngine } from "../audioengine/voice-engine";
import type { TimeView } from "../audioengine/voice-types";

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

function ShowFormantsButton({
  formantsVisible,
  showFormants,
  hideFormants,
}: {
  formantsVisible: boolean;
  showFormants: () => void;
  hideFormants: () => void;
}) {
  return (
    <Button onClick={formantsVisible ? hideFormants : showFormants}>
      {formantsVisible ? "Hide Formants Graph" : "Show Formants Graph"}
    </Button>
  );
}

export function Welcome() {
  const [mic, setMic] = useState<MicState>({ stream: null, state: false });
  const [micError, setMicError] = useState<Error | null>(null);
  const [recording, setRecording] = useState(false);
  const [targetGender, setTargetGender] = useState<VoiceTarget>("female");
  const { samplesRef, reading } = VoiceEngine(mic.stream, recording);

  const viewRef = useRef<TimeView>({ end: null }); // shared so all graphs scroll together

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

  const [showFormantsGraph, setShowFormantsGraph] = useState(true);
  const showFormants = () => {
    console.log({ message: "Show Formants", showFormantsGraph });
    setShowFormantsGraph(true);
  };

  const hideFormants = () => {
    console.log({ message: "Hide Formants", showFormantsGraph });
    setShowFormantsGraph(false);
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
          samplesRef={samplesRef}
          viewRef={viewRef}
          reading={reading}
          recording={recording}
          targetGender={targetGender}
        />
        <FormantTracker
          samplesRef={samplesRef}
          viewRef={viewRef}
          reading={reading}
          recording={recording}
          visible={showFormantsGraph}
        />
      </div>
      <div className="grid grid-cols-3 items-center gap-4">
        <VoiceTargetSelector value={targetGender} onChange={setTargetGender} />
        <RecordingButton recording={recording} onStart={start} onStop={stop} />
        <ShowFormantsButton
          formantsVisible={showFormantsGraph}
          showFormants={showFormants}
          hideFormants={hideFormants}
        />
      </div>
    </div>
  );
}
