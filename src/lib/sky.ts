import { PAGES } from "@data/pages";
import type { EYE_ICON } from "@lib/favicon";

// the sky the site dresses for: the season tints the paper, a full or new
// moon changes the light, and a sabbat gets a note in the nav. Base renders
// the build day's sky (skyAttributes), and SkyHead's script redoes it with the
// visitor's own date before first paint from this same skyAt and dressSky:
// SkyHead inlines their source, so neither may reach outside itself.
// everything they use comes in through their arguments

export type Season = "spring" | "summer" | "autumn" | "winter";
export type MoonMood = "full" | "new" | "";

// the mean lunar cycle, counted from a known new moon: good to within a few
// hours, which is plenty for naming the phase
const SYNODIC_DAYS = 29.530588853;
const KNOWN_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14); // 2000-01-06 18:14 utc

// by month, as the uk counts them: spring starts in march
const SEASON_BY_MONTH: Season[] = [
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

// the next sabbat from a local date, today's included; past yule, the wheel
// comes back round to imbolc. relies on the sabbats being in calendar order
export const nextSabbat = <S extends SabbatDay>(
  date: Date,
  sabbats: readonly S[],
): S =>
  sabbats.find(
    (s) =>
      s.month > date.getMonth() + 1 ||
      (s.month === date.getMonth() + 1 && s.day >= date.getDate()),
  ) ?? sabbats[0];

// a sabbat's name and the day it falls on
export interface SabbatDay {
  name: string;
  month: number;
  day: number;
}

// the sky's dates as they really fall, worked out at build time
// (lib/ephemeris) and handed to everything that needs a date: this year's
// sabbats, the four on a solstice or equinox on their real days, and the
// marked moons ahead, each with its exact moment in ms
export interface SkyCalendar {
  sabbats: SabbatDay[];
  moons: { name: string; at: number }[];
}

// what skyAt reads: the cycle, each month's season and the sabbats' dates
export interface SkyInputs {
  knownNew: number;
  synodic: number;
  seasons: readonly Season[];
  sabbats: readonly SabbatDay[];
}

// skyAt's inputs, with the calendar's sabbat days
export const skyInputs = ({ sabbats }: SkyCalendar): SkyInputs => ({
  knownNew: KNOWN_NEW_MOON,
  synodic: SYNODIC_DAYS,
  seasons: SEASON_BY_MONTH,
  sabbats,
});

// skyAt's inputs for reading the moon alone, with no sabbats to check
export const MOON_INPUTS = skyInputs({ sabbats: [], moons: [] });

export interface SkyReading {
  season: Season;
  // through the cycle: 0 new, 0.5 full, on towards 1
  fraction: number;
  // the nearest of the eight phases: 0 new, 4 full, round to 7
  step: number;
  // how much of the face is lit: 0 new, 0.5 at a quarter, 1 full
  lit: number;
  moon: MoonMood;
  // the sabbat on this local date, or ""
  sabbat: string;
}

// the sky over a local date: the one place the moon is worked out.
// self-contained, since SkyHead inlines it
export function skyAt(date: Date, k: SkyInputs): SkyReading {
  const days = (date.getTime() - k.knownNew) / 86_400_000;
  const fraction = (((days % k.synodic) + k.synodic) % k.synodic) / k.synodic;
  const step = Math.round(fraction * 8) % 8;
  const sabbat = k.sabbats.find(
    (s) => s.month === date.getMonth() + 1 && s.day === date.getDate(),
  );
  return {
    season: k.seasons[date.getMonth()],
    fraction,
    step,
    lit: (1 - Math.cos(2 * Math.PI * fraction)) / 2,
    moon: step === 4 ? "full" : step === 0 ? "new" : "",
    sabbat: sabbat ? sabbat.name : "",
  };
}

// put a reading on the page: html's data-season, data-moon and data-sabbat
// (a sabbat gets its note in the nav), and the eye in the tab, open as the
// moon fills and shut on a new one. self-contained, since SkyHead inlines it
export function dressSky(
  doc: Document,
  sky: SkyReading,
  eye: typeof EYE_ICON,
): void {
  const html = doc.documentElement;
  html.dataset.season = sky.season;
  if (sky.moon) html.dataset.moon = sky.moon;
  else delete html.dataset.moon;
  if (sky.sabbat) html.dataset.sabbat = sky.sabbat;
  else delete html.dataset.sabbat;
  // the lit fraction lingers near 0 for days around a new moon, and the lids'
  // strokes meet at favicon size well before they close, so the eye opens by
  // its square root: shut only a day or two either side of the new moon
  const lid = eye.open + (1 - Math.sqrt(sky.lit)) * (eye.shut - eye.open);
  const icon = doc.querySelector<HTMLLinkElement>("link[data-moon-icon]");
  if (icon) icon.href = eye.url.replaceAll(eye.lid, lid.toFixed(2));
}

// the same attributes dressSky sets, for the html Base renders on the build
// day, so a visitor without scripts still gets a sky
export function skyAttributes(date: Date, inputs: SkyInputs) {
  const sky = skyAt(date, inputs);
  return {
    "data-season": sky.season,
    "data-moon": sky.moon || undefined,
    "data-sabbat": sky.sabbat || undefined,
  };
}

// the sky's notes in the nav: each shows only while html's data-<on> is its
// `when`, by the rules SkyHead writes out. a full moon is drawn filled, a new
// one an empty ring, a sabbat a wheel
export interface SkyNote {
  on: "moon" | "sabbat";
  when: string;
  mark: "full" | "new" | "wheel";
  label: string;
  title: string;
  href: string;
}

export const SKY_NOTES: SkyNote[] = [
  {
    on: "moon",
    when: "full",
    mark: "full",
    label: "full moon",
    title: "near the full moon: the site's a little brighter for it",
    href: PAGES.craft.path,
  },
  {
    on: "moon",
    when: "new",
    mark: "new",
    label: "new moon",
    title: "near the new moon: the site's a little darker for it",
    href: PAGES.craft.path,
  },
  ...SABBATS.map((s) => ({
    on: "sabbat" as const,
    when: s.name,
    mark: "wheel" as const,
    label: s.name,
    title: `${s.name}: ${s.line}`,
    href: `${PAGES.craft.path}#wheel`,
  })),
];
