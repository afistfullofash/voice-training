// app/audioengine/voice-context.tsx
import {
  createContext,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { VoiceEngine } from "./voice-engine";
import type { TimeView } from "./voice-types";

type MicState = { stream: MediaStream | null; state: boolean };

function useVoiceSession() {
  const [mic, setMic] = useState<MicState>({ stream: null, state: false });
  const [micError, setMicError] = useState<Error | null>(null);
  const [recording, setRecording] = useState(false);
  const { samplesRef, reading } = VoiceEngine(mic.stream, recording);
  const viewRef = useRef<TimeView>({ end: null });

  const start = async () => {
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: false,
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
    } catch (err) {
      setMicError(err instanceof Error ? err : new Error(String(err)));
      setMic({ stream: null, state: false });
      return;
    }

    // Anything that throws after this point is a bug, not a mic problem
    setMicError(null);
    setMic({ stream, state: true });
    setRecording(true);
  };

  const stop = () => {
    mic.stream?.getTracks().forEach((t) => t.stop());
    setRecording(false);
  };

  return { micError, recording, samplesRef, reading, viewRef, start, stop };
}

const VoiceContext = createContext<ReturnType<typeof useVoiceSession> | null>(
  null,
);

export function VoiceProvider({ children }: { children: ReactNode }) {
  return (
    <VoiceContext.Provider value={useVoiceSession()}>
      {children}
    </VoiceContext.Provider>
  );
}

export function useVoice() {
  const ctx = useContext(VoiceContext);
  if (!ctx) throw new Error("useVoice must be used inside <VoiceProvider>");
  return ctx;
}
