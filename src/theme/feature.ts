import type { themes } from "./theme";
type Colors = (typeof themes)["dawn"]["colors"];
export const featureColors = (c: Colors): Colors => ({
  ...c,
  background: c.feature, card: c.feature, muted: c.feature2, accent: c.feature3,
  border: c.feature3, borderStrong: c.feature3, input: c.feature2,
  foreground: c.onFeature, mutedForeground: c.onFeatureMuted,
  primary: c.luminary, primaryForeground: c.luminaryForeground, positive: c.luminary,
  secondary: c.feature3, secondaryForeground: c.onFeature,
  ring: c.onFeature + "80", focus: c.onFeature, controlEdge: c.onFeatureMuted,
});
