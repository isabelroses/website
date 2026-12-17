import type { Card } from "@data/tarot";

// what a CardFace shows of a card, and the slots it shows them in. a live face
// (the card of the day, the draw) names its slots data-<live>="card.name" and
// so on, for the browser to refill

// just the face: the readings and correspondence stay on the card's own page
export type FaceCard = Pick<Card, "numeral" | "name" | "keyword" | "slug">;

export const faceOf = ({ numeral, name, keyword, slug }: Card): FaceCard => ({
  numeral,
  name,
  keyword,
  slug,
});

export type FaceSlot = "card.numeral" | "card.name" | "card.keyword";

// the text for each of a face's slots
export const faceText = (card: FaceCard): Record<FaceSlot, string> => ({
  "card.numeral": card.numeral,
  "card.name": card.name,
  "card.keyword": card.keyword,
});

// fill every data-<live>="…" slot under root from `text`, leaving any slot
// it doesn't name as it was
export function fillSlots(
  root: ParentNode,
  live: string,
  text: Record<string, string>,
) {
  for (const el of root.querySelectorAll<HTMLElement>(`[data-${live}]`)) {
    const value = text[el.getAttribute(`data-${live}`) ?? ""];
    if (value !== undefined) el.textContent = value;
  }
}

// a card that turns: anything marked data-turns, styled by global.css's card
// turn (a hatched .card-back inside it until it's drawn). the card of the
// day, the draw and the spread all turn this way

// turn a card over (again): drop the mark, let the browser see it gone, then
// set it, so the animation replays; `delayMs` holds it back, to deal cards
// one after another
export function turnOver(card: HTMLElement, delayMs = 0) {
  card.removeAttribute("data-shuffling");
  card.removeAttribute("data-drawn");
  card.style.setProperty("--turn-delay", `${delayMs}ms`);
  void card.offsetWidth;
  card.setAttribute("data-drawn", "");
}

// face down again and jostled, as if cut from the deck, before it turns
export function shuffleCard(card: HTMLElement) {
  card.removeAttribute("data-drawn");
  card.setAttribute("data-shuffling", "");
}
