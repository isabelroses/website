import { Seasons, SearchMoonPhase } from "astronomy-engine";
import { MAIN_PHASES, type MainPhase } from "@lib/moon";
import { SABBATS, type SkyCalendar } from "@lib/sky";

// the real sky, worked out at build time by astronomy-engine: when each moon
// actually falls, and the day each solstice and equinox lands on this year,
// as one SkyCalendar every page reads (the middleware makes it once a page).
// build only: the library is far too big for the browser, which gets the
// calendar as data and keeps lib/sky's mean cycle for naming tonight's phase

// how many marked moons the calendar holds: the craft page lists six at a
// time, so this is about four months of them, enough for the weeks between
// builds
const MOONS_AHEAD = 24;

// the next `count` marked moons after `from`, in order. a phase's place in
// the cycle (MAIN_PHASES, 0 to 1) is how far the moon sits east of the sun,
// as a fraction of a turn
function exactMoons(from: Date, count: number) {
  const phases = Object.keys(MAIN_PHASES) as MainPhase[];
  const moons: SkyCalendar["moons"] = [];
  let at = from;
  while (moons.length < count) {
    // each phase comes round within a cycle, so a 30-day search finds it
    const next = phases
      .map((name) => ({
        name,
        at: SearchMoonPhase(MAIN_PHASES[name] * 360, at, 30)!.date.getTime(),
      }))
      .reduce((a, b) => (b.at < a.at ? b : a));
    moons.push(next);
    // a minute on, so the same moon isn't found again
    at = new Date(next.at + 60_000);
  }
  return moons;
}

// the month and day an instant falls on in the uk, where the site keeps time
const ukDay = (date: Date) => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    month: "numeric",
    day: "numeric",
  }).formatToParts(date);
  const part = (type: string) =>
    Number(parts.find((p) => p.type === type)!.value);
  return { month: part("month"), day: part("day") };
};

// the sabbats for a year: the four on a solstice or an equinox moved to the
// day it really lands on, the four between them on their fixed days
function sabbatsFor(year: number): SkyCalendar["sabbats"] {
  const s = Seasons(year);
  const real: Record<string, Date> = {
    ostara: s.mar_equinox.date,
    litha: s.jun_solstice.date,
    mabon: s.sep_equinox.date,
    yule: s.dec_solstice.date,
  };
  return SABBATS.map(({ name, month, day }) =>
    real[name] ? { name, ...ukDay(real[name]) } : { name, month, day },
  );
}

// the sky's calendar from a moment: that year's sabbats and the moons ahead.
// kept for the rest of the day it was made on, so a build works it out once
// rather than once a page
let made: { day: string; calendar: SkyCalendar } | undefined;

export function skyCalendar(at: Date): SkyCalendar {
  const day = at.toDateString();
  if (made?.day !== day)
    made = {
      day,
      calendar: {
        sabbats: sabbatsFor(at.getFullYear()),
        moons: exactMoons(at, MOONS_AHEAD),
      },
    };
  return made.calendar;
}
