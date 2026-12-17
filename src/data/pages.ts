export type PageKey =
  | "home"
  | "work"
  | "blog"
  | "collection"
  | "craft"
  | "listening"
  | "friends"
  | "fleet"
  | "support"
  | "brand"
  | "notFound";

// the strip's groups, in the order it shows them
export const STRIP_GROUPS = ["start", "tech", "personal", "end"] as const;
export type StripGroup = (typeof STRIP_GROUPS)[number];

export interface SitePage {
  key: PageKey;
  num: number;
  // its group on the strip up top: home to start, the making side, the
  // living side, then support to end.
  // pages without one are in the eye's index only
  strip?: StripGroup;
  // false keeps it out of the eye's index of pages (the 404)
  index?: false;
  path: string;
  title: string;
  description: string;
}

// each page owns a number, its "no." on the garment label. they run in
// the nav's order: home, the tech pages, the personal ones, then the rest
export const PAGES: Record<PageKey, SitePage> = {
  home: {
    key: "home",
    num: 0,
    strip: "start",
    path: "/",
    title: "isabel",
    description:
      "isabel roses: software engineer, nixpkgs committer and witch, working on infrastructure and developer tooling.",
  },
  work: {
    key: "work",
    num: 2,
    strip: "tech",
    path: "/work",
    title: "work",
    description: "my projects, skills and open source work.",
  },
  blog: {
    key: "blog",
    num: 1,
    strip: "tech",
    path: "/blog",
    title: "writing",
    description: "my writing, mostly about nix.",
  },
  collection: {
    key: "collection",
    num: 4,
    strip: "personal",
    path: "/collection",
    title: "collection",
    description: "my looks. every fit has a theme.",
  },
  craft: {
    key: "craft",
    num: 5,
    strip: "personal",
    path: "/craft",
    title: "the craft",
    description: "tarot, the moon, and the wheel of the year.",
  },
  listening: {
    key: "listening",
    num: 6,
    strip: "personal",
    path: "/listening",
    title: "listening",
    description: "what i'm listening to right now.",
  },
  friends: {
    key: "friends",
    num: 7,
    strip: "personal",
    path: "/friends",
    title: "coven",
    description: "my friends, their badges, and the webrings i'm in.",
  },
  fleet: {
    key: "fleet",
    num: 3,
    strip: "tech",
    path: "/fleet",
    title: "fleet",
    description:
      "the machines and services i run from one nix flake, and what i use every day.",
  },
  support: {
    key: "support",
    num: 8,
    strip: "end",
    path: "/support",
    title: "support",
    description: "ways to support my work: ko-fi, github sponsors or crypto.",
  },
  brand: {
    key: "brand",
    num: 9,
    path: "/brand",
    title: "brand",
    description: "the mark, the type, the colours, and the pfp.",
  },
  notFound: {
    key: "notFound",
    num: 10,
    index: false,
    path: "/404",
    title: "lost",
    description: "this page doesn't exist.",
  },
};

// every page in the eye's index, by number
export const INDEX_PAGES: SitePage[] = Object.values(PAGES)
  .filter((p) => p.index !== false)
  .sort((a, b) => a.num - b.num);

// the strip up top: each group's pages in number order, groups in order
export const STRIP: SitePage[][] = STRIP_GROUPS.map((group) =>
  INDEX_PAGES.filter((p) => p.strip === group),
);
