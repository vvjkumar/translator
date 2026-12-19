import { useState } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";
import { router } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FeatureScope, useTheme } from "../../theme/ThemeProvider";
import { Icon } from "../../theme/icons";
import { display, family, text } from "../../theme/type";
import { Button, ChipGrid, Group, IconButton, Row, SectionHead, Sheet, StatTiles, Switch, toast } from "../../components/vdesign";
import { useStore } from "../../lib/store";
import { LANGS, ORDER, type Lang } from "../../lib/langs";
import { primeMic } from "../../lib/mic";

const HELLO: Record<Lang, string> = { en: "Hello", pl: "Dzień dobry", de: "Guten Tag", es: "Hola" };

function LangButton({ k, v, onPress, end }: { k: string; v: string; onPress: () => void; end?: boolean }) {
  const { colors } = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={`${k}: ${v}. Change`}
      style={({ pressed }) => ({ flex: 1, minHeight: 64, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18, gap: 4,
        backgroundColor: pressed ? colors.accent : colors.muted, alignItems: end ? "flex-end" : "flex-start" })}>
      <Text style={[text.mono, { color: colors.mutedForeground }]}>{k}</Text>
      <Text style={[display(22), { color: colors.foreground }]} numberOfLines={1}>{v}</Text>
    </Pressable>
  );
}

function QuickAction({ icon, label, onPress }: { icon: string; label: string; onPress: () => void }) {
  const { colors } = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={{ flex: 1, alignItems: "center", gap: 6, minHeight: 72 }}>
      {({ pressed }) => (<>
        <View style={{ width: 52, height: 52, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: pressed ? colors.accent : colors.muted }}>
          <Icon name={icon} size={22} color={colors.foreground} />
        </View>
        <Text style={[text.label, { color: colors.foreground, textAlign: "center" }]} numberOfLines={1}>{label}</Text>
      </>)}
    </Pressable>
  );
}

