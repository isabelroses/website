import { MAJOR_ARCANA, type Card } from "@data/tarot";
import { faceText, fillSlots, type FaceSlot } from "@lib/card-face";
import { formatDate } from "@lib/format";
import { cardPath } from "@lib/routes";
import {
  PHASES,
  SKY_DATA,
  moonPath,
  skyAt,
  type PhaseName,
  type SkyCalendar,
  type SkyReading,
} from "@lib/sky";

// what "today" is on a page: the sky, the card of the day, tonight's moon,
// the next full or new moon and the next sabbat. the middleware works it out
// for the build day; showVisitorToday redoes it in the browser for the
// visitor's own clock, refilling the hooks below

const DAY = 86_400_000;
const MINUTE = 60_000;
export const MOON_RADIUS = 10;

// moons the craft page shows at once; the calendar holds spares
const MOONS_SHOWN = 6;

// A small integer mixer gives each local day its own stable draw without
// walking through the deck in order.
function daySeed(day: number): number {
  let value = day | 0;
  value = Math.imul(value ^ (value >>> 16), 0x7feb352d);
  value = Math.imul(value ^ (value >>> 15), 0x846ca68b);
  return (value ^ (value >>> 16)) >>> 0;
}

export interface Today {
  sky: SkyReading;
  cardIndex: number;
  card: Card;
  moon: {
    name: PhaseName;
    path: string;
    // the next full or new moon; none once the calendar runs out
    next?: { name: string; date: Date };
  };
  // the next sabbat's name, today's on the day
  sabbat: string;
  // which of the calendar's moons the craft page lists
  moonsShown: Set<number>;
}

// today at an instant, for a clock `offsetMinutes` behind utc: 0 on the
// server, the visitor's own in the browser
export function today(
  date: Date,
  calendar: SkyCalendar,
  offsetMinutes = 0,
): Today {
  const t = date.getTime();
  const sky = skyAt(date, calendar, offsetMinutes);
  const cardIndex =
    daySeed(Math.floor((t - offsetMinutes * MINUTE) / DAY)) %
    MAJOR_ARCANA.length;
  const next = calendar.moons.find(
    (m) => m.at > t && (m.name === "full moon" || m.name === "new moon"),
  );
  return {
    sky,
    cardIndex,
    card: MAJOR_ARCANA[cardIndex],
    moon: {
      name: PHASES[sky.step],
      path: moonPath(sky.fraction, MOON_RADIUS),
      next: next && { name: next.name, date: new Date(next.at) },
    },
    sabbat: sky.nextSabbat,
    // the calendar is built with spares: the next few still ahead
    moonsShown: new Set(
      calendar.moons
        .filter((m) => m.at > t)
        .slice(0, MOONS_SHOWN)
        .map((m) => m.at),
    ),
  };
}

// the hooks showVisitorToday refills, named once for it and the markup
export type TodaySlot = FaceSlot | "moon.name" | "moon.next" | "sabbat";

const ATTR = {
  slot: "data-today",
  cardLink: "data-today-card-link",
  moonPath: "data-today-moon",
  deckCard: "data-deck-card",
  moonAt: "data-moon-at",
  sabbatRow: "data-sabbat-row",
  lit: "data-lit",
} as const;

// today's: aria-current, and for a deck card, data-lit for the styles
const current = (on: boolean, lit = false) =>
  on ? { "aria-current": "date", ...(lit ? { [ATTR.lit]: "" } : {}) } : {};

// the attributes to spread on each hook, the build day's marks included:
// {...todayHook.sabbatRow(t, "yule")}
export const todayHook = {
  slot: (name: TodaySlot) => ({ [ATTR.slot]: name }),
  cardLink: { [ATTR.cardLink]: "" },
  moonPath: { [ATTR.moonPath]: "" },
  deckCard: (t: Today, index: number) => ({
    [ATTR.deckCard]: index,
    ...current(index === t.cardIndex, true),
  }),
  moonAt: (t: Today, at: number) => ({
    [ATTR.moonAt]: at,
    hidden: !t.moonsShown.has(at),
  }),
  sabbatRow: (t: Today, name: string) => ({
    [ATTR.sabbatRow]: name,
    ...current(name === t.sabbat),
  }),
};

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

// in the browser: today by the visitor's clock, from the sky calendar
// SkyHead wrote out, over every hook on the page
export function showVisitorToday(doc: Document) {
  const json = doc.querySelector(`script[${SKY_DATA}]`)?.textContent;
  if (!json) return;
  const now = new Date();
  applyToday(
    doc,
    today(now, JSON.parse(json) as SkyCalendar, now.getTimezoneOffset()),
  );
}

const all = (root: ParentNode, attr: string) =>
  root.querySelectorAll<HTMLElement>(`[${attr}]`);

// set an element's marks to exactly `attrs`' among the ones named
function mark(el: Element, attrs: Record<string, unknown>, names: string[]) {
  for (const name of names)
    if (name in attrs) el.setAttribute(name, String(attrs[name]));
    else el.removeAttribute(name);
}

function applyToday(root: ParentNode, t: Today) {
  fillSlots(root, "today", slotText(t));
  for (const el of all(root, ATTR.cardLink))
    el.setAttribute("href", cardPath(t.card));
  for (const el of all(root, ATTR.moonPath)) el.setAttribute("d", t.moon.path);
  for (const el of all(root, ATTR.deckCard))
    mark(el, todayHook.deckCard(t, Number(el.getAttribute(ATTR.deckCard))), [
      "aria-current",
      ATTR.lit,
    ]);
  for (const el of all(root, ATTR.moonAt))
    el.hidden = todayHook.moonAt(
      t,
      Number(el.getAttribute(ATTR.moonAt)),
    ).hidden;
  for (const el of all(root, ATTR.sabbatRow))
    mark(el, todayHook.sabbatRow(t, el.getAttribute(ATTR.sabbatRow)!), [
      "aria-current",
    ]);
}
