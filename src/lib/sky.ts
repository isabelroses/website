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

// the wheel of the year: the eight sabbats, by their usual northern dates.
// the solstices and equinoxes drift by a day year to year; these are the
// days they land on most often
interface Sabbat {
  name: string;
  // 1-based month and day
  month: number;
  day: number;
  line: string;
}

export const SABBATS: Sabbat[] = [
  {
    name: "imbolc",
    month: 2,
    day: 1,
    line: "the first stirrings of spring, and the hearth fire",
  },
  {
    name: "ostara",
    month: 3,
    day: 20,
    line: "the spring equinox: day and night in balance",
  },
  {
    name: "beltane",
    month: 5,
    day: 1,
    line: "the height of spring, fire and flowers",
  },
  {
    name: "litha",
    month: 6,
    day: 21,
    line: "the summer solstice: the longest day",
  },
  {
    name: "lughnasadh",
    month: 8,
    day: 1,
    line: "the first harvest, the grain cut",
  },
  {
    name: "mabon",
    month: 9,
    day: 22,
    line: "the autumn equinox: balance again, then the dark half",
  },
  {
    name: "samhain",
    month: 10,
    day: 31,
    line: "the veil at its thinnest; the year turns over",
  },
  {
    name: "yule",
    month: 12,
    day: 21,
    line: "the winter solstice: the longest night, and the sun's return",
  },
];

// the sabbat on a local date, if it is one
export const sabbatOn = (date: Date): Sabbat | undefined =>
  SABBATS.find(
    (s) => s.month === date.getMonth() + 1 && s.day === date.getDate(),
  );

// the next sabbat from a local date, today's included; past yule, the wheel
// comes back round to imbolc. relies on SABBATS being in calendar order
export const nextSabbat = (date: Date): Sabbat =>
  SABBATS.find(
    (s) =>
      s.month > date.getMonth() + 1 ||
      (s.month === date.getMonth() + 1 && s.day >= date.getDate()),
  ) ?? SABBATS[0];
