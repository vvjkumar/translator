import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Animated, Dimensions, Modal, PanResponder, Pressable, StyleSheet, Switch as RNSwitch, Text, View,
  type StyleProp, type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../../theme/ThemeProvider";
import { mix } from "../../theme/mix";
import { family, text } from "../../theme/type";
import { Icon } from "../../theme/icons";
import { radii } from "../../theme/theme";

/* ── Button: ledge, pill, one luminary per screen ── */
type Variant = "primary" | "secondary" | "luminary" | "outline" | "ghost" | "dim";
export function Button({ label, icon, variant = "secondary", size = "md", onPress, round, block, style, a11y }: {
  label?: string; icon?: string; variant?: Variant; size?: "sm" | "md" | "lg"; onPress?: () => void;
  round?: number; block?: boolean; style?: StyleProp<ViewStyle>; a11y?: string;
}) {
  const { colors } = useTheme();
  const fill = variant === "primary" ? colors.primary : variant === "luminary" ? colors.luminary
    : variant === "secondary" ? colors.secondary : variant === "dim" ? colors.muted : "transparent";
  const ink = variant === "primary" ? colors.primaryForeground : variant === "luminary" ? colors.luminaryForeground : colors.foreground;
  const filled = fill !== "transparent";
  const h = round ?? (size === "lg" ? 56 : size === "sm" ? 44 : 48);
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={a11y ?? label}
      style={({ pressed }) => [{
        height: h, minWidth: round ?? 44, width: round, borderRadius: radii.ctl, backgroundColor: fill,
        flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: round ? 0 : 20,
        borderWidth: variant === "outline" ? 1.5 : 0, borderColor: colors.borderStrong,
        borderBottomWidth: filled ? (pressed ? 1 : 3) : variant === "outline" ? 1.5 : 0,
        borderBottomColor: filled ? mix(fill, 0.74, "#000000") : colors.borderStrong,
        transform: [{ translateY: filled && pressed ? 2 : 0 }], alignSelf: block ? "stretch" : undefined,
      }, style]}>
      {icon ? <Icon name={icon} size={round ? 28 : 20} color={ink} /> : null}
      {label ? <Text style={[text.button, { color: ink }]} numberOfLines={1}>{label}</Text> : null}
    </Pressable>
  );
}

export function IconButton({ icon, onPress, a11y, size = 44 }: { icon: string; onPress?: () => void; a11y: string; size?: number }) {
  const { colors } = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={a11y} hitSlop={6}
      style={({ pressed }) => ({ width: size, height: size, borderRadius: size / 2, alignItems: "center", justifyContent: "center",
        backgroundColor: pressed ? colors.accent : colors.muted })}>
      <Icon name={icon} size={20} color={colors.foreground} />
    </Pressable>
  );
}

/* ── Badge ── */
type ToneKey = "1" | "2" | "3" | "soft" | "deep";
const toneKey = (t: ToneKey) => (`tone${t.length === 1 ? t : t[0].toUpperCase() + t.slice(1)}`) as "tone1";
export function Badge({ label, tone, outline }: { label: string; tone?: ToneKey; outline?: boolean }) {
  const { colors, tones } = useTheme();
  const t = tone ? tones[toneKey(tone)] : { fill: colors.muted, ink: colors.foreground };
  return (
    <View style={{ paddingHorizontal: 8, height: 22, borderRadius: 11, justifyContent: "center",
      backgroundColor: outline ? "transparent" : t.fill, borderWidth: outline ? 1 : 0, borderColor: colors.mutedForeground }}>
      <Text style={{ fontFamily: family.mono, fontSize: 12, color: outline ? colors.mutedForeground : t.ink }}>{label}</Text>
    </View>
  );
}

/* ── Section head ── */
export function SectionHead({ title, aside }: { title: string; aside?: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", marginTop: 24, marginBottom: 12 }}>
      <Text style={[text.h3, { color: colors.foreground }]} accessibilityRole="header">{title}</Text>
      {aside ? <Text style={[text.label, { color: colors.mutedForeground }]}>{aside}</Text> : null}
    </View>
  );
}

