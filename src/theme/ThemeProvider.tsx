import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useColorScheme } from "react-native";
import { StatusBar } from "expo-status-bar";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { themes } from "./theme";
import { featureColors } from "./feature";

export type ThemeName = "dawn" | "night";
const KEY = "vdesign-theme";
type Colors = (typeof themes)["dawn"]["colors"];
type Tones = (typeof themes)["dawn"]["tones"];
type Ctx = { theme: ThemeName; colors: Colors; tones: Tones; setTheme: (t: ThemeName) => void; toggle: () => void; feature: boolean };
const ThemeContext = createContext<Ctx | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system: ThemeName = useColorScheme() === "dark" ? "night" : "dawn";
  const [saved, setSaved] = useState<ThemeName | null | undefined>(undefined);
  useEffect(() => {
    AsyncStorage.getItem(KEY).then(v => setSaved(v === "dawn" || v === "night" ? v : null), () => setSaved(null));
  }, []);
  const theme = saved ?? system;
  const setTheme = useCallback((t: ThemeName) => { setSaved(t); AsyncStorage.setItem(KEY, t).catch(() => {}); }, []);
  const toggle = useCallback(() => setTheme(theme === "night" ? "dawn" : "night"), [theme, setTheme]);
  const value = useMemo(() => ({ theme, ...themes[theme], setTheme, toggle, feature: false }), [theme, setTheme, toggle]);
  if (saved === undefined) return null;
  return (
    <ThemeContext.Provider value={value}>
      <StatusBar style={theme === "night" ? "light" : "dark"} />
      {children}
    </ThemeContext.Provider>
  );
}

export function FeatureScope({ children }: { children: ReactNode }) {
  const outer = useTheme();
  const value = useMemo(() => ({ ...outer, colors: featureColors(outer.colors), feature: true }), [outer]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme needs ThemeProvider");
  return ctx;
}
