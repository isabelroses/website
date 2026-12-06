# isabelroses.com: the atelier rebuild

## Intent

A personal site for Isabel: a nix user, developer and witch. Its job is to
**get recruiters interested** while still being clearly hers: alt and dark,
punk at heart, dressed in Prada/MM6 restraint, with tarot, spells, the evil
eye and the pentacle woven through.

Recruiters are the main reader. Everything else (fashion, the craft, music)
is the personality layer that makes her memorable, not the pitch.

## Goals

- In ~10 seconds on `/`, a recruiter knows: who she is, what she does (nix,
  infra, open source), the proof (nixpkgs committer, catppuccin/nix), and
  can download the CV and get in touch.
- Each interest has its own page with room to grow: fashion, witchcraft,
  music.
- The existing 15 posts keep working at `/blog/<slug>`, including the legacy
  redirects and their atproto records (`atUri` frontmatter).

## Non-goals

- No CMS, comments, accounts or analytics dashboard.
- No webrings, friends badges or donate page (removed in the strip-down;
  can return later as a separate request).
- No light theme for now. The site is dark only (see Constraints).

## Anti-goals (failure even if it works)

- Reads as a costume or theme park: blackletter and pentagrams everywhere,
  witchy decoration drowning out the work. The craft is in the details.
- Generic "dev portfolio" template look.
- A recruiter can't find the CV or a contact within one scroll of `/`.
- Empty or "coming soon" interest pages. A page ships with real content or
  is not linked.

## Constraints

- Stack stays: Astro 7, Tailwind 4, satteri markdown pipeline,
  expressive-code, nix flake build (`nix flake check` in CI), pnpm.
- Posts loader `src/content.config.ts` and post frontmatter are unchanged.
  `atUri` is tool-managed by sequoia and must not be restructured.
- `build.format: "file"`, `trailingSlash: "never"` stay, so existing URLs
  don't change.
- Static output. The nix build runs in a sandbox with **no network**, so
  nothing may be fetched during `astro build`. Live data (now playing) is
  fetched in the browser, as the previous site did. Bluesky content is
  synced by a local script and committed (see Content sources).
- No brand logos or marks from Prada/MM6. The look is inspired by them, not
  copied: a numbered label strip, a triangle motif, garment-tag details.

## Approaches considered

1. **One long front page + blog.** Fewest clicks for recruiters, least
   to maintain; interests capped at one section each.
2. **Front page + separate pages per area** ← _chosen by Isabel._ Each
   interest can grow into a real page (e.g. a fashion gallery); costs more
   clicks and more pages to keep filled.
3. Switching stack was rejected: the Astro/nix setup, loader and
   now-playing code already exist.

## Decided

### Visual direction: "Atelier" (option B of the mockups)

- **Palette:** ground `#111`, text bone `#e9e4da`, muted `#8a857c`, rules
  `#2c2a27`. One accent allowed for the craft details (oxblood `#7a1424` or
  gold `#c9a96a`, builder's pick; use it sparingly).
- **Type:** an italic high-contrast serif for her name and headings (mockup
  used Bodoni Moda); IBM Plex Mono for body and UI (font file already in
  git history). Self-host the fonts as woff2 in `public/fonts`.
- **Collection numbering:** sections, projects and posts are numbered rows
  (`001`, `002`…) with thin rules between them.
- **Label strip:** an MM6-style `0 1 2 … 23` strip at the top of each page,
  with the current page's number circled. That gives the nav structure:
  each page owns a number.
- **Garment tag:** a small tag ("handmade · do not tumble dry") in the
  footer, with an inverted triangle mark.
- **Witch details, used sparingly:** a line-drawn evil eye as favicon and
  site mark; a pentacle as a section divider; a "card of the day" (one
  tarot card picked per build or per visit) shown small like a sewn-in
  label.

### Pages

| Path          | Label № | Content                                                                                                                                                                                                                                                |
| ------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/`           | 0       | Name, one-line role ("nix & infrastructure engineer", wording TBD by Isabel), proof line (nixpkgs committer, catppuccin moderator), **CV download**, contact links, then teasers: top 3 projects, latest 3 posts, one line each to the interest pages. |
| `/work`       | 1       | Projects as numbered rows (name, one-liner, stars, repo link), plus a skills list. Seed data: catppuccin/nix ★777, izrss ★60, dotfiles ★456, freeze.nvim ★89, website ★30, bellado ★14 (from git history `src/lib/consts.ts`).                         |
| `/blog`       | 2       | All posts, numbered, newest first; archived posts marked. `/blog/<slug>` renders a post. Drafts excluded from build.                                                                                                                                   |
| `/collection` | 3       | Fashion: looks, brands she loves (Prada, MM6), alt/punk influences.                                                                                                                                                                                    |
| `/craft`      | 4       | Witchcraft: tarot, spells, evil eye, pentacle. Home of the card of the day.                                                                                                                                                                            |
| `/listening`  | 5       | Music: now playing plus recent plays, styled as a care label.                                                                                                                                                                                          |
| `/404`        | 23      | On-theme not-found page.                                                                                                                                                                                                                               |

### Recruiter path

- CV PDF restored from git history (`public/isabel_roses_cv.pdf`) and
  linked from `/` above the fold and from `/work`.
- Contact block on `/` and in the footer: email, GitHub, Bluesky,
  fediverse (handles in git history `src/lib/consts.ts`).

### Data and reuse

- Now playing: restore `src/lib/now-playing.ts` from git history (reads
  her atproto PDS teal.fm records, last.fm profile link as fallback),
  fetched client-side.
- Projects, links: a small typed data module, restored and trimmed from
  the old `consts.ts`.
- RSS feed `/feed.xml` and sitemap come back (were in git history).

## Left to the builder

- Component breakdown, file layout, Tailwind tokens.
- Exact serif choice (any free, self-hostable italic high-contrast serif).
- Card of the day: per build vs. per visit (a small client script).
- Code block theme that suits the palette.
- Whether OG images come back (old satori setup is in git history);
  nice-to-have, not required.
- Responsive behaviour, provided it holds at phone width.

## Content sources (answered by Isabel)

### `/collection` and `/craft`: from her Bluesky and Instagram

- Her Bluesky media posts mix fits with memes and screenshots, so pulling
  everything won't work. **Builder's approach (my call):** a curated data
  file per page (`src/data/collection.ts`, `src/data/craft.ts`) listing
  Bluesky post AT-URIs. A local `just sync` script fetches each post from
  her PDS (`https://pds.isabelroses.com`, DID
  `did:plc:qxichs7jsycphrsmbujwqbfb`): text, images and alt text. It writes
  JSON plus the image files into the repo, where they're committed and go
  through `astro:assets`. Each entry links back to its post.