export default function Live() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const st = useStore();
  const [sheet, setSheet] = useState(false);
  const [draft, setDraft] = useState({ you: st.you, they: st.they, auto: st.auto });
  const openSheet = () => { setDraft({ you: st.you, they: st.they, auto: st.auto }); setSheet(true); };
  const swap = () => { st.set({ you: st.they, they: st.you }); toast({ title: `${LANGS[st.they].name} ⇄ ${LANGS[st.you].name}`, desc: `You now speak ${LANGS[st.they].name}`, icon: "arrow-left-right-line" }); };
  const last = st.transcripts[0];

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 + insets.bottom }}>
        <FeatureScope>
          <HeroHead top={insets.top}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colors.feature3, alignItems: "center", justifyContent: "center" }}>
                <Text style={{ fontFamily: family[700], fontSize: 15, color: colors.onFeature }}>VV</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[text.label, { color: colors.onFeatureMuted }]}>{HELLO[st.they]}</Text>
                <Text style={{ fontFamily: family[700], fontSize: 16, color: colors.onFeature }}>Vishal</Text>
              </View>
            </View>
            <Text style={[display(34), { color: colors.onFeature, marginTop: 14 }]} accessibilityRole="header">Live</Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 12 }}>
              <LangButton k="You speak" v={LANGS[st.you].name} onPress={openSheet} />
              <IconButton icon="arrow-left-right-line" a11y="Swap languages" onPress={swap} />
              <LangButton k="They speak" v={LANGS[st.they].name} onPress={openSheet} end />
            </View>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 12 }}>
              <Icon name="voiceprint-line" size={18} color={colors.onFeatureMuted} />
              <Text style={[text.sub, { color: colors.onFeatureMuted, flex: 1 }]}>
                {st.auto ? "Auto-detect is on. Either of you can talk first." : "Taking turns, starting with you."}
              </Text>
            </View>
            <Button variant="primary" size="lg" block icon="mic-fill" label="Start listening" style={{ marginTop: 14 }}
              onPress={() => { primeMic(); router.push({ pathname: "/session", params: { mode: "captions" } }); }} />
            <View style={{ flexDirection: "row", marginTop: 16 }}>
              <QuickAction icon="user-shared-line" label="Face to face" onPress={() => { primeMic(); router.push({ pathname: "/session", params: { mode: "f2f" } }); }} />
              <QuickAction icon="translate-2" label="Languages" onPress={openSheet} />
              <QuickAction icon="arrow-left-right-line" label="Swap" onPress={swap} />
              <QuickAction icon="font-size" label="Caption size" onPress={() => router.navigate("/profile")} />
            </View>
          </HeroHead>
        </FeatureScope>

        <View style={{ marginTop: -24, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: colors.background, paddingHorizontal: 20, paddingTop: 0 }}>
          <SectionHead title="This week" />
          <StatTiles items={[
            { value: String(st.week.conv), label: "Sessions", tone: "1" },
            { value: String(st.week.min), label: "Minutes", tone: "2" },
            { value: String(st.week.lines), label: "Lines", tone: "3" },
          ]} />
          <SectionHead title="Last conversation" aside={last ? new Date(last.at).toLocaleDateString(undefined, { weekday: "short", hour: "2-digit", minute: "2-digit" }) : undefined} />
          {last ? (
            <Group>
              {last.lines.slice(-4).map((l, i, a) => (
                <Row key={l.id} iconText={l.src.toUpperCase()} tone={l.who === "you" ? "1" : "2"} title={l.heard} sub={l.tr} last={i === a.length - 1} />
              ))}
            </Group>
          ) : (
            <View style={{ backgroundColor: colors.muted, borderRadius: 22, padding: 20, gap: 6 }}>
              <Text style={[text.body, { fontFamily: family[700], color: colors.foreground }]}>Nothing saved yet</Text>
              <Text style={[text.sub, { color: colors.mutedForeground }]}>Start listening, then save the transcript at the end. The last few lines show up here.</Text>
            </View>
          )}
        </View>
      </ScrollView>

      <Sheet open={sheet} onClose={() => setSheet(false)} title="Languages"
        action={<Button variant="luminary" block label={`Use ${LANGS[draft.you].name} ⇄ ${LANGS[draft.they].name}`}
          onPress={() => { st.set(draft); setSheet(false); setTimeout(() => toast({ title: `${LANGS[draft.you].name} ⇄ ${LANGS[draft.they].name}`, desc: draft.auto ? "Auto-detect on" : "Taking turns", icon: "translate-2" }), 250); }} />}>
        <Text style={[text.sub, { color: colors.mutedForeground, marginTop: 4 }]}>Parley listens for both and works out who is speaking from each line.</Text>
        <SectionHead title="You speak" />
        <ChipGrid label="You speak" value={draft.you} options={ORDER.map(v => ({ value: v, label: LANGS[v].name }))}
          onChange={v => setDraft(d => ({ ...d, you: v, they: v === d.they ? d.you : d.they }))} />
        <SectionHead title="They speak" />
        <Group>
          {ORDER.map((v, i) => (
            <Row key={v} title={LANGS[v].name} sub={LANGS[v].english} check={draft.they === v} a11yRole="radio" last={i === ORDER.length - 1}
              onPress={() => setDraft(d => ({ ...d, they: v, you: v === d.you ? d.they : d.you }))} />
          ))}
        </Group>
        <SectionHead title="Detection" />
        <Group>
          <Row icon="voiceprint-line" tone="2" title="Auto-detect the speaker" sub="Off: you take turns, starting with you" last
            right={<Switch label="Auto-detect the speaker" value={draft.auto} onValueChange={auto => setDraft(d => ({ ...d, auto }))} />} />
        </Group>
      </Sheet>
    </View>
  );
}

function HeroHead({ top, children }: { top: number; children: React.ReactNode }) {
  const { colors } = useTheme();
  return <View style={{ backgroundColor: colors.background, paddingTop: top + 12, paddingHorizontal: 20, paddingBottom: 24 + 24 }}>{children}</View>;
}
