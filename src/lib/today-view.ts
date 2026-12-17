import { fillSlots } from "@lib/card-face";
import { cardPath } from "@lib/routes";
import type { SkyCalendar } from "@lib/sky";
import {
  MOONS_SHOWN,
  TODAY_ATTR,
  isToday,
  slotText,
  today,
  type Today,
} from "@lib/today";

// puts the visitor's own day on a page, over the build day's: every slot
// (the card of the day's face, the moon, the next sabbat), the moon drawing,
// the link to today's card, today's card lit in the deck, the moons still
// ahead, and the next sabbat lit on the wheel. the hooks are lib/today's

// the sky calendar the page was built with, which TodayScript writes out
export const CALENDAR_SELECTOR = "script[data-sky-calendar]";

// the visitor's today, from their clock and the page's calendar
export function showVisitorToday(doc: Document) {
  const json = doc.querySelector(CALENDAR_SELECTOR)?.textContent;
  if (!json) return;
  const calendar: SkyCalendar = JSON.parse(json);
  const now = new Date();
  applyToday(doc, today(now, calendar, now.getTimezoneOffset()));
}

const all = <E extends Element = HTMLElement>(root: ParentNode, attr: string) =>
  root.querySelectorAll<E>(`[${attr}]`);

export function applyToday(root: ParentNode, t: Today) {
  fillSlots(root, "today", slotText(t));
  for (const el of all(root, TODAY_ATTR.cardLink))
    el.setAttribute("href", cardPath(t.card));
  for (const el of all(root, TODAY_ATTR.moonPath))
    el.setAttribute("d", t.moon.path);
  for (const el of all(root, TODAY_ATTR.deckCard)) {
    const index = Number(el.getAttribute(TODAY_ATTR.deckCard));
    mark(el, isToday.card(t, index), "data-lit");
  }

  // the moons ahead were built with spares: drop the ones already past, then
  // show the next few
  let shown = 0;
  for (const li of all(root, TODAY_ATTR.moonAt)) {
    const ahead =
      Date.parse(li.getAttribute(TODAY_ATTR.moonAt)!) > t.at.getTime();
    li.hidden = !ahead || shown >= MOONS_SHOWN;
    if (ahead) shown += 1;
  }

  for (const li of all(root, TODAY_ATTR.sabbatRow))
    mark(li, isToday.sabbat(t, li.getAttribute(TODAY_ATTR.sabbatRow)!));
}

// today's: aria-current, and any attribute the styles light it by
function mark(el: Element, current: boolean, attribute?: string) {
  if (attribute) el.toggleAttribute(attribute, current);
  if (current) el.setAttribute("aria-current", "date");
  else el.removeAttribute("aria-current");
}