- She notes that "all my fits have themes" (e.g. "unholyness": a hat that
  says "faithless"). On `/collection`, each look is a numbered row or card
  with its **theme as the title**.
- Instagram: there's no usable public API without a Meta app token, so it's
  a **profile link** on both pages and in the contact block, not an embed.
  Handle: `isabel.roses` (https://www.instagram.com/isabel.roses).
- Seed each page with whatever posts she picks. Until a page has at least
  3 entries it stays unlinked (anti-goal: no empty pages).

### Skills (`/work`), from the committed CV and her GitHub

The CV (`public/isabel_roses_cv.pdf`, committed 2026-11-16) is current and
is restored as-is. Her title from it: **"Software Engineer · Infrastructure
& Developer Tooling"**. That replaces the "wording TBD" role line on `/`.

GitHub (non-fork, non-archived repos) agrees with the CV: Nix (5 repos,
477★), Rust (5, 98★), Go (3, 67★), then Lua, TypeScript and Astro.

Skills list, grouped like the CV, with the leading items emphasised:

- **Languages:** **Rust, Go, Nix**, Python, TypeScript/JavaScript, Bash, SQL, Lua
- **Infra:** **NixOS, Linux**, Docker, Nginx, GitHub Actions, PostgreSQL, SQLite
- **Frameworks:** Astro, Tailwind, React, React Native/Expo, Echo, GORM
- **Tools:** Git, Neovim, GitLab, Typst

Java is in the CV but has no presence on GitHub, so it's left off the site
(the CV still lists it).

Proof points for `/` and `/work`, from the CV:

- nixpkgs committer and Darwin maintainers team since Apr 2024: 560+ PR
  reviews, 175 merged PRs, 30+ packages, 3 NixOS modules
- catppuccin/nix maintainer: 116 merged PRs, 149 reviews
- First Class Honours BSc Computer Science (Aberystwyth, 2026)
- Wants: infrastructure, DevOps or developer-experience roles

Projects on `/work`: catppuccin/nix, lix-diff (Rust, 58★), izrss (Go,
60★), dotfiles (457★), nixpkgs-prs-bot (Rust), freeze.nvim, Chessdle (final-year
project, Go + React Native), this website. Star counts are taken at build
time or kept as a snapshot (builder's pick).

## Calls made without Isabel (check these)

- Tarot "card of the day": the 22 Major Arcana as text and line art, no
  scanned deck.
- Label numbers live in one data module. Unused numbers 6–22 are
  decoration only. At phone width the strip shows just the numbers near
  the current page.
- Bluesky content is curated by post URI, not auto-pulled.
- Java is left off the site's skills.
- Contact email on the site is `jobs@isabelroses.com` (from the CV) for
  recruiters, with `isabel@` in the footer.
