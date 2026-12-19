import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Lang } from "./langs";

export type Line = { id: string; who: "you" | "them"; src: Lang; dst: Lang; heard: string; tr: string; final: boolean; at: number };
export type Summary = { lines: number; seconds: number; switches: number; words: number; pair: [Lang, Lang]; items: Line[] };
type Settings = { you: Lang; they: Lang; auto: boolean; cap: "m" | "l" | "xl"; awake: boolean };
type Week = { conv: number; min: number; lines: number };
type Ctx = Settings & { set: (p: Partial<Settings>) => void; summary: Summary | null; setSummary: (s: Summary | null) => void;
  week: Week; addWeek: (s: Summary) => void; transcripts: { at: number; lines: Line[] }[]; saveTranscript: (l: Line[]) => void };

const KEY = "parley-settings-v1";
const C = createContext<Ctx | null>(null);
export function StoreProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<Settings>({ you: "en", they: "pl", auto: true, cap: "l", awake: true });
  const [summary, setSummary] = useState<Summary | null>(null);
  const [week, setWeek] = useState<Week>({ conv: 0, min: 0, lines: 0 });
  const [transcripts, setTranscripts] = useState<{ at: number; lines: Line[] }[]>([]);
  useEffect(() => { AsyncStorage.getItem(KEY).then(v => { if (v) { const j = JSON.parse(v); setS(x => ({ ...x, ...j.s })); if (j.week) setWeek(j.week); } }).catch(() => {}); }, []);
  useEffect(() => { AsyncStorage.setItem(KEY, JSON.stringify({ s, week })).catch(() => {}); }, [s, week]);
  const value = useMemo<Ctx>(() => ({
    ...s, set: p => setS(x => ({ ...x, ...p })), summary, setSummary, week,
    addWeek: sm => setWeek(w => ({ conv: w.conv + 1, min: w.min + Math.max(1, Math.round(sm.seconds / 60)), lines: w.lines + sm.lines })),
    transcripts, saveTranscript: lines => setTranscripts(t => [{ at: Date.now(), lines }, ...t]),
  }), [s, summary, week, transcripts]);
  return <C.Provider value={value}>{children}</C.Provider>;
}
export const useStore = () => { const c = useContext(C); if (!c) throw new Error("StoreProvider missing"); return c; };
