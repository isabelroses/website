import { PALETTE } from "@data/brand";

export type Theme = "system" | "light" | "dark";

export const THEME_KEY = "theme";

const ORDER: Theme[] = ["system", "light", "dark"];

export const nextTheme = (theme: Theme): Theme =>
  ORDER[(ORDER.indexOf(theme) + 1) % ORDER.length];

export const parseTheme = (value: string | null): Theme =>
  value === "light" || value === "dark" ? value : "system";

// the colour a theme-color meta for `scheme` should show: a pinned theme wins
export const themeColor = (theme: Theme, scheme: "light" | "dark") =>
  PALETTE[theme === "system" ? scheme : theme].bg;
