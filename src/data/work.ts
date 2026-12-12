// relative imports here on purpose: `just stars` runs this under plain node,
// which doesn't know the tsconfig path aliases
import { caseStudyPath } from "../lib/routes.ts";
import { repoSlug } from "../lib/stars.ts";
import type { Snapshot } from "../lib/snapshot-kinds.ts";
import starCounts from "./stars.json" with { type: "json" };
import { DOTFILES } from "./site.ts";

export interface Project {
  name: string;
  description: string;
  repo?: string;
  href?: string;
  stars: number; // from stars.json; refresh with `just stars`
  lang: string;
}

// shown however old the snapshot is: a star count only drifts up
const STARS = (starCounts as Snapshot<"stars">).stars;
export const PROJECTS: Project[] = (
  [
    {
      name: "dotfiles",
      description:
        "my over complex system configurations: the one flake behind my whole fleet",
      repo: DOTFILES,
      href: "/fleet",
      lang: "nix",
    },
    {
      name: "catppuccin/nix",
      description:
        "soothing pastel nixos and home manager modules; i maintain it",
      repo: "https://github.com/catppuccin/nix",
      lang: "nix",
    },
    {
      name: "lix-diff",
      description:
        "turns nix store diff-closures output into a readable summary",
      repo: "https://github.com/isabelroses/lix-diff",
      href: caseStudyPath("lix-diff"),
      lang: "rust",
    },
    {
      name: "izrss",
      description: "an rss feed reader for the terminal",
      repo: "https://github.com/isabelroses/izrss",
      lang: "go",
    },
    {
      name: "nixpkgs-prs-bot",
      description: "posts the day's merged nixpkgs prs",
      repo: "https://github.com/isabelroses/nixpkgs-prs-bot",
      lang: "rust",
    },
    {
      name: "freeze.nvim",
      description: "a wrapper for charm's freeze cli tool for usage in neovim",
      repo: "https://github.com/charm-community/freeze.nvim",
      lang: "lua",
    },
    {
      name: "chessdle",
      description:
        "wordle-style daily chess puzzles, go api + react native; my final-year project",
      href: "https://chessdle.isabelroses.com",
      lang: "go",
    },
    {
      name: "website",
      description: "the site you're on",
      repo: "https://github.com/isabelroses/website",
      href: "https://isabelroses.com",
      lang: "astro",
    },
  ] satisfies Omit<Project, "stars">[]
).map((p) => ({ ...p, stars: STARS[repoSlug(p.repo) ?? ""] ?? 0 }));

// what the nixpkgs work is, on /work and atop /work/nixpkgs
export const NIXPKGS_INTRO =
  "i've been a nixpkgs committer since april 2024 and sit on the darwin maintainers team. most of the job is review: reading other people's changes, building them, and merging what's ready. the rest is keeping my own packages and modules current.";

export const SKILLS: {
  group: "languages" | "infra" | "frameworks" | "tools";
  items: string[];
  lead: string[];
}[] = [
  {
    group: "languages",
    items: [
      "Rust",
      "Go",
      "Nix",
      "Python",
      "TypeScript/JavaScript",
      "Bash",
      "SQL",
      "Lua",
      "Java",
    ],
    lead: ["Rust", "Go", "Nix"],
  },
  {
    group: "infra",
    items: [
      "NixOS",
      "Linux",
      "Docker",
      "Nginx",
      "GitHub Actions",
      "PostgreSQL",
      "SQLite",
    ],
    lead: ["NixOS", "Linux"],
  },
  {
    group: "frameworks",
    items: ["Astro", "Tailwind", "React", "React Native/Expo", "Echo", "GORM"],
    lead: [],
  },
  {
    group: "tools",
    items: ["Git", "Neovim", "GitLab", "Typst"],
    lead: [],
  },
];