/* ── Tiles ── */
export function StatTiles({ items }: { items: { value: string; label: string; tone: ToneKey }[] }) {
  const { tones } = useTheme();
  return (
    <View style={{ flexDirection: "row", gap: 8 }}>
      {items.map(it => {
        const t = tones[toneKey(it.tone)];
        return (
          <View key={it.label} style={{ flex: 1, backgroundColor: t.fill, borderRadius: 20, padding: 14, gap: 4 }} accessible accessibilityLabel={`${it.value} ${it.label}`}>
            <Text style={{ fontFamily: family[800], fontSize: 22, letterSpacing: -0.6, color: t.ink }}>{it.value}</Text>
            <Text style={[text.label, { color: t.ink }]}>{it.label}</Text>
          </View>
        );
      })}
    </View>
  );
}

/* ── Group and rows ── */
export function Group({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  return <View style={{ backgroundColor: colors.card, borderRadius: 18, overflow: "hidden" }}>{children}</View>;
}
export function Row({ icon, iconText, tone, title, sub, value, right, onPress, last, check, a11yRole }: {
  icon?: string; iconText?: string; tone?: ToneKey; title: string; sub?: string; value?: string; right?: ReactNode;
  onPress?: () => void; last?: boolean; check?: boolean; a11yRole?: "button" | "radio";
}) {
  const { colors, tones } = useTheme();
  const t = tone ? tones[toneKey(tone)] : { fill: colors.muted, ink: colors.foreground };
  const body = (pressed: boolean) => (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 56, paddingHorizontal: 14, paddingVertical: 10,
      backgroundColor: pressed ? colors.foreground + "12" : "transparent" }}>
      {icon || iconText ? (
        <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: t.fill, alignItems: "center", justifyContent: "center" }}>
          {icon ? <Icon name={icon} size={20} color={t.ink} /> : <Text style={{ fontFamily: family.mono, fontSize: 13, color: t.ink }}>{iconText}</Text>}
        </View>) : null}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={[text.body, { color: colors.foreground }]}>{title}</Text>
        {sub ? <Text style={[text.sub, { color: colors.mutedForeground }]}>{sub}</Text> : null}
      </View>
      {value ? <Text style={[text.label, { color: colors.mutedForeground, maxWidth: 120, textAlign: "right" }]}>{value}</Text> : null}
      {right}
      {check !== undefined ? <Icon name="check-line" size={22} color={check ? colors.primary : "transparent"} /> : null}
      {!last ? <View style={{ position: "absolute", left: icon || iconText ? 66 : 14, right: 0, bottom: 0, height: StyleSheet.hairlineWidth, backgroundColor: colors.border }} /> : null}
    </View>
  );
  if (!onPress) return body(false);
  return (
    <Pressable onPress={onPress} accessibilityRole={a11yRole ?? "button"} accessibilityState={check !== undefined ? { checked: check } : undefined}>
      {({ pressed }) => body(pressed)}
    </Pressable>
  );
}
export function Switch({ value, onValueChange, label }: { value: boolean; onValueChange: (v: boolean) => void; label: string }) {
  const { colors } = useTheme();
  return <RNSwitch value={value} onValueChange={onValueChange} accessibilityLabel={label}
    trackColor={{ true: colors.primary, false: colors.borderStrong }} thumbColor={colors.card} />;
}

