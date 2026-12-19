import { useRef } from "react";
import { requestRecordingPermissionsAsync, setAudioModeAsync, useAudioStream } from "expo-audio";

export type MicBuffer = (pcm16: ArrayBuffer, sampleRate: number) => void;
export const primeMic = () => {};

/* Android / iOS: expo-audio's native PCM stream, 16 kHz mono int16. */
export function useMic(onBuffer: MicBuffer) {
  const cb = useRef(onBuffer); cb.current = onBuffer;
  const { stream } = useAudioStream({ sampleRate: 16000, channels: 1, encoding: "int16", onBuffer: b => cb.current(b.data, b.sampleRate) });
  return {
    async start() {
      const perm = await requestRecordingPermissionsAsync();
      if (!perm.granted) throw new Error("Parley needs the microphone to caption the conversation. Allow it in Settings, then tap the mic.");
      try { await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true }); } catch {}
      await stream.start();
    },
    stop() { try { stream.stop(); } catch {} },
  };
}
