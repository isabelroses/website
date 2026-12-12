// shared by the page palette, og cards, theme-color meta tags and code themes.
// no imports: astro.config uses it too.
export const PALETTE = {
  dark: { bg: "#0a0a0a", fg: "#e9e4da", muted: "#8a857c", rule: "#2c2a27" },
  light: { bg: "#ffffff", fg: "#000000", muted: "#666666", rule: "#d6d6d6" },
} as const;

export const TAG = "handmade · do not tumble dry";

// the sky: the page ground for each season, a touch off the palette's, so the
// ink keeps its contrast. it should read as a different day, not a new theme.
// SkyHead writes these out as the html[data-season] rules
export const SKY = {
  spring: { light: "#fafcf6", dark: "#090b09" },
  summer: { light: "#fffcf4", dark: "#0c0b08" },
  autumn: { light: "#fdf8f3", dark: "#0c0908" },
  winter: { light: "#f7f9fc", dark: "#08090c" },
} as const;

// a new moon: the dark ground goes a shade deeper, whatever the season
export const NEW_MOON_DARK = "#040404";
