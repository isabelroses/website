import { moonPhase } from "@lib/moon";

// the sky the site dresses for: the season tints the paper, and a full or new
// moon changes the light. Base renders the build day's sky and its head script
// redoes it with the visitor's own date before first paint

export type Season = "spring" | "summer" | "autumn" | "winter";
export type MoonMood = "full" | "new" | "";

// by month, as the uk counts them: spring starts in march
export const SEASON_BY_MONTH: Season[] = [
  "winter",
  "winter",
  "spring",
  "spring",
  "spring",
  "summer",
  "summer",
  "summer",
  "autumn",
  "autumn",
  "autumn",
  "winter",
];

export function sky(date: Date): { season: Season; moon: MoonMood } {
  const { name } = moonPhase(date);
  return {
    season: SEASON_BY_MONTH[date.getMonth()],
    moon: name === "full moon" ? "full" : name === "new moon" ? "new" : "",
  };
}
