import { MAJOR_ARCANA, type Card } from "@data/tarot";
import { formatDate } from "@lib/format";
import { moonPath, moonPhase, nextMoon, type PhaseName } from "@lib/moon";

// what "today" is on the craft page: the card of the day, its place in the
// deck, and tonight's moon. the server renders the build day (offset 0); the page
// script asks again with the visitor's getTimezoneOffset()

const DAY = 86_400_000;
const MINUTE = 60_000;
const MOON_RADIUS = 10;

// A small integer mixer gives each local day its own stable draw without
// walking through the deck in order.
function daySeed(day: number): number {
  let value = day | 0;
  value = Math.imul(value ^ (value >>> 16), 0x7feb352d);
  value = Math.imul(value ^ (value >>> 15), 0x846ca68b);
  return (value ^ (value >>> 16)) >>> 0;
}

export interface Today {
  cardIndex: number;
  card: Card;
  moon: {
    name: PhaseName;
    path: string;
    // whichever of the full and new moons comes first
    next: { name: "full moon" | "new moon"; date: Date };
  };
}

function soonest(date: Date): Today["moon"]["next"] {
  const full = nextMoon(date, "full moon");
  const fresh = nextMoon(date, "new moon");
  return full < fresh
    ? { name: "full moon", date: full }
    : { name: "new moon", date: fresh };
}

export function today(date: Date, offsetMinutes = 0): Today {
  // one stable, shuffled-feeling card per local day
  const days = Math.floor((date.getTime() - offsetMinutes * MINUTE) / DAY);
  const n = MAJOR_ARCANA.length;
  const cardIndex = daySeed(days) % n;
  const phase = moonPhase(date);
  return {
    cardIndex,
    card: MAJOR_ARCANA[cardIndex],
    moon: {
      name: phase.name,
      path: moonPath(phase.fraction, MOON_RADIUS),
      next: soonest(date),
    },
  };
}

// text for each [data-today="…"] slot
export const slotText = ({ card, moon }: Today): Record<string, string> => ({
  "card.numeral": card.numeral,
  "card.name": card.name,
  "card.keyword": card.keyword,
  "moon.name": moon.name,
  "moon.next": `${moon.next.name}, ${formatDate(moon.next.date, "short", false)}`,
});
