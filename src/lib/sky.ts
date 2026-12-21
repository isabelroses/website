import { PAGES } from "@data/pages";
import type { EYE_ICON } from "@lib/favicon";

// the sky the site dresses for: the season tints the paper, a full or new
// moon changes the light, a sabbat gets a note in the nav. the one place the
// moon and the local day are worked out, for the build and the visitor
// alike: SkyHead inlines skyAt and dressSky by their source, so they may use
// nothing but their arguments

export type Season = "spring" | "summer" | "autumn" | "winter";
export type MoonMood = "full" | "new" | "";

// the mean lunar cycle, counted from a known new moon: good to within a few
// hours, and pinned to the calendar's exact moons where there's one nearby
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

// the eight phases, by skyAt's step
export const PHASES = [
  "new moon",
  "waxing crescent",
  "waxing half moon",
  "waxing gibbous",
  "full moon",
  "waning gibbous",
  "waning half moon",
  "waning crescent",
] as const;
export type PhaseName = (typeof PHASES)[number];

// the moons worth marking, by where each falls in the cycle
export const MAIN_PHASES = {
  "new moon": 0,
  "waxing crescent": 0.125,
  "waxing half moon": 0.25,
  "full moon": 0.5,
  "waning half moon": 0.75,
  "waning crescent": 0.875,
} as const;
export type MainPhase = keyof typeof MAIN_PHASES;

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

// a marked moon: its name, its place in the cycle and its exact time in ms
export interface MarkedMoon {
  name: MainPhase;
  fraction: number;
  at: number;
}

// everything skyAt reads: the cycle and the seasons, then the real dates
// from lib/ephemeris at build time, this year's sabbats and the marked moons
// ahead. the middleware puts it on Astro.locals.sky and SkyHead writes it out
// once, as the page's [data-sky] json, for both browser scripts to read
export interface SkyCalendar {
  knownNew: number;
  synodic: number;
  seasons: readonly Season[];
  sabbats: SabbatDay[];
  moons: MarkedMoon[];
}

// the attribute on that json script, as SkyHead writes it
export const SKY_DATA = "data-sky";

export const skyCalendar = (
  sabbats: SabbatDay[],
  moons: MarkedMoon[],
): SkyCalendar => ({
  knownNew: KNOWN_NEW_MOON,
  synodic: SYNODIC_DAYS,
  seasons: SEASON_BY_MONTH,
  sabbats,
  moons,
});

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
  // the next sabbat, today's on the day; past yule, round to imbolc
  nextSabbat: string;
}

// the sky at an instant, for a clock `offsetMinutes` behind utc (as
// Date#getTimezoneOffset gives it): 0 on the server, the visitor's own in
// the browser
export function skyAt(
  date: Date,
  k: SkyCalendar,
  offsetMinutes = 0,
): SkyReading {
  const dayMs = 86_400_000;
  const cycle = (at: number) => {
    const days = (at - k.knownNew) / dayMs;
    return (((days % k.synodic) + k.synodic) % k.synodic) / k.synodic;
  };
  const t = date.getTime();
  // the mean cycle drifts from the real moon by up to half a day: where an
  // exact moon is near, shift by however far the mean was off at it, so the
  // phase turns when the calendar's moon does
  const near = k.moons.reduce<(typeof k.moons)[number] | undefined>(
    (best, m) =>
      Math.abs(m.at - t) < 4 * dayMs &&
      (!best || Math.abs(m.at - t) < Math.abs(best.at - t))
        ? m
        : best,
    undefined,
  );
  const drift = near ? cycle(near.at) - near.fraction : 0;
  const fraction = (((cycle(t) - drift) % 1) + 1) % 1;
  const step = Math.round(fraction * 8) % 8;

  const local = new Date(t - offsetMinutes * 60_000);
  const month = local.getUTCMonth() + 1;
  const dayOfMonth = local.getUTCDate();
  const sabbat = k.sabbats.find(
    (s) => s.month === month && s.day === dayOfMonth,
  );
  // relies on the sabbats being in calendar order
  const next =
    k.sabbats.find(
      (s) => s.month > month || (s.month === month && s.day >= dayOfMonth),
    ) ?? k.sabbats[0];
  return {
    season: k.seasons[month - 1],
    fraction,
    step,
    lit: (1 - Math.cos(2 * Math.PI * fraction)) / 2,
    moon: step === 4 ? "full" : step === 0 ? "new" : "",
    sabbat: sabbat ? sabbat.name : "",
    nextSabbat: next ? next.name : "",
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
export function skyAttributes(sky: SkyReading) {
  return {
    "data-season": sky.season,
    "data-moon": sky.moon || undefined,
    "data-sabbat": sky.sabbat || undefined,
  };
}

const num = (n: number) => String(Math.round(n * 100) / 100);

// svg path (centred on 0,0) for the lit part of the moon, as seen from the
// northern hemisphere: waxing lights the right side, waning the left
export function moonPath(fraction: number, r: number): string {
  const waxing = fraction < 0.5;
  const rx = num(r * Math.abs(Math.cos(2 * Math.PI * fraction)));
  const outer = waxing ? 1 : 0;
  const inner = waxing ? (fraction < 0.25 ? 0 : 1) : fraction > 0.75 ? 1 : 0;
  const R = num(r);
  return `M 0 -${R} A ${R} ${R} 0 0 ${outer} 0 ${R} A ${rx} ${R} 0 0 ${inner} 0 -${R} Z`;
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
