import { useEffect } from "react";
import { Platform, View } from "react-native";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { useFonts } from "expo-font";
import { Montserrat_400Regular, Montserrat_500Medium, Montserrat_600SemiBold, Montserrat_700Bold, Montserrat_800ExtraBold } from "@expo-google-fonts/montserrat";
import { SpaceMono_400Regular } from "@expo-google-fonts/space-mono";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { ThemeProvider, useTheme } from "../theme/ThemeProvider";
import { StoreProvider } from "../lib/store";
import { ToastHost } from "../components/vdesign";

SplashScreen.preventAutoHideAsync().catch(() => {});

function Shell() {
  const { colors } = useTheme();
  /* On a wide browser the app keeps its phone column, centred on the page background. */
  return (
    <View style={{ flex: 1, backgroundColor: Platform.OS === "web" ? colors.sidebar : colors.background, alignItems: "center" }}>
      <View style={{ flex: 1, width: "100%", maxWidth: Platform.OS === "web" ? 480 : undefined, backgroundColor: colors.background, overflow: "hidden" }}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="session" options={{ gestureEnabled: false }} />
          <Stack.Screen name="summary" options={{ gestureEnabled: false }} />
        </Stack>
        <ToastHost />
      </View>
    </View>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Montserrat_400Regular, Montserrat_500Medium, Montserrat_600SemiBold, Montserrat_700Bold, Montserrat_800ExtraBold,
    SpaceMono_400Regular, remixicon: require("../../assets/fonts/remixicon.ttf"),
  });
  useEffect(() => { if (loaded || error) SplashScreen.hideAsync().catch(() => {}); }, [loaded, error]);
  if (!loaded && !error) return null;
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <StoreProvider>
          <Shell />
        </StoreProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
