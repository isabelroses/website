import { PALETTE } from "@data/brand";

export type Theme = "system" | "light" | "dark";

export const THEME_KEY = "theme";

const ORDER: Theme[] = ["system", "light", "dark"];

export const nextTheme = (theme: Theme): Theme =>
  ORDER[(ORDER.indexOf(theme) + 1) % ORDER.length];

export const parseTheme = (value: string | null): Theme =>
  value === "light" || value === "dark" ? value : "system";

// each scheme's paper, for the theme-color metas
export const THEME_BG = { light: PALETTE.light.bg, dark: PALETTE.dark.bg };

// the stored choice, or null for none. blocked storage throws, so the read is
// guarded. self-contained, since ThemeHead inlines it
export function storedTheme(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

// show a theme: a pinned light or dark goes on html's data-theme and on every
// theme-color meta; anything else is the system's, each meta back to its own
// scheme. ThemeHead's script runs it with the stored value before first paint,
// and the toggle on each switch. self-contained, since ThemeHead inlines it
export function showTheme(
  doc: Document,
  theme: string | null,
  bg: { light: string; dark: string },
): void {
  const pinned = theme === "light" || theme === "dark" ? theme : null;
  if (pinned) doc.documentElement.dataset.theme = pinned;
  else delete doc.documentElement.dataset.theme;
  for (const meta of doc.querySelectorAll<HTMLMetaElement>(
    'meta[name="theme-color"]',
  ))
    meta.content =
      bg[pinned ?? (meta.dataset.scheme === "dark" ? "dark" : "light")];
}
