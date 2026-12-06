export interface Symbol {
  name: string;
  glyph: "eye" | "pentacle" | "rose";
  line: string;
}

export const SYMBOLS: Symbol[] = [
  {
    name: "the evil eye",
    glyph: "eye",
    line: "a ward that stares back. it catches envy before it lands, which is why it's the mark on every page here.",
  },
  {
    name: "the pentacle",
    glyph: "pentacle",
    line: "earth, air, fire, water and spirit, held inside a circle. protection, and a reminder that everything is connected.",
  },
  {
    name: "the rose",
    glyph: "rose",
    line: "love with thorns on. worn as rings and nets; the softest thing in the kit that can still draw blood.",
  },
];
