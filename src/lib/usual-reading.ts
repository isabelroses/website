import {
  ALL_CARDS,
  elementalBalance,
  getSpreadDefinition,
  narrateReading,
  scorePolarity,
  type SpreadCard,
} from "tarot-spread-sdk";

// tarot-spread-sdk's meanings for each card and its narration of a spread,
// beside the site's own reading. its cards share the site's slugs. no astro
// imports: the spread runs this in the browser

const REPO = "https://github.com/mamta-epili/tarot-spread-sdk";

// where the usual reading's words come from, under every one of them
export const READING_CREDIT = {
  text: "tarot-spread-sdk",
  href: REPO,
  licence: "mit",
  licenceHref: `${REPO}/blob/main/LICENSE`,
};

const BY_SLUG = new Map(ALL_CARDS.map((card) => [card.id, card]));

// a slug the sdk doesn't know throws, so a renamed card fails the build
// rather than its page going quiet
const sdkCard = (slug: string) => {
  const card = BY_SLUG.get(slug);
  if (!card) throw new Error(`tarot-spread-sdk has no card "${slug}"`);
  return card;
};

export interface UsualReading {
  keywords: string[];
  upright: string;
  reversed: string;
}

export function usualReading(slug: string): UsualReading {
  const { keywords, meanings } = sdkCard(slug);
  return {
    keywords: keywords.upright,
    upright: meanings.upright,
    reversed: meanings.reversed,
  };
}

// its "timeline" is past, present and future, the same three places as the
// site's spread
const TIMELINE = getSpreadDefinition("timeline");

// the sdk's narration of the dealt spread, compacted: each card's place and
// first words, its read of the whole, and its advice minus the closing
// affirmation
export function usualSpread(
  dealt: { slug: string; reversed: boolean }[],
): string[] {
  const cards: SpreadCard[] = dealt.map(({ slug, reversed }, i) => ({
    card: sdkCard(slug),
    orientation: reversed ? "reversed" : "upright",
    position: i,
    deckIndex: i,
    slot: TIMELINE.slots[i],
  }));
  const narration = narrateReading({
    spread: TIMELINE,
    mode: "auto",
    cards,
    seed: 0,
    drawnAt: new Date().toISOString(),
    elements: elementalBalance(cards),
    polarity: scorePolarity(cards),
  });
  const cardsLine = narration.positions
    .map(
      (p) =>
        `${p.slot.toLowerCase()}, ${p.card}${p.orientation === "reversed" ? ", reversed" : ""}: ${p.keywords.slice(0, 3).join(", ")}.`,
    )
    .join(" ");
  const advice = narration.closing.split(/\s*Carry this with you:/)[0];
  return [cardsLine, narration.synthesis, advice].filter(Boolean);
}
