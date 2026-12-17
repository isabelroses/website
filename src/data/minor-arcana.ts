import type { Card } from "@data/tarot";

// the minor arcana, read the way i read it: a suit (what the card is about)
// meeting a rank (where in the story it falls). each card still has its own
// word and readings, but the suit and rank lines are where they come from

export interface Suit {
  name: "wands" | "cups" | "swords" | "pentacles";
  element: "fire" | "water" | "air" | "earth";
  line: string;
  // the three signs its 2s–10s fall in, three decans to a sign
  signs: [string, string, string];
  // the planet ruling each decan, 2 through 10
  decans: string[];
}

export interface Rank {
  numeral: string;
  name: string;
  line: string;
  // a court card's element, met with its suit's (earth of fire, and so on)
  element?: Suit["element"];
}

export interface MinorCard extends Card {
  suit: Suit;
  rank: Rank;
}

export const SUITS: Suit[] = [
  {
    name: "wands",
    element: "fire",
    line: "will, drive and making things. the cards of what you want and the nerve to go after it.",
    signs: ["aries", "leo", "sagittarius"],
    decans: [
      "mars",
      "the sun",
      "venus",
      "saturn",
      "jupiter",
      "mars",
      "mercury",
      "the moon",
      "saturn",
    ],
  },
  {
    name: "cups",
    element: "water",
    line: "feeling, love and the inner tide. the cards of who you hold and how it feels to.",
    signs: ["cancer", "scorpio", "pisces"],
    decans: [
      "venus",
      "mercury",
      "the moon",
      "mars",
      "the sun",
      "venus",
      "saturn",
      "jupiter",
      "mars",
    ],
  },
  {
    name: "swords",
    element: "air",
    line: "thought, words and the truth, sharp both ways. the cards of the mind, and what it does to you.",
    signs: ["libra", "aquarius", "gemini"],
    decans: [
      "the moon",
      "saturn",
      "jupiter",
      "venus",
      "mercury",
      "the moon",
      "jupiter",
      "mars",
      "the sun",
    ],
  },
  {
    name: "pentacles",
    element: "earth",
    line: "the body, money, work and home. the cards of what you can touch, and what you build to last.",
    signs: ["capricorn", "taurus", "virgo"],
    decans: [
      "jupiter",
      "mars",
      "the sun",
      "mercury",
      "the moon",
      "saturn",
      "the sun",
      "venus",
      "mercury",
    ],
  },
];

export const RANKS: Rank[] = [
  {
    numeral: "ace",
    name: "Ace",
    line: "the seed: the suit's whole power, before it's been spent on anything.",
  },
  { numeral: "II", name: "Two", line: "a pair, and the choice between them." },
  {
    numeral: "III",
    name: "Three",
    line: "the first growth, usually with company.",
  },
  {
    numeral: "IV",
    name: "Four",
    line: "four walls: steady, and sometimes stuck.",
  },
  {
    numeral: "V",
    name: "Five",
    line: "the wobble. something breaks so it can be rebuilt.",
  },
  {
    numeral: "VI",
    name: "Six",
    line: "balance found again, often by giving or moving on.",
  },
  {
    numeral: "VII",
    name: "Seven",
    line: "a test: what you hold onto, and why.",
  },
  {
    numeral: "VIII",
    name: "Eight",
    line: "movement and practice, the suit gathering speed.",
  },
  {
    numeral: "IX",
    name: "Nine",
    line: "nearly there, alone with what you've made.",
  },
  { numeral: "X", name: "Ten", line: "the cycle full, and the weight of it." },
  {
    numeral: "page",
    name: "Page",
    line: "the student: the suit's message, new in the hand.",
    element: "earth",
  },
  {
    numeral: "knight",
    name: "Knight",
    line: "the suit in motion, all the way to excess.",
    element: "air",
  },
  {
    numeral: "queen",
    name: "Queen",
    line: "the suit held inside and tended.",
    element: "water",
  },
  {
    numeral: "king",
    name: "King",
    line: "the suit held outward, in charge.",
    element: "fire",
  },
];

// [keyword, upright, reversed] for each rank, ace to king
type Reading = [string, string, string];

