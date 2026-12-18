import { MAJOR_ARCANA, type Card } from "@data/tarot";
import { faceText, type FaceSlot } from "@lib/card-face";
import { formatDate } from "@lib/format";
import { moonPath, moonPhase, type PhaseName } from "@lib/moon";
import { nextSabbat, type SkyCalendar } from "@lib/sky";

// what "today" is: the card of the day, its place in the deck, tonight's
// moon, the next full or new moon and the next sabbat. the dates come from
// the sky calendar (lib/ephemeris), so the server and the browser agree on
// them. the middleware asks once a page for the build day (offset 0) and
// puts it on Astro.locals; lib/today-view asks again with the visitor's own
// date and offset and puts that on the page

const DAY = 86_400_000;
const MINUTE = 60_000;
export const MOON_RADIUS = 10;

// how many of the calendar's moons the craft page shows at once; the rest
// are spares for the weeks between builds
export const MOONS_SHOWN = 6;

// A small integer mixer gives each local day its own stable draw without
// walking through the deck in order.
function daySeed(day: number): number {
  let value = day | 0;
  value = Math.imul(value ^ (value >>> 16), 0x7feb352d);
  value = Math.imul(value ^ (value >>> 15), 0x846ca68b);
  return (value ^ (value >>> 16)) >>> 0;
}

export interface Today {
  // the moment it was asked for, which the moons ahead are counted from
  at: Date;
  cardIndex: number;
  card: Card;
  moon: {
    name: PhaseName;
    path: string;
    // whichever of the full and new moons comes first; none once the
    // calendar's moons have all passed
    next?: { name: string; date: Date };
  };
  // the next sabbat's name, today's on the day
  sabbat: string;
}

export function today(
  date: Date,
  calendar: SkyCalendar,
  offsetMinutes = 0,
): Today {
  // one stable, shuffled-feeling card per local day
  const days = Math.floor((date.getTime() - offsetMinutes * MINUTE) / DAY);
  const cardIndex = daySeed(days) % MAJOR_ARCANA.length;
  const phase = moonPhase(date);
  const next = calendar.moons.find(
    (m) =>
      m.at > date.getTime() &&
      (m.name === "full moon" || m.name === "new moon"),
  );
  return {
    at: date,
    cardIndex,
    card: MAJOR_ARCANA[cardIndex],
    moon: {
      name: phase.name,
      path: moonPath(phase.fraction, MOON_RADIUS),
      next: next && { name: next.name, date: new Date(next.at) },
    },
    sabbat: nextSabbat(date, calendar.sabbats).name,
  };
}

// the page's side of today: every hook lib/today-view looks for, so the
// markup and the script that refills it share one set of names. a slot's
// text is refilled; the rest mark what the script relights
export type TodaySlot = FaceSlot | "moon.name" | "moon.next" | "sabbat";

export const TODAY_ATTR = {
  slot: "data-today",
  cardLink: "data-today-card-link",
  moonPath: "data-today-moon",
  deckCard: "data-deck-card",
  moonAt: "data-moon-at",
  sabbatRow: "data-sabbat-row",
} as const;

// the attributes to spread on each hook: {...todayHook.slot("sabbat")}
export const todayHook = {
  slot: (name: TodaySlot) => ({ [TODAY_ATTR.slot]: name }),
  cardLink: { [TODAY_ATTR.cardLink]: "" },
  moonPath: { [TODAY_ATTR.moonPath]: "" },
  deckCard: (index: number) => ({ [TODAY_ATTR.deckCard]: index }),
  moonAt: (at: number) => ({ [TODAY_ATTR.moonAt]: new Date(at).toISOString() }),
  sabbatRow: (name: string) => ({ [TODAY_ATTR.sabbatRow]: name }),
};

// the text for each slot
export const slotText = ({
  card,
  moon,
  sabbat,
}: Today): Record<TodaySlot, string> => ({
  ...faceText(card),
  "moon.name": moon.name,
  "moon.next": moon.next
    ? `${moon.next.name}, ${formatDate(moon.next.date, "short", false)}`
    : "",
  sabbat,
});

// whether a hook is today's: the lit card in the deck, the lit sabbat on the
// wheel. the one rule the server's markup and the browser's refill share
export const isToday = {
  card: (t: Today, index: number) => index === t.cardIndex,
  sabbat: (t: Today, name: string) => name === t.sabbat,
};
