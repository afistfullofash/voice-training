// app/routes/voice-layout.tsx
import { Outlet } from "react-router";
import { VoiceProvider } from "../audioengine/voice-context";

export default function VoiceLayout() {
  return (
    <VoiceProvider>
      <Outlet />
    </VoiceProvider>
  );
}
