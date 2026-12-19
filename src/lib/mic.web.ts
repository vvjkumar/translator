import { useRef } from "react";

export type MicBuffer = (pcm16: ArrayBuffer, sampleRate: number) => void;
const RATE = 16000;

/* Browser: getUserMedia → AudioWorklet that downsamples to 16 kHz int16 and posts 100 ms chunks. */
const WORKLET = `
class Pcm16 extends AudioWorkletProcessor {
  constructor(o) { super(); this.ratio = sampleRate / ${RATE}; this.pos = 0; this.out = new Int16Array(${RATE / 10}); this.n = 0; }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0]; if (!ch) return true;
    while (this.pos < ch.length) {
      const i = Math.floor(this.pos), f = this.pos - i, a = ch[i], b = i + 1 < ch.length ? ch[i + 1] : a;
      const s = Math.max(-1, Math.min(1, a + (b - a) * f));
      this.out[this.n++] = s < 0 ? s * 0x8000 : s * 0x7fff;
      if (this.n === this.out.length) { this.port.postMessage(this.out.buffer, [this.out.buffer]); this.out = new Int16Array(${RATE / 10}); this.n = 0; }
      this.pos += this.ratio;
    }
    this.pos -= ch.length;
    return true;
  }
}
registerProcessor("pcm16", Pcm16);`;

let ctx: AudioContext | null = null;
let moduleReady: Promise<void> | null = null;

/* Call inside a tap: iOS Safari only lets an AudioContext run if it was created or resumed during a user gesture. */
export function primeMic() {
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!ctx || ctx.state === "closed") ctx = new AC();
    void ctx.resume();
    if (!moduleReady && ctx.audioWorklet) {
      const url = URL.createObjectURL(new Blob([WORKLET], { type: "application/javascript" }));
      moduleReady = ctx.audioWorklet.addModule(url);
    }
  } catch {}
}

export function useMic(onBuffer: MicBuffer) {
  const cb = useRef(onBuffer); cb.current = onBuffer;
  const live = useRef<{ media: MediaStream; node: AudioNode; src: MediaStreamAudioSourceNode } | null>(null);
  return {
    async start() {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error("This browser cannot use the microphone. Open Parley in Safari or Chrome over https.");
      primeMic();
      let media: MediaStream;
      try {
        media = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      } catch {
        throw new Error("Parley needs the microphone to caption the conversation. Allow it for this site, then tap the mic.");
      }
      const c = ctx!;
      await c.resume();
      const src = c.createMediaStreamSource(media);
      let node: AudioNode;
      if (c.audioWorklet && moduleReady) {
        await moduleReady;
        const w = new AudioWorkletNode(c, "pcm16");
        w.port.onmessage = e => cb.current(e.data as ArrayBuffer, RATE);
        node = w;
      } else {
        /* Fallback for browsers without AudioWorklet: ScriptProcessor with the same downsampling. */
        const sp = c.createScriptProcessor(4096, 1, 1), ratio = c.sampleRate / RATE;
        let pos = 0;
        sp.onaudioprocess = e => {
          const ch = e.inputBuffer.getChannelData(0), out: number[] = [];
          while (pos < ch.length) { const s = Math.max(-1, Math.min(1, ch[Math.floor(pos)])); out.push(s < 0 ? s * 0x8000 : s * 0x7fff); pos += ratio; }
          pos -= ch.length;
          cb.current(Int16Array.from(out).buffer, RATE);
        };
        node = sp;
      }
      src.connect(node);
      /* A worklet only runs while connected to the graph; route it through a silent gain so nothing plays. */
      const mute = c.createGain(); mute.gain.value = 0; node.connect(mute); mute.connect(c.destination);
      live.current = { media, node, src };
    },
    stop() {
      const l = live.current; live.current = null;
      if (!l) return;
      try { l.src.disconnect(); l.node.disconnect(); } catch {}
      l.media.getTracks().forEach(t => t.stop());
    },
  };
}
