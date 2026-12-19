import React, { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Platform, ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { requestRecordingPermissionsAsync, setAudioModeAsync, useAudioStream, type AudioStreamBuffer } from "expo-audio";
import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";
import * as Haptics from "expo-haptics";
import { FeatureScope, useTheme } from "../theme/ThemeProvider";
import { display, family, text } from "../theme/type";
import { Badge, Button, Seg, toast } from "../components/vdesign";
import { LiveSession } from "../lib/live";
import { LANGS, type Lang } from "../lib/langs";
import { useStore, type Line } from "../lib/store";

const CAP = { m: [22, 15], l: [28, 15], xl: [34, 17] } as const;
type Status = "idle" | "connecting" | "listening" | "paused" | "error";

export default function SessionScreen() {
  return <FeatureScope><Session /></FeatureScope>;
}

function Session() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const st = useStore();
  const params = useLocalSearchParams<{ mode?: string }>();
  const [mode, setMode] = useState<"captions" | "f2f">(params.mode === "f2f" ? "f2f" : "captions");
  const [lines, setLines] = useState<Line[]>([]);
  const [status, setStatus] = useState<Status>("idle");
  const [detected, setDetected] = useState<Lang | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lag, setLag] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [level, setLevel] = useState(0);
  const live = useRef<LiveSession | null>(null);
  const linesRef = useRef<Line[]>([]);
  const switchesRef = useRef(0);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const pair = { you: st.you, they: st.they, auto: st.auto };

  /* Microphone: 16 kHz mono int16 PCM. The first buffer tells us the real rate; then the session opens. */
  const pending = useRef<{ rate: number } | null>(null);
  const onBuffer = useCallback((b: AudioStreamBuffer) => {
    const pcm = new Int16Array(b.data);
    let sum = 0; for (let i = 0; i < pcm.length; i += 4) sum += (pcm[i] / 32768) ** 2;
    setLevel(Math.min(1, Math.sqrt(sum / (pcm.length / 4)) * 6));
    if (!live.current && pending.current) {
      pending.current = null;
      open(b.sampleRate);
    }
    live.current?.push(new Uint8Array(b.data));
  }, []);
  const { stream } = useAudioStream({ sampleRate: 16000, channels: 1, encoding: "int16", onBuffer });

  const open = (rate: number) => {
    const s = new LiveSession(pair, {
      onLines: l => { linesRef.current = l; setLines(l); },
      onState: e => {
        if (e.status === "error") { setStatus("error"); setError(e.message ?? "Connection lost"); stopMic(); }
        else if (e.status === "listening") { setStatus(x => (x === "paused" ? x : "listening")); if (e.detected) setDetected(e.detected); }
        else if (e.status === "connecting") setStatus("connecting");
      },
      onLag: setLag,
    }, rate, linesRef.current, switchesRef.current);
    live.current = s;
    s.start();
  };

  const stopMic = () => { try { stream.stop(); } catch {} };

  const startListening = async () => {
    setError(null);
    const perm = await requestRecordingPermissionsAsync();
    if (!perm.granted) { setStatus("error"); setError("Parley needs the microphone to caption the conversation. Allow it in your settings, then try again."); return; }
    try { await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true }); } catch {}
    setStatus("connecting");
    live.current = null;
    pending.current = { rate: 16000 };
    try { await stream.start(); } catch (e) { setStatus("error"); setError(e instanceof Error ? e.message : "Could not open the microphone"); }
  };

  const pause = () => {
    if (status === "paused" || status === "error") { startListening(); Haptics.selectionAsync().catch(() => {}); return; }
    switchesRef.current = live.current?.switches ?? switchesRef.current;
    live.current?.stop(); live.current = null;
    stopMic(); setStatus("paused"); setLevel(0);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  };

  const end = () => {
    const sw = live.current?.switches ?? switchesRef.current;
    live.current?.stop(); live.current = null; stopMic();
    const done = linesRef.current.filter(l => l.heard);
    st.setSummary({ lines: done.length, seconds: elapsed, switches: sw, words: done.reduce((n, l) => n + l.heard.split(/\s+/).length, 0), pair: [st.you, st.they], items: done });
    router.replace("/summary");
  };

  const discard = () => {
    const go = () => { live.current?.stop(); live.current = null; stopMic(); router.back(); setTimeout(() => toast({ title: "Session discarded", icon: "delete-bin-line" }), 200); };
    if (Platform.OS === "web" || !linesRef.current.length) return go();
    Alert.alert("Discard this session?", "The captions so far will be lost.", [{ text: "Keep", style: "cancel" }, { text: "Discard", style: "destructive", onPress: go }]);
  };

  useEffect(() => { startListening(); return () => { live.current?.stop(); stopMic(); }; }, []);
  useEffect(() => {
    if (status !== "listening" && status !== "connecting") return;
    const t = setInterval(() => setElapsed(e => e + 1), 1000);
    return () => clearInterval(t);
  }, [status]);
  useEffect(() => {
    if (!st.awake) return;
    activateKeepAwakeAsync("parley-session").catch(() => {});
    return () => { deactivateKeepAwake("parley-session").catch(() => {}); };
  }, [st.awake]);
  useEffect(() => { requestAnimationFrame(() => scroll.current?.scrollToEnd({ animated: true })); }, [lines]);

  const [big, small] = CAP[st.cap];
  const latest = lines[lines.length - 1];
  const forThem = latest ? (latest.who === "you" ? latest.tr : latest.heard) : "";
  const forYou = latest ? (latest.who === "them" ? latest.tr : latest.heard) : "";
  const stateLabel = status === "listening" ? "Listening" : status === "connecting" ? "Connecting" : status === "paused" ? "Paused" : status === "error" ? "Stopped" : "Starting";
  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

  return (
    <View style={{ flex: 1, backgroundColor: colors.background, paddingTop: insets.top }}>
      <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 16, height: 52, gap: 8 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: colors.muted, borderRadius: 999, paddingHorizontal: 10, height: 28 }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: status === "listening" ? colors.onFeature : colors.onFeatureMuted, opacity: status === "listening" ? 1 : 0.5 }} />
          <Text style={[text.label, { color: colors.foreground }]}>{stateLabel}</Text>
        </View>
        <View style={{ flex: 1 }} />
        <Button variant="ghost" size="sm" label="Discard" onPress={discard} />
      </View>

      <View style={{ paddingHorizontal: 20, gap: 12, paddingBottom: 12 }}>
        <Seg block value={mode} onChange={setMode} options={[{ value: "captions", label: "Captions" }, { value: "f2f", label: "Face to face" }]} />
        <View style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 14, paddingHorizontal: 16, borderRadius: 22, backgroundColor: colors.muted }}>
          <View style={{ flex: 1 }}>
            <Text style={[text.mono, { color: colors.mutedForeground }]}>{detected ? (st.auto ? "Detected" : "Speaking") : "Waiting for speech"}</Text>
            <Text style={[display(22), { color: colors.foreground }]} numberOfLines={1}>
              {detected ? LANGS[detected].name : `${LANGS[st.you].name} or ${LANGS[st.they].name}`}
            </Text>
          </View>
          <View style={{ alignItems: "flex-end", gap: 6 }}>
            <Meter level={level} />
            <Text style={[text.mono, { color: colors.mutedForeground }]}>
              {fmt(elapsed)}{lag != null ? ` · lag ${(lag / 1000).toFixed(1)} s` : ""}
            </Text>
          </View>
        </View>
      </View>

      {error ? (
        <View style={{ marginHorizontal: 20, marginBottom: 12, padding: 16, borderRadius: 18, backgroundColor: colors.feature2, gap: 6 }} accessibilityLiveRegion="assertive">
          <Text style={[text.body, { fontFamily: family[700], color: colors.onFeature }]}>Captions stopped</Text>
          <Text style={[text.sub, { color: colors.onFeatureMuted }]}>{error}</Text>
        </View>
      ) : null}

      {mode === "captions" ? (
        <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 24, gap: 20 }} accessibilityLiveRegion="polite">
          {!lines.length ? (
            <Text style={[text.body, { color: colors.mutedForeground }]}>
              Start talking in either language. {LANGS[st.you].english} is captioned in {LANGS[st.they].english} and {LANGS[st.they].english} in {LANGS[st.you].english}, word by word while it is spoken.
            </Text>
          ) : lines.map(l => (
            <View key={l.id} style={{ gap: 6 }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                <Badge label={`${l.src.toUpperCase()} → ${l.dst.toUpperCase()}`} tone={l.who === "you" ? "1" : "2"} />
                <Text style={[text.label, { color: colors.mutedForeground }]}>{l.who === "you" ? "You" : "Them"}</Text>
              </View>
              <Text style={{ fontFamily: family[700], fontSize: big, lineHeight: big * 1.2, letterSpacing: -big * 0.02, color: l.tr ? colors.foreground : colors.mutedForeground }}>{l.tr || "…"}{!l.final ? " ▍" : ""}</Text>
              <View style={{ flexDirection: "row", gap: 8, alignItems: "flex-start" }}>
                <Badge label={l.src.toUpperCase()} outline />
                <Text style={{ flex: 1, fontFamily: family[500], fontSize: small, lineHeight: small * 1.4, color: colors.mutedForeground }}>{l.heard}</Text>
              </View>
            </View>
          ))}
        </ScrollView>
      ) : (
        <View style={{ flex: 1, paddingHorizontal: 20, paddingBottom: 12, gap: 12 }}>
          <Half flipped code={st.they} label={LANGS[st.they].tr} value={forThem || LANGS[st.they].listen} size={big} />
          <Half code={st.you} label="For you" value={forYou || "Hold the phone between you. Their side reads upright for them."} size={big} />
        </View>
      )}

      <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12 + insets.bottom }}>
        <Button variant="outline" icon="eraser-line" label="Clear" style={{ flex: 1 }}
          onPress={() => { linesRef.current = []; setLines([]); live.current && (live.current.lines = []); }} />
        <Button variant="primary" round={72} icon={status === "paused" || status === "error" ? "mic-fill" : "pause-fill"}
          a11y={status === "paused" || status === "error" ? "Resume listening" : "Pause listening"} onPress={pause} />
        <Button variant="outline" icon="stop-fill" label="End" style={{ flex: 1 }} onPress={end} />
      </View>
    </View>
  );
}

function Meter({ level }: { level: number }) {
  const { colors } = useTheme();
  const bars = [0.5, 0.8, 1, 0.7, 0.9, 0.6, 1, 0.75, 0.55, 0.85];
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 3, height: 30 }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {bars.map((b, i) => <View key={i} style={{ width: 4, borderRadius: 2, backgroundColor: colors.onFeature, opacity: 0.85, height: 5 + Math.round(level * b * 24) }} />)}
    </View>
  );
}

function Half({ code, label, value, size, flipped }: { code: Lang; label: string; value: string; size: number; flipped?: boolean }) {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, borderRadius: 22, backgroundColor: colors.muted, padding: 18, gap: 10, overflow: "hidden", transform: flipped ? [{ rotate: "180deg" }] : undefined }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <Badge label={code.toUpperCase()} tone={flipped ? "2" : "1"} />
        <Text style={[text.mono, { color: colors.mutedForeground }]}>{label}</Text>
      </View>
      <Text style={[display(size), { color: colors.foreground, lineHeight: size * 1.2 }]}>{value}</Text>
    </View>
  );
}
