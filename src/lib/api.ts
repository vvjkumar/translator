import { Platform } from "react-native";
/* Web is served by the same Vercel project as the API. The Android build calls the deployed URL. */
export const API_BASE = Platform.OS === "web" ? "" : (process.env.EXPO_PUBLIC_API_BASE ?? "https://parley-live-ten.vercel.app");
