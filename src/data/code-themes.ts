import { PALETTE } from "./brand.ts";

// code block themes cut from the site's own palette: ink or bone text, a
// muted rule colour for comments and punctuation, oxblood for keywords and
// numbers, gold for strings
type Scheme = keyof typeof PALETTE;

const ACCENTS: Record<
  Scheme,
  { keyword: string; string: string; type: string; surface: string }
> = {
  dark: {
    keyword: "#e0a3ad",
    string: "#d4b47a",
    type: "#cbbba3",
    surface: "#191817",
  },
  light: {
    keyword: "#8a1f2f",
    string: "#7a5a1a",
    type: "#5a4a32",
    surface: "#ebe5da",
  },
};

function theme(scheme: Scheme) {
  const p = PALETTE[scheme];
  const a = ACCENTS[scheme];
  return {
    name: `atelier-${scheme}`,
    type: scheme,
    colors: {
      "editor.background": a.surface,
      "editor.foreground": p.fg,
      "editor.selectionBackground": p.rule,
    },
    tokenColors: [
      {
        scope: ["comment", "punctuation.definition.comment"],
        settings: { foreground: p.muted, fontStyle: "italic" },
      },
      {
        scope: ["keyword", "storage", "storage.type", "keyword.operator.new"],
        settings: { foreground: a.keyword },
      },
      {
        scope: ["string", "string.quoted", "markup.inline.raw"],
        settings: { foreground: a.string },
      },
      {
        scope: ["constant.numeric", "constant.language", "constant.character"],
        settings: { foreground: a.keyword },
      },
      {
        scope: ["entity.name.type", "support.type", "entity.name.class"],
        settings: { foreground: a.type },
      },
      {
        scope: ["entity.name.function", "support.function"],
        settings: { foreground: p.fg, fontStyle: "bold" },
      },
      {
        scope: [
          "variable.parameter",
          "variable.other.property",
          "entity.other.attribute-name",
        ],
        settings: { foreground: a.type },
      },
      {
        scope: ["punctuation", "meta.brace", "keyword.operator"],
        settings: { foreground: p.muted },
      },
      { scope: ["markup.deleted"], settings: { foreground: a.keyword } },
      { scope: ["markup.inserted"], settings: { foreground: a.string } },
    ],
  };
}

export const atelierDark = theme("dark");
export const atelierLight = theme("light");
