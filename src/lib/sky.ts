import { PAGES } from "@data/pages";
import type { EYE_ICON } from "@lib/favicon";

// the sky the site dresses for: the season tints the paper, a full or new
// moon changes the light, a sabbat gets a note in the nav. SkyHead inlines
// skyAt and dressSky to redo the build day's sky with the visitor's date, so
// they may use nothing but their arguments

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

// a sabbat's name and its 1-based month and day
export interface SabbatDay {
  name: string;
  month: number;
  day: number;
}

// the eight sabbats on their usual northern dates; lib/ephemeris moves the
// solstices and equinoxes to the day they really land on
interface Sabbat extends SabbatDay {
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

// the sky's real dates, from lib/ephemeris at build time: this year's
// sabbats and the marked moons ahead, each moon's `at` in ms
export interface SkyCalendar {
  sabbats: SabbatDay[];
  moons: { name: string; at: number }[];
}

export interface SkyInputs {
  knownNew: number;
  synodic: number;
  seasons: readonly Season[];
  sabbats: readonly SabbatDay[];
}

export const skyInputs = ({ sabbats }: SkyCalendar): SkyInputs => ({
  knownNew: KNOWN_NEW_MOON,
  synodic: SYNODIC_DAYS,
  seasons: SEASON_BY_MONTH,
  sabbats,
});

// for reading the moon alone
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

// the sky over a local date: the one place the moon is worked out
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

// put a reading on html's data-season, data-moon and data-sabbat, and open
// the eye in the tab as the moon fills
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

// dressSky's attributes for Base's html, so a page without scripts has a sky
export function skyAttributes(date: Date, inputs: SkyInputs) {
  const sky = skyAt(date, inputs);
  return {
    "data-season": sky.season,
    "data-moon": sky.moon || undefined,
    "data-sabbat": sky.sabbat || undefined,
  };
}

// the sky's notes in the nav: each shows while html's data-<on> is its
// `when`, by the rules SkyHead writes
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
