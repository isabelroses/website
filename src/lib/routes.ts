// where everything the site builds lives: every page links with these, and
// every dynamic page in src/pages takes its params from the same one, so a
// link and the page it goes to can't drift apart: params: cardPath.params(c)

// a link builder for a dynamic page, carrying the params that page's
// getStaticPaths hands astro. `path` is the page's place in src/pages
const route = <T, P extends Record<string, string>>(
  params: (item: T) => P,
  path: (params: P) => string,
) => Object.assign((item: T) => path(params(item)), { params });

// src/pages/blog/[...slug].astro
export const postPath = route(
  ({ id }: { id: string }) => ({ slug: id }),
  ({ slug }) => `/blog/${slug}`,
);

// the post's link preview card, also sequoia's cover image:
// src/pages/blog/[...slug].png.ts
export const postCardPath = route(
  ({ id }: { id: string }) => ({ slug: id }),
  ({ slug }) => `/blog/${slug}.png`,
);

// src/pages/blog/tag/[tag].astro
export const tagPath = route(
  (tag: string) => ({ tag }),
  ({ tag }) => `/blog/tag/${tag}`,
);

// src/pages/collection/[look].astro
export const lookPath = route(
  ({ id }: { id: string }) => ({ look: id }),
  ({ look }) => `/collection/${look}`,
);

// a tarot card's page: /craft/tarot/the-fool, /craft/tarot/ace-of-cups
export const cardPath = route(
  ({ slug }: { slug: string }) => ({ card: slug }),
  ({ card }) => `/craft/tarot/${card}`,
);

// a suit of the minor arcana: /craft/tarot/suit/cups
export const suitPath = route(
  ({ name }: { name: string }) => ({ suit: name }),
  ({ suit }) => `/craft/tarot/suit/${suit}`,
);

// a card drawn at random, and somewhere on the site it sends you
export const DRAW_PATH = "/craft/draw";

// a machine's page on /fleet
export const machinePath = route(
  ({ name }: { name: string }) => ({ name }),
  ({ name }) => `/fleet/${name}`,
);

// a case study under /work: /work/chessdle, /work/nixpkgs
export const caseStudyPath = (name: string) => `/work/${name}`;

// a year in music
export const wrappedPath = route(
  ({ year }: { year: number }) => ({ year: String(year) }),
  ({ year }) => `/listening/${year}`,
);

// a top-level page's link preview card, by its key in data/pages
export const pageCardPath = route(
  (key: string) => ({ page: key }),
  ({ page }) => `/og/${page}.png`,
);

export const FEEDS = {
  posts: "/feed.xml",
  looks: "/collection/feed.xml",
} as const;
