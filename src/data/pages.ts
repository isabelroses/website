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

export interface SitePage {
  key: PageKey;
  num: number;
  // its group on the strip up top: the making side, then the living side.
  // pages without one are in the eye's index only
  strip?: "tech" | "personal";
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
    description: "tarot, the moon, the evil eye and the pentacle.",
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
    path: "/404",
    title: "lost",
    description: "this page doesn't exist.",
  },
};
