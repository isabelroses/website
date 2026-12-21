import { showCover, type Release } from "@lib/covers";
import { listening, type Listening, type Track } from "@lib/listening";
import { songKey } from "@lib/plays";

// what the now-playing card and the recent list show, and the page's one
// listening() call that puts it there. the hooks are named once, here, for
// the markup (NowPlaying, RecentPlays) and the browser alike

const NP = {
  card: "data-nowplaying",
  label: "data-np-label",
  title: "data-np-title",
  detail: "data-np-detail",
  played: "data-np-played",
  art: "data-np-art",
  artFallback: "data-np-art-fallback",
} as const;

const RECENT = {
  list: "data-recent",
  row: "data-recent-row",
  title: "data-title",
  artist: "data-artist",
  album: "data-album",
  cover: "data-cover",
  played: "data-recent-played",
} as const;

const hooks = <K extends string>(names: Record<K, string>) =>
  Object.fromEntries(
    Object.entries(names).map(([key, attr]) => [key, { [attr as string]: "" }]),
  ) as Record<K, Record<string, string>>;

// the attributes to spread on each hook: {...npHook.title}
export const npHook = hooks(NP);
export const recentHook = hooks(RECENT);

const relativeUnits = [
  { unit: "year", abbreviation: "y", duration: 31_536_000 },
  { unit: "month", abbreviation: "mo", duration: 2_592_000 },
  { unit: "day", abbreviation: "d", duration: 86_400 },
  { unit: "hour", abbreviation: "h", duration: 3_600 },
  { unit: "minute", abbreviation: "m", duration: 60 },
  { unit: "second", abbreviation: "s", duration: 1 },
] as const;

// the biggest unit a stretch of time fills, seconds at the least
const unitFor = (seconds: number) =>
  relativeUnits.find(({ duration }) => Math.abs(seconds) >= duration) ??
  relativeUnits.at(-1)!;

function relativeAge(timestamp: number, now: number) {
  const seconds = (timestamp - now) / 1000;
  const { unit, duration } = unitFor(seconds);
  return new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(
    Math.round(seconds / duration),
    unit,
  );
}

function compactAge(timestamp: number, now: number) {
  const seconds = (now - timestamp) / 1000;
  if (Math.abs(seconds) < 60) return "now";
  const { abbreviation, duration } = unitFor(seconds);
  const amount = Math.round(Math.abs(seconds) / duration);
  return seconds >= 0
    ? `${amount}${abbreviation} ago`
    : `in ${amount}${abbreviation}`;
}

const playedAt = (track: Track | null | undefined) =>
  track?.playedAt !== undefined && Number.isFinite(track.playedAt)
    ? track.playedAt
    : undefined;

interface Cover {
  release: Release;
  alt: string;
}

export interface CardView {
  label: string;
  title: string;
  detail: string;
  href: string;
  // "" when there's no time: the line keeps the card's height
  played: { iso?: string; text: string };
  art?: Cover;
}

export interface RowView {
  href: string;
  title: string;
  artist: string;
  album: string;
  release: Release;
  played?: { iso: string; text: string; aria: string };
}

export interface ListeningView {
  card: CardView;
  // empty: the list keeps the server's last.fm link
  rows: RowView[];
}

// a listening() result as the text the page shows
export function listeningView(
  { copy, track, recent }: Listening,
  now = Date.now(),
): ListeningView {
  const at = playedAt(track);
  return {
    card: {
      ...copy,
      played:
        at === undefined
          ? { text: "" }
          : {
              iso: new Date(at).toISOString(),
              text: `scrobbled ${relativeAge(at, now)}`,
            },
      ...(track
        ? { art: { release: track.release, alt: `cover of ${track.album}` } }
        : {}),
    },
    rows: recent.map((plays) => {
      const track = plays[0];
      const songs = new Set(plays.map((t) => songKey(t.title, t.firstArtist)))
        .size;
      const at = playedAt(track);
      // an album played through reads as the album: "Radiohead · 4 tracks"
      return {
        href: track.href,
        title: songs > 1 ? track.album : track.title,
        artist: track.artist,
        album: songs > 1 ? `${songs} tracks` : track.album,
        release: track.release,
        ...(at === undefined
          ? {}
          : {
              played: {
                iso: new Date(at).toISOString(),
                text: compactAge(at, now),
                aria: `played ${relativeAge(at, now)}`,
              },
            }),
      };
    }),
  };
}

// in the browser: ask once, however many cards and lists the page has, and
// put what comes back on every one of them
let shown: Promise<void> | undefined;
export const showListening = (doc: Document = document) =>
  (shown ??= (async () => {
    const result = await listening({
      recent: !!doc.querySelector(`[${RECENT.list}]`),
    });
    renderListening(doc, listeningView(result));
  })());

const one = <E extends Element = HTMLElement>(root: ParentNode, attr: string) =>
  root.querySelector<E>(`[${attr}]`);

const setText = (root: ParentNode, attr: string, text: string) => {
  const el = one(root, attr);
  if (el) el.textContent = text;
};

function renderListening(root: ParentNode, view: ListeningView) {
  for (const card of root.querySelectorAll<HTMLAnchorElement>(`[${NP.card}]`))
    fillCard(card, view.card);
  const list = one(root, RECENT.list);
  const tpl = one<HTMLTemplateElement>(root, RECENT.row);
  if (!list || !tpl || view.rows.length === 0) return;
  list.replaceChildren(
    ...view.rows.map((row) => {
      const el = tpl.content.cloneNode(true) as DocumentFragment;
      fillRow(el, row);
      return el;
    }),
  );
}

function fillCard(card: HTMLAnchorElement, view: CardView) {
  setText(card, NP.label, view.label);
  setText(card, NP.title, view.title);
  setText(card, NP.detail, view.detail);
  const played = one<HTMLTimeElement>(card, NP.played);
  if (played) {
    if (view.played.iso) played.dateTime = view.played.iso;
    else played.removeAttribute("datetime");
    played.textContent = view.played.text;
  }
  card.href = view.href;
  // the card's cover; without one, the card keeps its stand-in
  const art = one<HTMLImageElement>(card, NP.art);
  if (!art || !view.art) return;
  const fallback = one(card, NP.artFallback);
  art.alt = view.art.alt;
  art.onload = () => {
    art.hidden = false;
    if (fallback) fallback.hidden = true;
  };
  showCover(art, view.art.release, 500);
}

function fillRow(row: DocumentFragment, view: RowView) {
  row.querySelector("a")?.setAttribute("href", view.href);
  setText(row, RECENT.title, view.title);
  setText(row, RECENT.artist, view.artist);
  setText(row, RECENT.album, view.album);
  // a small cover; a track with none keeps the blank square
  const img = one<HTMLImageElement>(row, RECENT.cover);
  if (img) {
    img.onload = () => img.classList.remove("opacity-0");
    showCover(img, view.release, 100, () => img.remove());
  }
  const played = one<HTMLTimeElement>(row, RECENT.played);
  if (!played) return;
  if (!view.played) {
    played.hidden = true;
    return;
  }
  played.dateTime = view.played.iso;
  played.textContent = view.played.text;
  played.setAttribute("aria-label", view.played.aria);
}
