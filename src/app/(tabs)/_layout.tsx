import { Pressable, Text, View } from "react-native";
import { Tabs } from "expo-router";
import type { ComponentProps } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useTheme } from "../../theme/ThemeProvider";
import { Icon } from "../../theme/icons";
import { text } from "../../theme/type";

type BottomTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0];
const TABS: Record<string, { label: string; icon: string }> = { index: { label: "Live", icon: "mic" }, profile: { label: "Profile", icon: "user-3" } };

function TabBar({ state, navigateToTab }: BottomTabBarProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ position: "absolute", left: 12, right: 12, bottom: 12 + insets.bottom, height: 64, borderRadius: 999,
      backgroundColor: colors.feature, flexDirection: "row", padding: 6, gap: 6,
      boxShadow: `0 12px 32px ${colors.device}29` }} accessibilityRole="tablist">
      {state.routes.map((r, i) => {
        const on = state.index === i, t = TABS[r.name];
        if (!t) return null;
        return (
          <Pressable key={r.key} onPress={() => { if (!on) navigateToTab(r.key); }} accessibilityRole="tab" accessibilityState={{ selected: on }}
            style={{ flex: 1, borderRadius: 999, alignItems: "center", justifyContent: "center", gap: 2, backgroundColor: on ? colors.feature3 : "transparent" }}>
            <Icon name={`${t.icon}-${on ? "fill" : "line"}`} size={22} color={on ? colors.onFeature : colors.onFeatureMuted} />
            <Text style={[text.tab, { color: on ? colors.onFeature : colors.onFeatureMuted }]}>{t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs tabBar={p => <TabBar {...p} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" options={{ title: "Live" }} />
      <Tabs.Screen name="profile" options={{ title: "Profile" }} />
    </Tabs>
  );
}
