// Palette source of truth for the app. Keep the values here and read them from CSS variables.
export const baseColors = {
  champagne: "#e7d5c2",
  navy: "#1a3239",
  navyDark: "#12242a",
  navyMuted: "#233d47",
  blueGrotto: "#1181c8",
  blueGrottoBright: "#24a1ee",
  deepBackground: "#0f1c22",
  ink: "#0a1317",
};

// Semantic tokens used by CSS variables (see src/index.css).
export const semanticColors = {
  background: baseColors.deepBackground,
  surface: baseColors.navyDark,
  surfaceAlt: baseColors.navyMuted,
  card: "#1c2c35",
  popover: baseColors.ink,
  border: "#2c4a54",
  input: "#2c4a54",
  ring: baseColors.blueGrottoBright,
  text: "#e8f1f6",
  textMuted: "#9bb5c5",
  textSubtle: "#6f8a98",
  accent: baseColors.blueGrotto,
  accentHover: baseColors.blueGrottoBright,
  accentSubtle: "rgba(17, 129, 200, 0.12)",
  highlight: baseColors.champagne,
  highlightMuted: "#d8c4af",
  success: "#46c29e",
  warning: "#f2b880",
  danger: "#f05d5e",
  overlay: "rgba(6, 12, 16, 0.6)",
};

export const radii = {
  sm: "6px",
  md: "10px",
  lg: "14px",
  xl: "18px",
};

export const shadows = {
  soft: "0 12px 40px rgba(0, 0, 0, 0.22)",
  popover: "0 18px 60px rgba(0, 0, 0, 0.32)",
  inset: "inset 0 1px 0 rgba(255, 255, 255, 0.05)",
};

export const theme = {
  baseColors,
  semanticColors,
  radii,
  shadows,
};

export type Theme = typeof theme;
