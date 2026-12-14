import {
  createContext,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { VoiceEngine } from "./voice-engine";
import type { VoiceTarget } from "./voice-target";
import type { TimeView } from "./voice-types";

type MicState = { stream: MediaStream | null; state: boolean };

type ErrorDiv = {
  message: React.ReactNode;
};

function useVoiceSession() {
  const [mic, setMic] = useState<MicState>({ stream: null, state: false });
  const [micError, setMicError] = useState<Error | ErrorDiv | null>(null);
  const [recording, setRecording] = useState(false);
  const [targetGender, setTargetGender] = useState<VoiceTarget>("female");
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
    } catch (err: any) {
      switch (err.name) {
        case "NotAllowedError":
          setMicError({
            message: (
              <>
                <p>Microphone Permission Needed.</p>
                <p>
                  Please Refresh the page to request microphone access again.
                </p>
              </>
            ),
          });
          break;
        default:
          setMicError(err instanceof Error ? err : new Error(String(err)));
      }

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

  const dismissMicError = () => setMicError(null);

  return {
    micError,
    dismissMicError,
    recording,
    targetGender,
    setTargetGender,
    samplesRef,
    reading,
    viewRef,
    start,
    stop,
  };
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
