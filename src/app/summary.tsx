import { useEffect, useRef } from "react";
import { Animated, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { useTheme } from "../theme/ThemeProvider";
import { Icon } from "../theme/icons";
import { display, family, text } from "../theme/type";
import { Button, toast } from "../components/vdesign";
import { useStore } from "../lib/store";
import { LANGS } from "../lib/langs";

export default function Summary() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const st = useStore();
  const s = st.summary;
  const pop = useRef(new Animated.Value(0)).current;
  const rise = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.sequence([
      Animated.spring(pop, { toValue: 1, stiffness: 420, damping: 26, mass: 1, useNativeDriver: true }),
      Animated.timing(rise, { toValue: 1, duration: 360, useNativeDriver: true }),
    ]).start();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
  }, []);
  if (!s) { router.replace("/"); return null; }
  const fmt = (x: number) => `${Math.floor(x / 60)}:${String(x % 60).padStart(2, "0")}`;
  const leave = () => router.replace("/");
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <View style={{ height: 260 + insets.top, backgroundColor: colors.sky, alignItems: "center", justifyContent: "flex-end", overflow: "hidden" }}>
          <View style={{ position: "absolute", top: insets.top + 8, right: 12 }}><Button variant="ghost" size="sm" label="Not now" onPress={leave} /></View>
          <Animated.View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: colors.luminary, alignItems: "center", justifyContent: "center", marginBottom: 40,
            transform: [{ scale: pop }] }}>
            <Icon name="check-line" size={52} color={colors.luminaryForeground} />
          </Animated.View>
          <View style={{ position: "absolute", left: -40, right: -40, bottom: -60, height: 110, borderRadius: 200, backgroundColor: colors.ridge3 }} />
          <View style={{ position: "absolute", left: -80, right: 40, bottom: -80, height: 110, borderRadius: 200, backgroundColor: colors.ridge4 }} />
        </View>
        <Animated.View style={{ paddingHorizontal: 20, alignItems: "center", gap: 8, marginTop: 20, opacity: rise, transform: [{ translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }}>
          <Text style={[display(34), { color: colors.foreground, textAlign: "center" }]}>Understood, both ways.</Text>
          <Text style={[text.sub, { color: colors.mutedForeground, textAlign: "center" }]}>
            {LANGS[s.pair[0]].name} ⇄ {LANGS[s.pair[1]].name} · {new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}
          </Text>
          <Text style={[display(56), { color: colors.foreground, marginTop: 12 }]}>{s.lines}</Text>
          <Text style={[text.sub, { color: colors.mutedForeground }]}>lines captioned and translated</Text>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 20, alignSelf: "stretch" }}>
            {[[fmt(s.seconds), "Duration"], [String(s.switches), "Language switches"], [String(s.words), "Words"]].map(([v, l]) => (
              <View key={l} style={{ flex: 1, backgroundColor: colors.muted, borderRadius: 18, padding: 14, gap: 4, alignItems: "center" }}>
                <Text style={{ fontFamily: family[800], fontSize: 22, color: colors.foreground }}>{v}</Text>
                <Text style={[text.label, { color: colors.mutedForeground, textAlign: "center" }]}>{l}</Text>
              </View>
            ))}
          </View>
        </Animated.View>
      </ScrollView>
      <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, padding: 20, paddingBottom: 16 + insets.bottom, backgroundColor: colors.background }}>
        <Button variant="primary" size="lg" block label={s.lines ? "Save transcript" : "Done"} onPress={() => {
          if (s.lines) { st.saveTranscript(s.items); st.addWeek(s); }
          leave();
          if (s.lines) setTimeout(() => toast({ title: "Transcript saved", desc: `${s.lines} ${s.lines === 1 ? "line" : "lines"}, ${LANGS[s.pair[0]].name} ⇄ ${LANGS[s.pair[1]].name}`, icon: "file-text-line" }), 250);
        }} />
      </View>
    </View>
  );
}
