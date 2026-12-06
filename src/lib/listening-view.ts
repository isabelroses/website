import {
  groupByAlbum,
  itunesArt,
  type Listening,
  type Track,
} from "@lib/listening";
import { coverUrl, norm } from "@lib/listening-stats";

// rows in the recent list; plays from one album share a row
const RECENT_ROWS = 10;

const relativeUnits = [
  { unit: "year", abbreviation: "y", duration: 31_536_000 },
  { unit: "month", abbreviation: "mo", duration: 2_592_000 },
  { unit: "day", abbreviation: "d", duration: 86_400 },
  { unit: "hour", abbreviation: "h", duration: 3_600 },
  { unit: "minute", abbreviation: "m", duration: 60 },
  { unit: "second", abbreviation: "s", duration: 1 },
] as const;

// puts a listening() result on the page: every now-playing card and the recent
// list, which keeps the server's last.fm fallback when there's nothing to show
export function renderListening(
  root: ParentNode,
  result: Listening,
  fetchFn: typeof fetch = fetch,
) {
  for (const card of root.querySelectorAll<HTMLAnchorElement>(
    "[data-nowplaying]",
  ))
    fillCard(card, result, fetchFn);
  const rows = groupByAlbum(result.recent, RECENT_ROWS);
  fillList(root, "recent", rows, (row, plays) => {
    const track = plays[0];
    const songs = new Set(plays.map((t) => norm(t.title))).size;
    row.querySelector("a")?.setAttribute("href", track.href);
    // an album played through reads as the album: "Radiohead · 4 tracks"
    setText(row, "[data-title]", songs > 1 ? track.album : track.title);
    setText(row, "[data-artist]", track.artist);
    setText(row, "[data-album]", songs > 1 ? `${songs} tracks` : track.album);
    showThumb(row, track, fetchFn);
    const played = row.querySelector<HTMLTimeElement>("[data-recent-played]");
    if (
      played &&
      track.playedAt !== undefined &&
      Number.isFinite(track.playedAt)
    ) {
      played.dateTime = new Date(track.playedAt).toISOString();
      played.textContent = compactAge(track.playedAt);
      played.setAttribute(
        "aria-label",
        `played ${relativeAge(track.playedAt)}`,
      );
    } else if (played) {
      played.hidden = true;
    }
  });
}

// a small musicbrainz cover, then the same itunes match the card uses; a
// track with neither keeps the blank square
function showThumb(row: ParentNode, track: Track, fetchFn: typeof fetch) {
  const img = row.querySelector<HTMLImageElement>("[data-cover]");
  if (!img) return;
  img.onload = () => img.classList.remove("opacity-0");
  const tryItunes = async () => {
    img.onerror = () => img.remove();
    const src = await itunesArt(fetchFn, track, 100);
    if (src) img.src = src;
    else img.remove();
  };
  if (track.mbid) {
    img.onerror = tryItunes;
    img.src = coverUrl(track.mbid, 250);
  } else {
    void tryItunes();
  }
}

const setText = (root: ParentNode, selector: string, text: string) => {
  const el = root.querySelector(selector);
  if (el) el.textContent = text;
};

function fillCard(
  card: HTMLAnchorElement,
  { copy, track }: Listening,
  fetchFn: typeof fetch,
) {
  setText(card, "[data-np-label]", copy.label);
  setText(card, "[data-np-title]", copy.title);
  setText(card, "[data-np-detail]", copy.detail);
  const played = card.querySelector<HTMLTimeElement>("[data-np-played]");
  if (played) {
    const playedAt = track?.playedAt;
    if (playedAt !== undefined && Number.isFinite(playedAt)) {
      played.dateTime = new Date(playedAt).toISOString();
      played.textContent = `scrobbled ${relativeAge(playedAt)}`;
    } else {
      // emptied, not hidden: the line keeps the card's height
      played.removeAttribute("datetime");
      played.textContent = "";
    }
  }
  card.href = copy.href;
  if (track) showArt(card, track, fetchFn);
}

function relativeAge(timestamp: number, now = Date.now()) {
  const seconds = (timestamp - now) / 1000;
  const { unit, duration } =
    relativeUnits.find(({ duration }) => Math.abs(seconds) >= duration) ??
    relativeUnits.at(-1)!;
  return new Intl.RelativeTimeFormat("en", { numeric: "auto" }).format(
    Math.round(seconds / duration),
    unit,
  );
}

function compactAge(timestamp: number, now = Date.now()) {
  const seconds = (now - timestamp) / 1000;
  if (Math.abs(seconds) < 60) return "now";
  const { abbreviation, duration } = relativeUnits.find(
    ({ duration }) => Math.abs(seconds) >= duration,
  )!;
  const amount = Math.round(Math.abs(seconds) / duration);
  return seconds >= 0
    ? `${amount}${abbreviation} ago`
    : `in ${amount}${abbreviation}`;
}

// musicbrainz cover first, then a same-artist itunes match if that 404s
function showArt(card: HTMLAnchorElement, track: Track, fetchFn: typeof fetch) {
  const art = card.querySelector<HTMLImageElement>("[data-np-art]");
  const fallback = card.querySelector<HTMLElement>("[data-np-art-fallback]");
  if (!art) return;
  art.alt = `cover of ${track.album}`;
  art.onload = () => {
    art.hidden = false;
    if (fallback) fallback.hidden = true;
  };
  const tryItunes = async () => {
    art.onerror = null;
    const src = await itunesArt(fetchFn, track);
    if (src) art.src = src;
  };
  if (track.coverArt) {
    art.onerror = tryItunes;
    art.src = track.coverArt;
  } else {
    void tryItunes();
  }
}

function fillList<T>(
  root: ParentNode,
  name: string,
  items: T[],
  fill: (row: DocumentFragment, item: T) => void,
) {
  const list = root.querySelector(`[data-${name}]`);
  const tpl = root.querySelector<HTMLTemplateElement>(`[data-${name}-row]`);
  if (!list || !tpl || items.length === 0) return;
  list.replaceChildren(
    ...items.map((item) => {
      const row = tpl.content.cloneNode(true) as DocumentFragment;
      fill(row, item);
      return row;
    }),
  );
}
