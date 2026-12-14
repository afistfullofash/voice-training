import "../app.css";
import { useState, useEffect } from "react";

import { Popup } from "../components/popup";
import { PitchTracker } from "./pitch";
import { VoiceTargetSelector } from "../audioengine/voice-target";
import { FormantTracker } from "./formant-graph";
import { useVoice } from "../audioengine/voice-context";
import { Button } from "../components/button";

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
  const {
    micError,
    recording,
    samplesRef,
    reading,
    viewRef,
    start,
    stop,
    targetGender,
    setTargetGender,
  } = useVoice();

  const [openMicError, setOpenMicError] = useState(false);

  useEffect(() => {
    if (micError) {
      setOpenMicError(true);
      console.log(micError);
    }
  }, [micError]);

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
      <Popup title="Microphone Error" open={openMicError}>
        {micError?.message}
      </Popup>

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