/* ── Segmented control ── */
export function Seg<T extends string>({ options, value, onChange, block }: {
  options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; block?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: "row", backgroundColor: colors.muted, borderRadius: radii.ctl, padding: 3, alignSelf: block ? "stretch" : "auto" }} accessibilityRole="tablist">
      {options.map(o => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} accessibilityRole="tab" accessibilityState={{ selected: on }}
            style={{ flex: block ? 1 : undefined, minWidth: 44, height: 40, paddingHorizontal: 14, borderRadius: radii.ctl, alignItems: "center", justifyContent: "center",
              backgroundColor: on ? colors.card : "transparent" }}>
            <Text style={[text.button, { fontSize: 15, color: colors.foreground }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/* ── Chip grid (radio) ── */
export function ChipGrid<T extends string>({ options, value, onChange, label }: {
  options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map(o => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} onPress={() => onChange(o.value)} accessibilityRole="radio" accessibilityState={{ checked: on }}
            style={{ width: "48.5%", height: 48, borderRadius: radii.ctl, alignItems: "center", justifyContent: "center",
              backgroundColor: on ? colors.primary : colors.muted }}>
            <Text style={[text.button, { color: on ? colors.primaryForeground : colors.foreground }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/* ── Bottom sheet with two detents (60%, 88%) ── */
export function Sheet({ open, onClose, title, children, action }: {
  open: boolean; onClose: () => void; title: string; children: ReactNode; action?: ReactNode;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const H = Dimensions.get("window").height;
  const detents = [H * 0.6, H * 0.88];
  const y = useRef(new Animated.Value(H)).current;
  const [shown, setShown] = useState(open);
  const cur = useRef(0);
  const to = (v: number, done?: () => void) =>
    Animated.spring(y, { toValue: v, stiffness: 330, damping: 34, mass: 1, useNativeDriver: false }).start(done);
  useEffect(() => {
    if (open) { setShown(true); cur.current = 0; requestAnimationFrame(() => to(H - detents[0])); }
    else if (shown) to(H, () => setShown(false));
  }, [open]);
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 6,
    onPanResponderMove: (_, g) => y.setValue(Math.max(H - detents[1], H - detents[cur.current] + g.dy)),
    onPanResponderRelease: (_, g) => {
      const at = H - detents[cur.current] + g.dy;
      if (g.vy > 1.2 || at > H - detents[0] * 0.6) return onClose();
      cur.current = at < H - (detents[0] + detents[1]) / 2 ? 1 : 0;
      to(H - detents[cur.current]);
    },
  })).current;
  if (!shown) return null;
  return (
    <Modal transparent visible onRequestClose={onClose} animationType="none">
      <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]} onPress={onClose} accessibilityLabel="Close" />
      <Animated.View style={{ position: "absolute", left: 0, right: 0, top: y, height: detents[1], backgroundColor: colors.card,
        borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: "hidden" }} accessibilityViewIsModal>
        <View {...pan.panHandlers}>
          <View style={{ alignSelf: "center", width: 40, height: 5, borderRadius: 3, backgroundColor: colors.borderStrong, marginTop: 8 }} />
          <View style={{ flexDirection: "row", alignItems: "center", height: 52, paddingHorizontal: 12 }}>
            <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button" style={{ minWidth: 72, height: 44, justifyContent: "center" }}>
              <Text style={[text.body, { color: colors.primary }]}>Cancel</Text>
            </Pressable>
            <Text style={{ flex: 1, textAlign: "center", fontFamily: family[600], fontSize: 17, color: colors.foreground }}>{title}</Text>
            <View style={{ minWidth: 72 }} />
          </View>
        </View>
        <Animated.ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 140 }}>{children}</Animated.ScrollView>
        {action ? <View style={{ position: "absolute", left: 0, right: 0, bottom: H - detents[1] > 0 ? 0 : 0, padding: 16, paddingBottom: 16 + insets.bottom, backgroundColor: colors.card }}>{action}</View> : null}
      </Animated.View>
    </Modal>
  );
}

/* ── Snackbar toast ── */
type ToastMsg = { title: string; desc?: string; icon?: string } | null;
let push: (m: ToastMsg) => void = () => {};
export const toast = (m: NonNullable<ToastMsg>) => push(m);
export function ToastHost() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [m, setM] = useState<ToastMsg>(null);
  const op = useRef(new Animated.Value(0)).current;
  const t = useRef<ReturnType<typeof setTimeout>>(undefined);
  push = (msg) => {
    setM(msg); clearTimeout(t.current);
    Animated.timing(op, { toValue: 1, duration: 220, useNativeDriver: false }).start();
    t.current = setTimeout(() => Animated.timing(op, { toValue: 0, duration: 220, useNativeDriver: false }).start(() => setM(null)), 3200);
  };
  if (!m) return null;
  return (
    <Animated.View pointerEvents="none" accessibilityLiveRegion="polite" style={{ position: "absolute", left: 16, right: 16, bottom: insets.bottom + 100, opacity: op,
      transform: [{ translateY: op.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
      backgroundColor: colors.feature, borderRadius: 18, padding: 14, flexDirection: "row", gap: 12, alignItems: "center" }}>
      {m.icon ? <Icon name={m.icon} size={22} color={colors.onFeature} /> : null}
      <View style={{ flex: 1 }}>
        <Text style={[text.body, { fontFamily: family[600], color: colors.onFeature }]}>{m.title}</Text>
        {m.desc ? <Text style={[text.label, { color: colors.onFeatureMuted }]} numberOfLines={2}>{m.desc}</Text> : null}
      </View>
    </Animated.View>
  );
}
