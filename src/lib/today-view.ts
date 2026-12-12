import { fillSlots } from "@lib/card-face";
import { cardPath } from "@lib/routes";
import { MOONS_SHOWN, slotText, type Today } from "@lib/today";

// puts a visitor's day on the craft page, over the build day's: every
// [data-today="…"] slot (the card of the day's face, the moon's name), the
// moon drawing, the link to today's card, today's card lit in the deck, the
// moons still ahead, and the next sabbat lit on the wheel
export function applyToday(root: ParentNode, t: Today) {
  fillSlots(root, "today", slotText(t));
  for (const el of root.querySelectorAll("[data-today-card-link]"))
    el.setAttribute("href", cardPath(t.card));
  for (const el of root.querySelectorAll("[data-today-moon]"))
    el.setAttribute("d", t.moon.path);
  for (const el of root.querySelectorAll<HTMLElement>("[data-deck-card]"))
    mark(el, el.dataset.deckCard === String(t.cardIndex), "data-lit");

  // the moons ahead were built with spares: drop the ones already past, then
  // show the next few
  let shown = 0;
  for (const li of root.querySelectorAll<HTMLElement>("[data-moon-at]")) {
    const ahead = Date.parse(li.dataset.moonAt!) > t.at.getTime();
    li.hidden = !ahead || shown >= MOONS_SHOWN;
    if (ahead) shown += 1;
  }

  for (const li of root.querySelectorAll<HTMLElement>("[data-sabbat-row]"))
    mark(li, li.dataset.sabbatRow === t.sabbat);
}

// today's: aria-current, and any attribute the styles light it by
function mark(el: HTMLElement, current: boolean, attribute?: string) {
  if (attribute) el.toggleAttribute(attribute, current);
  if (current) el.setAttribute("aria-current", "date");
  else el.removeAttribute("aria-current");
}
