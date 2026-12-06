// shared by the page palette, og cards, theme-color meta tags and code themes.
// no imports: astro.config uses it too.
export const PALETTE = {
  dark: { bg: "#0a0a0a", fg: "#e9e4da", muted: "#8a857c", rule: "#2c2a27" },
  light: { bg: "#ffffff", fg: "#000000", muted: "#666666", rule: "#d6d6d6" },
} as const;

export const TAG = "handmade · do not tumble dry";
