/* Parley's live pipeline.
 *  mic PCM ─▶ AI Gateway streaming STT (ElevenLabs Scribe v2 Realtime) ─▶ partial/final text
 *  each text change ─▶ /api/translate (Claude Haiku via AI Gateway, streamed) ─▶ "<lang>\n<translation…>"
 * The caption shown is always the translation, updated while the speaker is still talking. */
import { experimental_streamTranscribe as streamTranscribe, createGateway } from "ai";
import { fetch as expoFetch } from "expo/fetch";
import { API_BASE } from "./api";
import type { Lang } from "./langs";
import type { Line } from "./store";

export type LiveHandlers = {
  onLines: (lines: Line[]) => void;
  onState: (s: { status: "connecting" | "listening" | "error" | "stopped"; detected?: Lang; message?: string }) => void;
  onLag: (ms: number) => void;
};
export type Pair = { you: Lang; they: Lang; auto: boolean };

/* The caption is the model's last non-empty line: if it ever echoes the input first, the echo never shows. */
const lastLine = (s: string) => s.split("\n").filter(l => l.trim()).pop() ?? "";

const STT_MODEL = "elevenlabs/scribe-v2-realtime";

/* A push-fed byte stream: the mic writes PCM chunks, the transcriber reads them. */
export function pcmPipe() {
  let ctl: ReadableStreamDefaultController<Uint8Array> | null = null;
  let closed = false;
  const stream = new ReadableStream<Uint8Array>({ start(c) { ctl = c; }, cancel() { closed = true; } });
  return {
    stream,
    push(chunk: Uint8Array) { if (!closed && ctl) try { ctl.enqueue(chunk); } catch { closed = true; } },
    close() { if (!closed && ctl) { closed = true; try { ctl.close(); } catch {} } },
  };
}

export class LiveSession {
  lines: Line[] = [];
  private pipe = pcmPipe();
  private abort = new AbortController();
  private cur: Line | null = null;
  private tr = new Map<string, { inflight: AbortController | null; dirty: boolean; asked: number }>();
  private lastSrc: Lang | null = null;
  switches = 0;
  private stopped = false;

  /* seed: lines from before a pause, so resuming keeps the conversation on screen */
  constructor(private pair: Pair, private h: LiveHandlers, private sampleRate: number, seed: Line[] = [], switches = 0) {
    this.lines = seed; this.switches = switches;
    this.lastSrc = seed.length ? seed[seed.length - 1].src : null;
  }

  push(chunk: Uint8Array) { this.pipe.push(chunk); }

  async start() {
    this.h.onState({ status: "connecting" });
    try {
      const r = await expoFetch(`${API_BASE}/api/stt-token`, { method: "POST" });
      if (!r.ok) throw new Error(`Speech service unavailable (${r.status})`);
      const { token } = (await r.json()) as { token: string };
      const gateway = createGateway({ apiKey: token });
      const result = streamTranscribe({
        model: gateway.transcriptionModel(STT_MODEL),
        audio: this.pipe.stream,
        inputAudioFormat: { type: "audio/pcm", rate: this.sampleRate },
        abortSignal: this.abort.signal,
        providerOptions: {
          elevenlabs: {
            streaming: {
              commitStrategy: "vad",
              vadSilenceThresholdSecs: 0.5,
              includeLanguageDetection: true,
              secondaryLanguages: [this.pair.you, this.pair.they],
            },
          },
        },
      });
      this.h.onState({ status: "listening" });
      for await (const part of result.fullStream) {
        if (this.stopped) break;
        if (part.type === "transcript-delta") this.heard((this.cur?.heard ?? "") + part.delta, false);
        else if (part.type === "transcript-partial") this.heard(part.text, false);
        else if (part.type === "transcript-final") this.heard(part.text, true);
        else if (part.type === "error") throw part.error;
      }
    } catch (e) {
      if (!this.stopped) this.h.onState({ status: "error", message: e instanceof Error ? e.message : String(e) });
    }
  }

  private heard(text: string, final: boolean) {
    const t = text.trim();
    if (!t) { if (final) this.cur = null; return; }
    if (!this.cur) {
      this.cur = { id: `${Date.now()}-${this.lines.length}`, who: "you", src: this.pair.you, dst: this.pair.they, heard: t, tr: "", final, at: Date.now() };
      this.lines = [...this.lines, this.cur];
    }
    const line = this.cur;
    line.heard = t; line.final = final;
    this.emit();
    this.translate(line);
    if (final) this.cur = null;
  }

  private emit() { this.h.onLines(this.lines.map(l => ({ ...l }))); }

  /* One request per line at a time; if the text moves on while one is in flight, ask again when it lands. */
  private async translate(line: Line) {
    let st = this.tr.get(line.id);
    if (!st) { st = { inflight: null, dirty: false, asked: 0 }; this.tr.set(line.id, st); }
    if (st.inflight) { st.dirty = true; return; }
    st.dirty = false;
    const ctl = new AbortController(); st.inflight = ctl;
    const sentText = line.heard, wasFinal = line.final, t0 = Date.now();
    try {
      const r = await expoFetch(`${API_BASE}/api/translate`, {
        method: "POST", headers: { "content-type": "application/json" }, signal: ctl.signal,
        body: JSON.stringify({ text: sentText, a: this.pair.you, b: this.pair.they, final: wasFinal,
          context: this.lines.filter(l => l.final && l.id !== line.id).slice(-3).map(l => l.heard) }),
      });
      if (!r.ok || !r.body) throw new Error(`translate ${r.status}`);
      const reader = r.body.getReader(); const dec = new TextDecoder();
      let buf = "", first = true;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const nl = buf.indexOf("\n");
        if (nl < 0) continue;
        const code = buf.slice(0, nl).trim().toLowerCase() as Lang;
        const body = lastLine(buf.slice(nl + 1));
        if (first && body) { first = false; this.h.onLag(Date.now() - t0); }
        this.direct(line, code);
        /* Keep the longer of old and new while a fresh partial streams in, so captions never blink shorter. */
        if (body.length >= line.tr.length * 0.7 || wasFinal) { line.tr = body; this.emit(); }
      }
      line.tr = lastLine(buf.slice(buf.indexOf("\n") + 1)).trim() || line.tr;
      this.emit();
    } catch {
      /* aborted or network: the next text change asks again */
    } finally {
      st.inflight = null;
      if ((st.dirty || line.final !== wasFinal) && !this.stopped) this.translate(line);
    }
  }

  private direct(line: Line, code: Lang) {
    const { you, they, auto } = this.pair;
    if (code !== you && code !== they) return;
    const src = auto ? code : line.src;
    if (line.src !== src || line.who !== (src === you ? "you" : "them")) {
      line.src = src; line.dst = src === you ? they : you; line.who = src === you ? "you" : "them";
    }
    if (line.final || line.heard.split(" ").length > 2) {
      if (this.lastSrc && this.lastSrc !== src && line.tr === "") this.switches++;
      if (this.lastSrc !== src) this.h.onState({ status: "listening", detected: src });
      this.lastSrc = src;
    }
  }

  stop() {
    this.stopped = true;
    this.pipe.close();
    this.abort.abort();
    this.tr.forEach(s => s.inflight?.abort());
    this.h.onState({ status: "stopped" });
  }
}
