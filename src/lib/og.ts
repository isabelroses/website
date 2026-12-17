import { readFile } from "node:fs/promises";
import { join } from "node:path";
import satori from "satori";
import { PALETTE, TAG } from "@data/brand";
import type { SitePage } from "@data/pages";
import { TITLE_LINE } from "@data/site";
import { kicker } from "@lib/identity";
import { postKicker, type NumberedPost } from "@lib/posts";
import { Resvg } from "@resvg/resvg-js";

// every link preview card: what each says, and the png it's drawn as. the
// endpoints at routes' postCardPath and pageCardPath only serve these, and
// Base gives the size in its og meta tags

export const OG_SIZE = { width: 1200, height: 630 };

const { bg: BG, fg: FG, muted: MUTED, rule: RULE } = PALETTE.dark;

// resolved from the project root: this module is bundled during the build,
// so import.meta.url doesn't point at the source tree
const font = (pkg: string, file: string) =>
  readFile(join(process.cwd(), "node_modules", pkg, "files", file));

let fonts: Promise<Parameters<typeof satori>[1]["fonts"]> | undefined;
const loadFonts = () =>
  (fonts ??= Promise.all([
    font("@fontsource/bodoni-moda", "bodoni-moda-latin-400-italic.woff"),
    font("@fontsource/ibm-plex-mono", "ibm-plex-mono-latin-400-normal.woff"),
  ]).then(([serif, mono]) => [
    { name: "Bodoni Moda", data: serif, weight: 400, style: "italic" },
    { name: "IBM Plex Mono", data: mono, weight: 400, style: "normal" },
  ]));

const TRI = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 12 10"><path d="M0 0 H12 L6 10 Z" fill="${BG}"/></svg>`,
)}`;

let eyeUri: Promise<string> | undefined;
const loadEye = () =>
  (eyeUri ??= readFile(
    join(process.cwd(), "src/icons/evil-eye.svg"),
    "utf8",
  ).then(
    (svg) =>
      `data:image/svg+xml,${encodeURIComponent(svg.replaceAll("currentColor", FG))}`,
  ));

type Node = { type: string; props: Record<string, unknown> };
const h = (
  type: string,
  style: Record<string, unknown>,
  children?: unknown,
  extra: Record<string, unknown> = {},
): Node => ({ type, props: { style, children, ...extra } });

interface OgCard {
  kicker: string;
  title: string;
  subtitle?: string;
}

// a top-level page's card: the home page carries the title line, the rest
// their description
export const pageCard = (page: SitePage): OgCard => ({
  kicker: kicker(page),
  title: page.title,
  subtitle: page.key === "home" ? TITLE_LINE : page.description,
});

// a post's card, named as its own page names it
export const postCard = ({ post, n }: NumberedPost): OgCard => ({
  kicker: postKicker(n),
  title: post.data.title,
  subtitle: post.data.description,
});

// a card as the png its endpoint serves
export const ogResponse = async (card: OgCard) =>
  new Response(new Uint8Array(await renderOg(card)), {
    headers: { "Content-Type": "image/png" },
  });

async function renderOg({ kicker, title, subtitle }: OgCard) {
  const size = title.length > 48 ? 76 : title.length > 24 ? 96 : 128;
  const eye = await loadEye();

  // satori doesn't do border-box, so the canvas is exact and the inset
  // comes from margins on an inner column
  const card = (children: Node[]) =>
    h(
      "div",
      {
        width: OG_SIZE.width,
        height: OG_SIZE.height,
        display: "flex",
        background: BG,
        color: FG,
        fontFamily: "IBM Plex Mono",
      },
      [
        h(
          "div",
          {
            flexGrow: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            margin: "56px 72px",
          },
          children,
        ),
      ],
    );

  const tree = card([
    h(
      "div",
      {
        display: "flex",
        alignItems: "center",
        gap: 24,
        fontSize: 22,
        letterSpacing: 6,
        textTransform: "uppercase",
        color: MUTED,
      },
      [
        h("img", { width: 48, height: 48 }, undefined, {
          src: eye,
          width: 48,
          height: 48,
        }),
        h("span", {}, kicker),
      ],
    ),
    h("div", { display: "flex", flexDirection: "column", gap: 20 }, [
      h(
        "div",
        {
          fontFamily: "Bodoni Moda",
          fontStyle: "italic",
          fontSize: size,
          lineHeight: 1,
          letterSpacing: -2,
        },
        title,
      ),
      ...(subtitle
        ? [h("div", { fontSize: 26, color: MUTED, lineHeight: 1.4 }, subtitle)]
        : []),
    ]),
    h(
      "div",
      {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        borderTop: `1px solid ${RULE}`,
        paddingTop: 28,
      },
      [
        h("span", { fontSize: 24, color: MUTED }, "isabelroses.com"),
        h(
          "div",
          {
            display: "flex",
            alignItems: "center",
            gap: 12,
            background: FG,
            color: BG,
            padding: "12px 20px",
            fontSize: 16,
            letterSpacing: 5,
            textTransform: "uppercase",
          },
          [
            h("img", { width: 14, height: 12 }, undefined, {
              src: TRI,
              width: 14,
              height: 12,
            }),
            h("span", {}, TAG),
          ],
        ),
      ],
    ),
  ]);

  const svg = await satori(tree as never, {
    ...OG_SIZE,
    fonts: await loadFonts(),
  });
  return new Resvg(svg).render().asPng();
}
