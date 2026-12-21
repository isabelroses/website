import { Seasons, SearchMoonPhase } from "astronomy-engine";
import {
  MAIN_PHASES,
  SABBATS,
  skyCalendar as calendarOf,
  type MainPhase,
  type MarkedMoon,
  type SabbatDay,
  type SkyCalendar,
} from "@lib/sky";

// the real sky from astronomy-engine, as the SkyCalendar every page reads.
// build only: the library is too big for the browser, which gets the
// calendar as data

// about four months of marked moons: spares for the weeks between builds
const MOONS_AHEAD = 24;

// the next `count` marked moons after `from`. a phase's place in the cycle
// is the moon's angle east of the sun, as a fraction of a turn
function exactMoons(from: Date, count: number) {
  const phases = Object.keys(MAIN_PHASES) as MainPhase[];
  const moons: MarkedMoon[] = [];
  let at = from;
  while (moons.length < count) {
    // each phase comes round within a cycle, so a 30-day search finds it
    const next = phases
      .map((name) => ({
        name,
        fraction: MAIN_PHASES[name],
        at: SearchMoonPhase(MAIN_PHASES[name] * 360, at, 30)!.date.getTime(),
      }))
      .reduce((a, b) => (b.at < a.at ? b : a));
    moons.push(next);
    // a minute on, so the same moon isn't found again
    at = new Date(next.at + 60_000);
  }
  return moons;
}

// the month and day an instant falls on in the uk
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

function sabbatsFor(year: number): SabbatDay[] {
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

// kept for the day it was made on, so a build works it out once, not per page
let made: { day: string; calendar: SkyCalendar } | undefined;

export function skyCalendar(at: Date): SkyCalendar {
  const day = at.toISOString().slice(0, 10);
  if (made?.day !== day)
    made = {
      day,
      calendar: calendarOf(
        sabbatsFor(at.getUTCFullYear()),
        // from a few days back, so skyAt has an exact moon either side of now
        exactMoons(new Date(at.getTime() - 4 * 86_400_000), MOONS_AHEAD),
      ),
    };
  return made.calendar;
}
