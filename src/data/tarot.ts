export interface Card {
  numeral: string;
  name: string;
  keyword: string;
  // the url part: /craft/tarot/the-fool
  slug: string;
  upright: string;
  reversed: string;
  // the golden dawn attribution: a planet, a sign, or an element
  correspondence: string;
}

const card = (c: Omit<Card, "slug">): Card => ({
  ...c,
  slug: c.name.toLowerCase().replaceAll(" ", "-"),
});

export const MAJOR_ARCANA: Card[] = [
  card({
    numeral: "0",
    name: "The Fool",
    keyword: "beginnings",
    upright:
      "a step off the edge before you've seen the bottom. trust, play, and the nerve to start without a plan.",
    reversed:
      "leaping for the thrill of it, or standing at the edge too long to ever jump.",
    correspondence: "air",
  }),
  card({
    numeral: "I",
    name: "The Magician",
    keyword: "will",
    upright:
      "everything you need is already on the table. focus, skill, and making the idea real.",
    reversed:
      "talent left unused, or used to dazzle rather than to make anything.",
    correspondence: "mercury",
  }),
  card({
    numeral: "II",
    name: "The High Priestess",
    keyword: "intuition",
    upright:
      "the quiet knowing under the noise. wait, listen, and let what's hidden surface on its own.",
    reversed:
      "ignoring a gut feeling, or keeping a secret that's started to cost you.",
    correspondence: "the moon",
  }),
  card({
    numeral: "III",
    name: "The Empress",
    keyword: "abundance",
    upright:
      "growth that comes from tending things. comfort, creativity, and a place made lovely.",
    reversed:
      "giving so much there's nothing left, or neglecting what you'd planted.",
    correspondence: "venus",
  }),
  card({
    numeral: "IV",
    name: "The Emperor",
    keyword: "structure",
    upright:
      "rules that hold things up. order, steadiness, and the authority to decide.",
    reversed:
      "control for its own sake: rigid, stubborn, and allergic to being questioned.",
    correspondence: "aries",
  }),
  card({
    numeral: "V",
    name: "The Hierophant",
    keyword: "tradition",
    upright:
      "learning the way it's been done before you change it. teachers, custom, and shared belief.",
    reversed:
      "following a rule nobody remembers the reason for, or breaking one just to be seen to.",
    correspondence: "taurus",
  }),
  card({
    numeral: "VI",
    name: "The Lovers",
    keyword: "choice",
    upright:
      "a choice made with your whole heart. union, honesty, and values that line up.",
    reversed: "a pull in two directions, or a bond that's drifted out of tune.",
    correspondence: "gemini",
  }),
  card({
    numeral: "VII",
    name: "The Chariot",
    keyword: "drive",
    upright:
      "holding opposing forces in check and going anyway. willpower and momentum.",
    reversed: "pulling hard in every direction at once and getting nowhere.",
    correspondence: "cancer",
  }),
  card({
    numeral: "VIII",
    name: "Strength",
    keyword: "courage",
    upright:
      "gentle strength: patience that calms the beast rather than fights it.",
    reversed: "self-doubt, or a temper that's slipped its leash.",
    correspondence: "leo",
  }),
  card({
    numeral: "IX",
    name: "The Hermit",
    keyword: "solitude",
    upright: "stepping away to think. a lantern held up to your own questions.",
    reversed: "withdrawing so far it's become a hiding place.",
    correspondence: "virgo",
  }),
  card({
    numeral: "X",
    name: "Wheel of Fortune",
    keyword: "cycles",
    upright: "the wheel turns: luck, timing, and the change you didn't choose.",
    reversed:
      "fighting a turn that's already come, or a run of bad luck that ends.",
    correspondence: "jupiter",
  }),
  card({
    numeral: "XI",
    name: "Justice",
    keyword: "balance",
    upright:
      "cause and effect, weighed fairly. the truth, and owning your part in it.",
    reversed:
      "an unfair outcome, or dodging the consequences of your own choices.",
    correspondence: "libra",
  }),
  card({
    numeral: "XII",
    name: "The Hanged Man",
    keyword: "surrender",
    upright:
      "letting go to see it upside down. the pause that changes the view.",
    reversed:
      "stalling and calling it patience; a sacrifice that buys nothing.",
    correspondence: "water",
  }),
  card({
    numeral: "XIII",
    name: "Death",
    keyword: "endings",
    upright:
      "rarely literal: an ending that clears the ground for what comes next.",
    reversed: "clinging to what's already over, out of fear of what follows.",
    correspondence: "scorpio",
  }),
  card({
    numeral: "XIV",
    name: "Temperance",
    keyword: "patience",
    upright:
      "mixing opposites slowly until they hold. moderation, healing, the middle way.",
    reversed:
      "excess, rushing, or a balance knocked off by one thing too many.",
    correspondence: "sagittarius",
  }),
  card({
    numeral: "XV",
    name: "The Devil",
    keyword: "desire",
    upright:
      "the chains you could take off and don't. temptation, habit, and want.",
    reversed: "seeing the chain for what it is, and starting to loosen it.",
    correspondence: "capricorn",
  }),
  card({
    numeral: "XVI",
    name: "The Tower",
    keyword: "upheaval",
    upright:
      "the sudden fall of something built on a crack. shocking, then clarifying.",
    reversed: "a collapse put off, or the slow kind that happens out of sight.",
    correspondence: "mars",
  }),
  card({
    numeral: "XVII",
    name: "The Star",
    keyword: "hope",
    upright:
      "calm after the tower. renewal, faith, and a little light to steer by.",
    reversed: "losing heart, or waiting for a sign instead of looking up.",
    correspondence: "aquarius",
  }),
  card({
    numeral: "XVIII",
    name: "The Moon",
    keyword: "illusion",
    upright:
      "the path by moonlight: dreams, fears, and things not quite as they seem.",
    reversed: "the fog lifting, or a fear finally named.",
    correspondence: "pisces",
  }),
  card({
    numeral: "XIX",
    name: "The Sun",
    keyword: "joy",
    upright:
      "warmth and clarity with nothing to hide. success, play, a good day.",
    reversed: "joy dimmed a little: still there, behind a passing cloud.",
    correspondence: "the sun",
  }),
  card({
    numeral: "XX",
    name: "Judgement",
    keyword: "awakening",
    upright:
      "the call you can't ignore. reckoning, release, and rising to answer it.",
    reversed: "self-judgement so loud you can't hear the call at all.",
    correspondence: "fire",
  }),
  card({
    numeral: "XXI",
    name: "The World",
    keyword: "completion",
    upright:
      "a circle closed. arrival, wholeness, and the turn into the next cycle.",
    reversed: "almost there, with one loose thread left to tie.",
    correspondence: "saturn",
  }),
];