const READINGS: Record<Suit["name"], Reading[]> = {
  wands: [
    [
      "spark",
      "a lit match held out to you. an idea with heat in it, and the urge to start now.",
      "a spark that won't catch, or one shielded so well it never gets air.",
    ],
    [
      "planning",
      "the world in one hand, the plan in the other. deciding where the fire goes next.",
      "planning so long the moment passes, or fear of leaving the walls.",
    ],
    [
      "expansion",
      "ships on the horizon: what you set going comes back bigger.",
      "delays at sea, or looking so far ahead you miss what's landed.",
    ],
    [
      "homecoming",
      "a garland over the gate. welcome, home, and a milestone worth marking.",
      "a party that feels hollow, or a home not quite settled.",
    ],
    [
      "friction",
      "everyone swinging at once. competition and the noise of too many wills.",
      "dodging the fight that would clear the air, or finally calling a truce.",
    ],
    [
      "victory",
      "riding home with the laurel on. recognition earned in public.",
      "praise that doesn't land, or needing it too much.",
    ],
    [
      "defiance",
      "holding the high ground against all comers. standing up for what you built.",
      "worn down by defending it, or fighting battles nobody started.",
    ],
    [
      "speed",
      "everything in flight at once. news, movement, things finally moving.",
      "rush and scatter, or a delay that makes you itch.",
    ],
    [
      "resilience",
      "bandaged and still on guard. one more push from the edge of tired.",
      "too wary to rest, or ready at last to put the staff down.",
    ],
    [
      "burden",
      "carrying every staff yourself, nearly home. responsibility taken too far.",
      "learning to set some down, or buckling under all of it.",
    ],
    [
      "curiosity",
      "a messenger with a new flame. enthusiasm, exploring, a first try.",
      "excitement that fizzles, or an idea dropped before it's tested.",
    ],
    [
      "adventure",
      "charging off with the fire lit. bold, quick and a little reckless.",
      "haste, temper, and leaving things half-burned.",
    ],
    [
      "confidence",
      "warm, magnetic and self-assured. the fire kept and shared.",
      "jealousy, or burning bright to hide the doubt.",
    ],
    [
      "vision",
      "leading with a vision and making others want it too.",
      "impatience, or a vision with room for nobody else.",
    ],
  ],
  cups: [
    [
      "love",
      "the cup overflowing. a new feeling, an open heart, love offered.",
      "a heart held shut, or feelings poured out with nothing back.",
    ],
    [
      "union",
      "two cups raised to each other. attraction, partnership, being met.",
      "a bond out of balance, or a toast that doesn't ring true.",
    ],
    [
      "friendship",
      "friends dancing with their cups up. joy, community, celebrating together.",
      "too much of the party, or feeling left outside the circle.",
    ],
    [
      "apathy",
      "a cup held out and not seen. boredom, withdrawal, staring at what's missing.",
      "looking up at last and taking what's offered.",
    ],
    [
      "grief",
      "three cups spilled, two still standing behind you. loss, and the turn toward what's left.",
      "grief starting to lift, or refusing to turn round.",
    ],
    [
      "nostalgia",
      "flowers from the past. childhood, innocence, kindness remembered.",
      "living in the past, or finally growing out of it.",
    ],
    [
      "illusion",
      "too many cups, a dream in each. choices, fantasy, wishful thinking.",
      "the haze lifts and one cup turns out to be real.",
    ],
    [
      "leaving",
      "walking away from cups you stacked yourself. leaving what no longer fills you.",
      "afraid to go, or drifting without knowing why.",
    ],
    [
      "contentment",
      "the wish card. satisfaction, comfort, getting what you hoped for.",
      "smugness, or a wish granted that didn't fill the gap.",
    ],
    [
      "harmony",
      "a rainbow over home. lasting happiness and the people who make it.",
      "a picture-perfect home that isn't, or a rift in the family.",
    ],
    [
      "wonder",
      "a fish leaps out of the cup. a soft surprise, a tender start.",
      "moodiness, or a feeling kept too private to grow.",
    ],
    [
      "romance",
      "the cup offered from a slow white horse. charm, ideals, following the heart.",
      "moody and unreliable, or in love with being in love.",
    ],
    [
      "compassion",
      "the one who listens. intuition and care, feeling deeply without drowning.",
      "giving until empty, or swamped by everyone else's feelings.",
    ],
    [
      "composure",
      "calm on a rough sea. emotional balance and a kindness that holds.",
      "feelings bottled until they spill, or a quiet kind of manipulation.",
    ],
  ],
  swords: [
    [
      "clarity",
      "a blade through the fog. a breakthrough, a truth, a clear head.",
      "confusion, or a sharp idea used to wound.",
    ],
    [
      "stalemate",
      "blindfolded, swords crossed. a choice avoided by not looking.",
      "the blindfold slips: too much to take in, or the choice forced.",
    ],
    [
      "heartbreak",
      "three blades through the heart. sorrow, and the truth that caused it.",
      "healing slowly, or holding on to the hurt.",
    ],
    [
      "rest",
      "lying still in the chapel. recovery and quiet after the fight.",
      "restless, burnt out, or back on your feet too soon.",
    ],
    [
      "hollow win",
      "winning the argument and losing the friends.",
      "making amends, or carrying the grudge home.",
    ],
    [
      "passage",
      "a quiet boat to calmer water. moving on from the hard thing.",
      "stuck midstream, or bringing the baggage along.",
    ],
    [
      "stealth",
      "sneaking off with the swords. strategy, secrecy, getting away with it.",
      "coming clean, or getting caught.",
    ],
    [
      "restriction",
      "bound and blindfolded with the way out open. a trap mostly in the mind.",
      "the knots loosening, the way out coming into view.",
    ],
    [
      "anxiety",
      "awake at three in the morning. worry louder than the facts.",
      "dawn coming, or the worry at its very worst.",
    ],
    [
      "rock bottom",
      "the end, at last. it can't get worse, and the sun is coming up.",
      "recovering, or refusing to let the ending end.",
    ],
    [
      "inquiry",
      "sword raised, watching the wind. wit, curiosity, new ideas.",
      "gossip, or all talk and no follow-through.",
    ],
    [
      "haste",
      "charging into the wind. ambition, fast thinking, a sharp tongue.",
      "reckless, rude, or rushing in with no plan at all.",
    ],
    [
      "perception",
      "clear-eyed and honest. boundaries, and the truth told kindly.",
      "coldness, or honesty used as a weapon.",
    ],
    [
      "judgement",
      "the clear mind in charge. reason, fairness, a straight answer.",
      "cruel logic, or power with no empathy in it.",
    ],
  ],
  pentacles: [
    [
      "opportunity",
      "a coin held out from the clouds. a new start in work, money or the body.",
      "a chance missed, or a plan with no ground under it.",
    ],
    [
      "juggling",
      "two coins on a rolling sea. adapting and keeping everything afloat.",
      "dropping one, or saying yes to too much.",
    ],
    [
      "craft",
      "the work learned together. skill, collaboration, good work noticed.",
      "a team out of step, or work done without care.",
    ],
    [
      "holding on",
      "a coin clutched in each hand. saving, security, a closed fist.",
      "loosening the grip at last, or holding tighter than ever.",
    ],
    [
      "hardship",
      "out in the snow, past the lit window. worry, and help nearer than it looks.",
      "the thaw, or finally asking for help.",
    ],
    [
      "generosity",
      "scales and coins. giving, receiving, sharing what you have.",
      "strings attached, or a debt that sours it.",
    ],
    [
      "patience",
      "leaning on the hoe, watching it grow. long work and a harvest to wait for.",
      "impatience, or effort that isn't paying back.",
    ],
    [
      "practice",
      "one coin at a time. getting good at the thing by doing it.",
      "perfectionism, or work done by rote.",
    ],
    [
      "self-reliance",
      "in a garden you grew yourself. independence, ease, a little luxury.",
      "comfort that's started to wall you in.",
    ],
    [
      "legacy",
      "the family and the house. roots, inheritance, what lasts.",
      "money trouble at home, or something handed down you don't want.",
    ],
    [
      "study",
      "turning the coin over to learn it. a new skill, a plan, a good student.",
      "procrastinating, or learning that never turns into doing.",
    ],
    [
      "steadiness",
      "slow and sure on a heavy horse. routine, reliability, the long haul.",
      "a rut, or the boredom of it.",
    ],
    [
      "nurture",
      "comfort and practicality. a home that feeds people.",
      "smothering, or forgetting yourself for the work.",
    ],
    [
      "prosperity",
      "the one who built it. success, security, a steady hand.",
      "greed, or worth measured only in coins.",
    ],
  ],
};

// where a card sits in the golden dawn's scheme: aces are the element's
// root, 2s–10s a planet in a sign, courts an element within the suit's
function correspondence(suit: Suit, index: number): string {
  const rank = RANKS[index];
  if (index === 0) return `the root of ${suit.element}`;
  if (rank.element) return `${rank.element} of ${suit.element}`;
  const decan = index - 1;
  return `${suit.decans[decan]} in ${suit.signs[Math.floor(decan / 3)]}`;
}

export const MINOR_ARCANA: MinorCard[] = SUITS.flatMap((suit) =>
  RANKS.map((rank, i) => {
    const [keyword, upright, reversed] = READINGS[suit.name][i];
    const name = `${rank.name} of ${suit.name[0].toUpperCase()}${suit.name.slice(1)}`;
    return {
      numeral: rank.numeral,
      name,
      keyword,
      slug: name.toLowerCase().replaceAll(" ", "-"),
      upright,
      reversed,
      correspondence: correspondence(suit, i),
      suit,
      rank,
    };
  }),
);

export const isMinor = (card: Card): card is MinorCard => "suit" in card;
