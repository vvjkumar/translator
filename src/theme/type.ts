import { fonts } from "./theme";
export const family = { 400: "Montserrat_400Regular", 500: "Montserrat_500Medium", 600: "Montserrat_600SemiBold",
  700: "Montserrat_700Bold", 800: "Montserrat_800ExtraBold", mono: "SpaceMono_400Regular" } as const;
export const display = (size: number) => ({ fontFamily: family[800], fontSize: size, letterSpacing: size * fonts.displayTrackEm });
export const text = {
  title: { fontFamily: family[700], fontSize: 20, lineHeight: 24 },
  body: { fontFamily: family[500], fontSize: 16, lineHeight: 22, letterSpacing: 16 * fonts.bodyTrackEm },
  sub: { fontFamily: family[500], fontSize: 15, lineHeight: 21 },
  label: { fontFamily: family[500], fontSize: 13, lineHeight: 17 },
  mono: { fontFamily: family.mono, fontSize: 13 },
  micro: { fontFamily: family.mono, fontSize: 11.5 },
  button: { fontFamily: family[600], fontSize: 16 },
  tab: { fontFamily: family[600], fontSize: 11 },
  h3: { fontFamily: family[700], fontSize: 22, letterSpacing: -0.4 },
} as const;
