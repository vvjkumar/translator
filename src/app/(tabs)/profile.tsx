import { ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../../theme/ThemeProvider";
import { display, family, text } from "../../theme/type";
import { Group, Row, SectionHead, Seg, StatTiles, Switch } from "../../components/vdesign";
import { useStore } from "../../lib/store";
import { LANGS } from "../../lib/langs";

export default function Profile() {
  const { colors, tones, theme, setTheme } = useTheme();
  const insets = useSafeAreaInsets();
  const st = useStore();
  const saved = st.transcripts.length;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 20, paddingBottom: 120 + insets.bottom }}>
      <Text style={[display(34), { color: colors.foreground }]} accessibilityRole="header">Profile</Text>
      <View style={{ alignItems: "center", gap: 6, marginTop: 20 }}>
        <View style={{ width: 96, height: 96, borderRadius: 48, backgroundColor: tones.tone3.fill, alignItems: "center", justifyContent: "center" }}>
          <Text style={{ fontFamily: family[800], fontSize: 34, color: tones.tone3.ink }}>VV</Text>
        </View>
        <Text style={{ fontFamily: family[700], fontSize: 22, color: colors.foreground }}>Vishal Vijayakumar</Text>
        <Text style={[text.sub, { color: colors.mutedForeground }]}>Kraków · {LANGS[st.you].name} ⇄ {LANGS[st.they].name}</Text>
      </View>
      <View style={{ marginTop: 20 }}>
        <StatTiles items={[
          { value: String(st.week.conv), label: "Sessions", tone: "1" },
          { value: String(st.week.min), label: "Minutes", tone: "2" },
          { value: String(saved), label: "Saved", tone: "3" },
        ]} />
      </View>
      <SectionHead title="Captions" />
      <Group>
        <Row icon="font-size" tone="1" title="Caption size"
          right={<Seg value={st.cap} onChange={cap => st.set({ cap })} options={[{ value: "m", label: "M" }, { value: "l", label: "L" }, { value: "xl", label: "XL" }]} />} />
        <Row icon="sun-line" tone="soft" title="Keep the screen on" sub="While a session is listening" last
          right={<Switch label="Keep the screen on" value={st.awake} onValueChange={awake => st.set({ awake })} />} />
      </Group>
      <SectionHead title="App" />
      <Group>
        <Row icon="moon-line" tone="deep" title="Night mode" last
          right={<Switch label="Night mode" value={theme === "night"} onValueChange={v => setTheme(v ? "night" : "dawn")} />} />
      </Group>
    </ScrollView>
  );
}
