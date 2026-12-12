import { MAJOR_ARCANA, type Card } from "@data/tarot";
import { faceText } from "@lib/card-face";
import { formatDate } from "@lib/format";
import { moonPath, moonPhase, upcomingMoons, type PhaseName } from "@lib/moon";
import { nextSabbat } from "@lib/sky";

// what "today" is on the craft page: the card of the day, its place in the
// deck, tonight's moon and the next sabbat. the server renders the build day
// (offset 0); the page script asks again with the visitor's own date and
// getTimezoneOffset(), and lib/today-view puts it on the page

const DAY = 86_400_000;
const MINUTE = 60_000;
const MOON_RADIUS = 10;

// how many of the moons ahead the page lists. the server builds twice as
// many, so some are spare for the weeks between builds
export const MOONS_SHOWN = 4;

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
    // whichever of the full and new moons comes first
    next: { name: "full moon" | "new moon"; date: Date };
  };
  // the next sabbat's name, today's on the day
  sabbat: string;
}

export function today(date: Date, offsetMinutes = 0): Today {
  // one stable, shuffled-feeling card per local day
  const days = Math.floor((date.getTime() - offsetMinutes * MINUTE) / DAY);
  const n = MAJOR_ARCANA.length;
  const cardIndex = daySeed(days) % n;
  const phase = moonPhase(date);
  return {
    at: date,
    cardIndex,
    card: MAJOR_ARCANA[cardIndex],
    moon: {
      name: phase.name,
      path: moonPath(phase.fraction, MOON_RADIUS),
      next: upcomingMoons(date, 1)[0],
    },
    sabbat: nextSabbat(date).name,
  };
}

// text for each [data-today="…"] slot: the card face's, and the moon's
export const slotText = ({ card, moon }: Today): Record<string, string> => ({
  ...faceText(card),
  "moon.name": moon.name,
  "moon.next": `${moon.next.name}, ${formatDate(moon.next.date, "short", false)}`,
});
