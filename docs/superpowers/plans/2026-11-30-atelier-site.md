# Atelier Site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild isabelroses.com as a dark "atelier" portfolio for recruiters, with blog, work, collection (fashion), craft (witchcraft) and listening (music) pages.

**Architecture:** Static Astro site. One page registry (`src/data/pages.ts`) drives the MM6-style label strip, nav and page metadata. Pure logic lives in `src/lib/*.ts` with vitest tests. Bluesky content is synced by a local script into committed JSON + images, because the nix build has no network. Now playing is fetched in the browser.

**Tech Stack:** Astro 7, Tailwind 4, satteri + expressive-code (existing), vitest (new), @fontsource/bodoni-moda + @fontsource/ibm-plex-mono (new), astro-icon with fa7 icons (existing), pnpm, nix flake.

**Spec:** `docs/superpowers/specs/2026-11-30-atelier-site-design.md`

## Global Constraints

- Do not change `src/content.config.ts`, post frontmatter, or any `atUri` value.
- Keep `build.format: "file"`, `trailingSlash: "never"`, `site: "https://isabelroses.com"` and the legacy `redirects` block in `astro.config.ts`.
- Nothing may hit the network during `astro build` (the nix sandbox has none).
- Dark only. Tokens: `--bg #111`, `--fg #e9e4da`, `--muted #8a857c`, `--rule #2c2a27`, `--accent #7a1424` (oxblood, used only for craft details).
- Headings and her name: Bodoni Moda italic 400. Everything else: IBM Plex Mono 400/700.
- No Prada/MM6 logos or marks. Inspired motifs only: number strip, inverted triangle, garment tag.
- Copy is lowercase, matching the existing posts and old site voice.
- Title line: `Software Engineer · Infrastructure & Developer Tooling`.
- Recruiter email `jobs@isabelroses.com`. Footer email `isabel@isabelroses.com`.
- Instagram: `https://www.instagram.com/isabel.roses`.
- Any page or component must hold at 400px width with no horizontal page scroll.
- After any `package.json` change, update `pnpm-lock.yaml` and the `hash` in `nix/package.nix` (build with `nix build -L` and copy the `got:` hash; see the pnpm FOD-hash note: regenerate with `--rebuild` if it seems stable when it shouldn't).

## Review Focus

1. **A curated Bluesky post is deleted, or the PDS is down during `just sync`.** The sync keeps the previously synced entry and warns; it never wipes committed content. Test in Task 5.
2. **A Bluesky image has no alt text.** Alt falls back to the entry's theme, then to `"photo from isabel's bluesky"`, and is never empty. Test in Task 5.
3. **The PDS is unreachable from the visitor's browser.** Now playing and recent plays show the last.fm link fallback, not an empty or broken box. Test in Task 7 (`recentPlays` returns `[]`, component renders fallback).
4. **Phone width with a 24-number label strip.** Only the page numbers and numbers near the current one show. Test in Task 1 (`labelStrip` marks `near`).
5. **Old links:** `/blog/<slug>`, the 11 legacy `-N` redirects and `/feed.xml` still resolve after the rebuild. Verified in Task 3.

---

### Task 1: Tooling and the page registry

**Files:**

- Modify: `package.json` (add `"test": "vitest run"`, devDeps `vitest`, deps `@fontsource/bodoni-moda`, `@fontsource/ibm-plex-mono`), `pnpm-lock.yaml`, `nix/package.nix` (hash), `flake.nix` (add `pnpm run test` after `pnpm run lint` in the check), `tsconfig.json` (no change expected)
- Create: `src/data/pages.ts`, `src/lib/label.ts`
- Test: `src/lib/label.test.ts`

**Interfaces:**

- Produces:

  ```ts
  // src/data/pages.ts
  export type PageKey =
    | "home"
    | "work"
    | "blog"
    | "collection"
    | "craft"
    | "listening"
    | "notFound";
  export interface SitePage {
    key: PageKey;
    num: number;
    path: string;
    title: string;
    description: string;
  }
  export const PAGES: Record<PageKey, SitePage>;
  // nums: home 0, work 1, blog 2, collection 3, craft 4, listening 5, notFound 23
  // paths: "/", "/work", "/blog", "/collection", "/craft", "/listening", "/404"

  // src/lib/label.ts
  export const LIVE_MIN = 3;
  export const isLive: (entries: readonly unknown[]) => boolean; // length >= LIVE_MIN
  export function navPages(live: {
    collection: boolean;
    craft: boolean;
  }): SitePage[]; // ordered by num, excludes notFound, excludes collection/craft when not live
  export interface LabelCell {
    n: number;
    page?: SitePage;
    current: boolean;
    near: boolean;
  }
  export function labelStrip(
    current: number,
    linked: SitePage[],
    total?: number /* 24 */,
  ): LabelCell[];
  ```

- [ ] **Step 1: Add the deps and test script, install, and confirm `pnpm test` runs** (zero tests is OK: `vitest run --passWithNoTests` while empty, then drop the flag once Step 2 lands).

- [ ] **Step 2: Write the failing tests** in `src/lib/label.test.ts`:

```ts
test("strip has 24 cells numbered 0..23", () => {
  const cells = labelStrip(0, navPages({ collection: true, craft: true }));
  expect(cells.map((c) => c.n)).toEqual([...Array(24).keys()]);
});
test("only the current cell is current", () => {
  const cells = labelStrip(2, navPages({ collection: true, craft: true }));
  expect(cells.filter((c) => c.current).map((c) => c.n)).toEqual([2]);
});
test("linked pages attach to their number", () => {
  const cells = labelStrip(0, navPages({ collection: true, craft: true }));
  expect(cells[1].page?.path).toBe("/work");
  expect(cells[7].page).toBeUndefined();
});
test("near = linked page or within 2 of current", () => {
  const cells = labelStrip(23, navPages({ collection: false, craft: false }));
  expect(cells.filter((c) => c.near).map((c) => c.n)).toEqual([
    0, 1, 2, 5, 21, 22, 23,
  ]);
});
test("unlive interest pages are not linked", () => {
  expect(
    navPages({ collection: false, craft: true }).map((p) => p.key),
  ).toEqual(["home", "work", "blog", "craft", "listening"]);
});
test("isLive needs 3 entries", () => {
  expect(isLive([1, 2])).toBe(false);
  expect(isLive([1, 2, 3])).toBe(true);
});
```

- [ ] **Step 3: Run `pnpm test`.** Expected: FAIL, modules not found.
- [ ] **Step 4: Implement `src/data/pages.ts` and `src/lib/label.ts`** to the interfaces above. Titles: `isabel`, `work`, `writing`, `collection`, `the craft`, `listening`, `lost`.
- [ ] **Step 5: Run `pnpm test && pnpm check && pnpm lint`.** Expected: PASS.
- [ ] **Step 6: Update the nix hash.** Run `nix build -L`, paste the `got:` hash into `nix/package.nix`, rerun. Expected: build succeeds.
- [ ] **Step 7: Commit** `feat: add page registry, label strip and test tooling`.

---

### Task 2: Base layout, theme, 404, favicon, CV

**Files:**

- Create: `src/styles/global.css`, `src/layouts/Base.astro`, `src/components/LabelStrip.astro`, `src/components/Footer.astro`, `src/components/EvilEye.astro`, `src/components/Pentacle.astro`, `src/components/Row.astro`, `src/data/site.ts`, `public/favicon.svg`, `src/pages/404.astro`
- Restore: `public/isabel_roses_cv.pdf` (`git show 260bb5b:public/isabel_roses_cv.pdf > public/isabel_roses_cv.pdf`), `public/robots.txt` (from 260bb5b)

**Interfaces:**

- Consumes: `PAGES`, `navPages`, `labelStrip`, `isLive` (Task 1).
- Produces:

  ```ts
  // src/data/site.ts
  export const ATPROTO = {
    did: "did:plc:qxichs7jsycphrsmbujwqbfb",
    pds: "https://pds.isabelroses.com",
  };
  export const LASTFM_PROFILE = "https://www.last.fm/user/isabelroses";
  export const CV_PATH = "/isabel_roses_cv.pdf";
  export const TITLE_LINE =
    "Software Engineer · Infrastructure & Developer Tooling";
  export interface Link {
    label: string;
    handle: string;
    href: string;
    icon: string;
  }
  export const LINKS: Link[]; // email (jobs@), github, bluesky, instagram, fediverse; handles/icons from 260bb5b:src/lib/consts.ts, instagram icon "fa7-brands:instagram"
  ```

  `Base.astro` props: `{ page: SitePage; title?: string; description?: string }`. It renders `<LabelStrip current={page.num} />`, `<slot />` and `<Footer />`, and sets title as `${title ?? page.title} · isabel` (home: just `isabel`).
  `Row.astro` props: `{ n: number; href?: string }` with slots `default` (main text) and `aside` (right column). It renders the `001`-style numbered row with a top rule. Every list on the site uses it.
  Interest pages are live or not based on the synced data lengths (Tasks 5 and 6). Until those exist, `Base` passes `{ collection: false, craft: false }`. Tasks 5 and 6 replace that with `isLive(...)` on their data.

- [ ] **Step 1: Build `global.css`** with the Global Constraints tokens as Tailwind 4 `@theme` vars, the fontsource imports, and the base type scale. Expressive-code needs a dark code theme that reads on `#111` (builder's pick, e.g. `github-dark-dimmed`, set in `astro.config.ts` `themes`).
- [ ] **Step 2: Build the layout pieces.** `LabelStrip`: cells with `near === false` get `hidden sm:inline`; the current cell is circled; linked cells are `<a>`. `Footer`: the garment tag (inverted-triangle mark, text `handmade · do not tumble dry`), `isabel@isabelroses.com`, the LINKS icons, and `© isabel roses`. `EvilEye` and `Pentacle`: inline line-drawn SVGs with `stroke="currentColor"` and a size prop. `favicon.svg`: the evil eye.
- [ ] **Step 3: Write `404.astro`** using `PAGES.notFound`. Copy: `lost thread.` plus a link home.
- [ ] **Step 4: Verify.** Run `pnpm build && test -f dist/404.html && grep -q 'do not tumble dry' dist/404.html && test -f dist/isabel_roses_cv.pdf`. Expected: exit 0. Then `pnpm check && pnpm lint`.
- [ ] **Step 5: Commit** `feat: atelier layout, label strip, footer and 404`.

---

### Task 3: Writing (`/blog`, posts, feed)

**Files:**

- Create: `src/lib/posts.ts`, `src/pages/blog/index.astro`, `src/pages/blog/[...slug].astro`, `src/pages/feed.xml.ts`, `src/lib/feed.ts` (restore from 260bb5b unchanged)
- Test: `src/lib/posts.test.ts`

**Interfaces:**

- Consumes: `Base`, `Row`, `PAGES.blog`.
- Produces:

  ```ts
  export type Post = CollectionEntry<"blog">;
  export const postPath: (post: Post) => string; // `/blog/${post.id}`
  export const lastChanged: (post: Post) => Date; // updated ?? date
  export function sortPosts<T extends { data: { date: Date; draft: boolean } }>(
    entries: T[],
  ): T[]; // drop drafts, newest first
  export const getPosts: () => Promise<Post[]>; // sortPosts(await getCollection("blog"))
  ```

- [ ] **Step 1: Write the failing tests** for `sortPosts`: it drops `draft: true`, and orders `2024-01-02` before `2023-05-01`. Use plain objects; don't import `astro:content` in the test. Keep `sortPosts` in a module the test can import without Astro virtual modules: either `posts.ts` imports `astro:content` only inside `getPosts` via a type-only import, or split `sortPosts` into `src/lib/sort-posts.ts`.
- [ ] **Step 2: Run `pnpm test`.** Expected: FAIL.
- [ ] **Step 3: Implement** `posts.ts`. `/blog` lists posts as `Row`s (n = position, newest = 001; the date goes in the aside; archived posts get an `archived` tag). The post page shows title (serif italic), date, reading time (`remarkPluginFrontmatter.minutes` from the satteri reading-time plugin), and the rendered content with Tailwind typography restyled to the tokens. Pass the `atUri` as `<link rel="site.standard.document" href={atUri}>`, as the old `BaseHead.astro` did; check 260bb5b for the exact tag. `feed.xml.ts`: restore from 260bb5b, swapping imports to the new modules.
- [ ] **Step 4: Run `pnpm test`.** Expected: PASS.
- [ ] **Step 5: Verify old links.** Run:
  ```bash
  pnpm build && for f in src/content/*.md; do s=$(basename "$f" .md); grep -q '^draft: true' "$f" || test -f "dist/blog/$s.html" || echo "MISSING $s"; done; test -f dist/blog/nix-shells-8.html && test -f dist/feed.xml && grep -q 'site.standard.document' dist/blog/nix-shells.html && echo ok
  ```
  Expected: no `MISSING` lines, then `ok`.
- [ ] **Step 6: Commit** `feat: writing index, post pages and feed`.

---

### Task 4: Home and work

**Files:**

- Create: `src/data/work.ts`, `src/pages/index.astro`, `src/pages/work.astro`

**Interfaces:**

- Consumes: `Base`, `Row`, `LINKS`, `CV_PATH`, `TITLE_LINE`, `getPosts`, `postPath`.
- Produces:

  ```ts
  export interface Project {
    name: string;
    description: string;
    repo: string;
    href?: string;
    stars: number;
    lang: string;
  }
  export const PROJECTS: Project[];
  export const SKILLS: {
    group: "languages" | "infra" | "frameworks" | "tools";
    items: string[];
    lead: string[];
  }[];
  export const PROOF: string[];
  ```

- [ ] **Step 1: Fill `work.ts` with the spec's values verbatim.**
      PROJECTS, in this order with these stars:
  - catppuccin/nix (777, Nix)
  - lix-diff (58, Rust: "turns nix store diff-closures output into a readable summary")
  - izrss (60, Go)
  - dotfiles (457, Nix)
  - nixpkgs-prs-bot (8, Rust)
  - freeze.nvim (89, Lua)
  - chessdle (0, Go: "wordle-style daily chess puzzles, go api + react native", no repo link if private; use `href` only)
  - website (30, Astro)

  SKILLS: the four groups exactly as in the spec "Skills" list, with `lead` = the bold items. PROOF: the five CV proof points from the spec.

- [ ] **Step 2: Build `/`.** Above the fold, in order:
  - `isabel` (huge serif italic)
  - TITLE_LINE
  - the proof line `nixpkgs committer · catppuccin/nix maintainer · first class bsc computer science`
  - two buttons: `download cv` → CV_PATH, and `jobs@isabelroses.com` (mailto)
  - the LINKS icons
  - a line naming the roles she wants: infrastructure, devops or developer-experience

  Below: `001 work` (top 3 PROJECTS as Rows + "all work →"), `002 writing` (latest 3 posts), then one Row per live interest page, using its title and a one-line description.

- [ ] **Step 3: Build `/work`.** All PROJECTS as Rows (aside `★{stars}`), then SKILLS (lead items in `--fg` bold, the rest muted), then PROOF, then the CV link again.
- [ ] **Step 4: Verify.** Run `pnpm build && grep -q 'download cv' dist/index.html && grep -q 'lix-diff' dist/work.html && grep -q 'jobs@isabelroses.com' dist/index.html && echo ok`. Expected: `ok`. Note: astro-mail-obfuscation may rewrite mailto links. If the email grep fails, check for its obfuscated form instead and keep that integration.
- [ ] **Step 5: Commit** `feat: home and work pages`.

---

### Task 5: Bluesky sync and `/collection`

**Files:**

- Create: `scripts/sync-bsky.ts`, `src/lib/bsky.ts`, `src/data/curated.ts`, `src/data/bsky/collection.json`, `src/data/bsky/craft.json` (start as `[]`), `src/assets/bsky/.gitkeep`, `src/pages/collection.astro`, `src/components/Look.astro`
- Modify: `justfile` (add `sync: node --experimental-strip-types scripts/sync-bsky.ts`), `src/layouts/Base.astro` (collection liveness from data)
- Test: `src/lib/bsky.test.ts`

**Interfaces:**

- Consumes: `ATPROTO`, `isLive`, `Row`, `Base`.
- Produces:

  ```ts
  // src/data/curated.ts (Isabel edits this)
  export interface Curated {
    uri: string;
    theme?: string;
  } // at://did/app.bsky.feed.post/<rkey>
  export const COLLECTION: Curated[];
  export const CRAFT: Curated[];

  // src/lib/bsky.ts
  export interface SyncedImage {
    file: string;
    alt: string;
    width?: number;
    height?: number;
  } // file = basename in src/assets/bsky
  export interface SyncedPost {
    uri: string;
    url: string;
    theme?: string;
    text: string;
    createdAt: string;
    images: SyncedImage[];
  }
  export function parseAtUri(uri: string): { did: string; rkey: string };
  export function postUrl(uri: string): string; // https://bsky.app/profile/<did>/post/<rkey>
  export function imageRefs(record: unknown): {
    cid: string;
    mime: string;
    alt: string;
    width?: number;
    height?: number;
  }[];
  // handles embed $type app.bsky.embed.images and app.bsky.embed.recordWithMedia (media.images)
  export function altFor(alt: string, theme?: string): string; // alt || theme || "photo from isabel's bluesky"
  export async function syncList(
    list: Curated[],
    previous: SyncedPost[],
    fetchFn: typeof fetch,
    saveBlob: (file: string, data: ArrayBuffer) => Promise<void>,
  ): Promise<{ posts: SyncedPost[]; warnings: string[] }>;
  ```

  Record: `GET {pds}/xrpc/com.atproto.repo.getRecord?repo={did}&collection=app.bsky.feed.post&rkey={rkey}`. Blob: `GET {pds}/xrpc/com.atproto.sync.getBlob?did={did}&cid={cid}`. Image file name: `{rkey}-{i}.{jpg|png|webp}` from the mime type.

- [ ] **Step 1: Write the failing tests:**
  - `parseAtUri("at://did:plc:x/app.bsky.feed.post/abc")` → `{ did: "did:plc:x", rkey: "abc" }`
  - `imageRefs` finds two images in an `app.bsky.embed.images` record, and one in a `recordWithMedia` record
  - `altFor("", "unholyness")` → `"unholyness"`; `altFor("", undefined)` → `"photo from isabel's bluesky"`
  - Review Focus 1: `syncList` with a fetch that returns 404 for the record keeps the matching entry from `previous` and adds a warning. With a fetch that rejects (network down), all previous entries come back unchanged.
  - `syncList` copies `theme` from the curated list onto the result.
- [ ] **Step 2: Run `pnpm test`.** Expected: FAIL.
- [ ] **Step 3: Implement `bsky.ts`**, then `scripts/sync-bsky.ts`. The script reads the curated lists and the existing JSON, calls `syncList` for each, writes the JSON pretty-printed, saves blobs to `src/assets/bsky/`, prints warnings, and exits 0.
- [ ] **Step 4: Run `pnpm test`.** Expected: PASS.
- [ ] **Step 5: Seed `COLLECTION`** with her fit posts. Find them via `app.bsky.feed.getAuthorFeed?actor={did}&filter=posts_with_media` on `public.api.bsky.app`. Known example: the post starting "this ones theme is unholyness". Set `theme` from her wording. Run `just sync`, then check `src/data/bsky/collection.json` has entries with non-empty `alt` and files that exist.
- [ ] **Step 6: Build `/collection`.** Each look is a `Look` component: numbered label (`look 001`), theme as a serif italic title, the images via `<Image>` (resolve `file` through `import.meta.glob("/src/assets/bsky/*", { eager: true })`), post text, and a link to Bluesky. Intro paragraph: alt/punk, prada, mm6, and "all my fits have themes". Instagram link at the end. Base now passes `collection: isLive(collectionJson)`.
- [ ] **Step 7: Verify.** Run `pnpm build && test -f dist/collection.html && echo ok`. If collection has 3+ entries: `grep -q 'href="/collection"' dist/index.html`. With fewer, that grep must fail.
- [ ] **Step 8: Commit** `feat: bluesky sync and collection page`, including the synced JSON and images.

---

### Task 6: `/craft` and the card of the day

**Files:**

- Create: `src/data/tarot.ts`, `src/lib/tarot.ts`, `src/components/CardOfDay.astro`, `src/pages/craft.astro`
- Modify: `src/layouts/Base.astro` (craft liveness), `src/components/Footer.astro` (small card-of-day label)
- Test: `src/lib/tarot.test.ts`

**Interfaces:**

- Consumes: `CRAFT` synced data (`src/data/bsky/craft.json`), `Look`, `EvilEye`, `Pentacle`.
- Produces:

  ```ts
  export interface Card {
    numeral: string;
    name: string;
    keyword: string;
  }
  export const MAJOR_ARCANA: Card[]; // 22 cards, 0 "The Fool" … XXI "The World", one-word keyword each
  export function cardOfDay(date: Date): Card; // MAJOR_ARCANA[floor(utcDays(date)) mod 22]
  ```

- [ ] **Step 1: Write the failing tests:**
  - `MAJOR_ARCANA.length === 22`, the first is The Fool, the last is The World
  - the same UTC day gives the same card for two times on that day
  - consecutive days give consecutive indices (mod 22)
  - the result is always a member of `MAJOR_ARCANA` for 100 sampled dates
- [ ] **Step 2: Run `pnpm test`.** Expected: FAIL.
- [ ] **Step 3: Implement.** `CardOfDay.astro` renders a placeholder card frame (SVG border with an inner double rule, like the mockup) server-side. A small inline `<script>` imports `cardOfDay`, fills in the numeral, name and keyword for `new Date()`, and keeps the build-day card when JS is off. The footer shows `today: {numeral} {name}` in muted text.
- [ ] **Step 4: Run `pnpm test`.** Expected: PASS.
- [ ] **Step 5: Build `/craft`.**
  - The card of the day, large.
  - A short section on the evil eye and pentacle, with the SVGs and a pentacle divider.
  - CRAFT looks, rendered with `Look`.
  - The Instagram link.

  Copy is placeholder lowercase prose marked `<!-- TODO(isabel): your words -->`, kept short. Base passes `craft: isLive(craftJson)`. With `[]` it stays unlinked but still builds.

- [ ] **Step 6: Verify.** Run `pnpm build && test -f dist/craft.html && grep -q 'today:' dist/index.html && echo ok`. Expected: `ok`.
- [ ] **Step 7: Commit** `feat: craft page and tarot card of the day`.

---

### Task 7: `/listening` and now playing

**Files:**

- Create: `src/lib/now-playing.ts` (restore from 260bb5b, import `ATPROTO`/`LASTFM_PROFILE` from `src/data/site.ts`), `src/components/NowPlaying.astro`, `src/pages/listening.astro`
- Test: `src/lib/now-playing.test.ts`

**Interfaces:**

- Consumes: the existing `Track`, `currentTrack(fetchFn, now?)` and `itunesArt(fetchFn, track)` from the restored file.
- Produces: `export async function recentPlays(fetchFn: Fetch, limit?: number /* 10 */): Promise<Track[]>`. It reads `fm.teal.feed.play` `listRecords?limit={limit}` and maps records the way `currentTrack` does, with `live: false`. It returns `[]` on any fetch or parse error.

- [ ] **Step 1: Write the failing tests** with a fake `fetchFn`:
  - `recentPlays` maps two records into two Tracks with title and artist
  - Review Focus 3: `recentPlays` returns `[]` when fetch rejects, and when it returns 500
  - `currentTrack` returns `null` when the play list is empty
- [ ] **Step 2: Run `pnpm test`.** Expected: FAIL for `recentPlays`.
- [ ] **Step 3: Implement `recentPlays`.** Build `NowPlaying.astro` as a care label: a bone-coloured tag, `now playing` / `last played`, title, artist and cover art. It's filled in by a client script, like the old component in 260bb5b, and the server-rendered fallback is `listening on last.fm →`. On `/listening`, show NowPlaying large, then recent plays as Rows filled client-side, with the same fallback when empty. The home page gets a small NowPlaying.
- [ ] **Step 4: Run `pnpm test`.** Expected: PASS.
- [ ] **Step 5: Verify.** Run `pnpm build && grep -q 'last.fm' dist/listening.html && echo ok`. Expected: `ok`.
- [ ] **Step 6: Commit** `feat: listening page and now playing`.

---

### Task 8: Whole-site verification

**Files:** none new (fixes only)

- [ ] **Step 1: Run the full CI check:** `nix flake check -L`. Expected: passes (build + astro check + lint + tests).
- [ ] **Step 2: Phone width check.** Run `pnpm preview` and screenshot every page at 400px and 1280px wide (playwright or the responsive-check skill). Expected: no horizontal scroll (`document.documentElement.scrollWidth <= innerWidth` on each page), the label strip fits on one line at 400px, and the CV button and email are visible on `/` without scrolling at 1280×800.
- [ ] **Step 3: Check internal links.** Every internal `href` in `dist/**/*.html` resolves to a file in `dist/`, either as the path itself or with `.html` added. A short node one-liner is fine. Expected: no misses.
- [ ] **Step 4: Commit** any fixes: `fix: site verification`.
