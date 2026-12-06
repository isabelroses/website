import { slotText, type Today } from "@lib/today";

// fills every [data-today="…"] slot, the moon drawing, lights today's card
// in the deck
export function applyToday(root: ParentNode, t: Today) {
  const text = slotText(t);
  for (const el of root.querySelectorAll<HTMLElement>("[data-today]")) {
    const value = text[el.dataset.today ?? ""];
    if (value) el.textContent = value;
  }
  for (const el of root.querySelectorAll("[data-today-card-link]"))
    el.setAttribute("href", `/craft/tarot/${t.card.slug}`);
  for (const el of root.querySelectorAll("[data-today-moon]"))
    el.setAttribute("d", t.moon.path);
  for (const el of root.querySelectorAll<HTMLElement>("[data-deck-card]")) {
    const lit = el.dataset.deckCard === String(t.cardIndex);
    el.toggleAttribute("data-lit", lit);
    if (lit) el.setAttribute("aria-current", "date");
    else el.removeAttribute("aria-current");
  }
}
