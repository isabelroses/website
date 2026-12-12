// what a play is, and how plays are named and told apart: shared by the live
// now-playing code, the weekly counts and the cover lookup. no imports: the
// scripts run this under plain node

export interface PlayRecord {
  trackName?: string;
  artists?: (string | { artistName?: string })[];
  releaseName?: string;
  releaseMbId?: string;
  originUri?: string;
  playedTime?: string;
}

// letters and digits in any script, so non-latin titles stay distinct
export const norm = (s: string) =>
  s
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");

// drop "(feat. …)", "[…]" and " - 2021 Remaster" style suffixes
export const baseTitle = (s: string) =>
  s.replace(/\s*[([].*?[)\]]|\s+-\s+.*$/g, "");

// what a title is shown as: just the "remastered" noise dropped, unlike
// baseTitle, which also folds live takes and features together for counting
export const displayTitle = (s: string) =>
  s
    .replace(/\s*[([][^)\]]*\bremaster(ed)?\b[^)\]]*[)\]]/gi, "")
    .replace(/\s+-\s+(\d{4}\s+)?remaster(ed)?(\s+\d{4})?(\s+version)?$/i, "");

export const artistNames = (artists: PlayRecord["artists"]): string =>
  Array.isArray(artists)
    ? artists
        .map((a) => (typeof a === "string" ? a : a?.artistName))
        .filter(Boolean)
        .join(", ")
    : "";

export const firstArtist = (record: PlayRecord) =>
  artistNames(record.artists?.slice(0, 1));

// same song, however the scrobbler spelled it: first artist + base title
export const songKey = (title: string, artist: string) =>
  `${norm(artist)}|${norm(baseTitle(title))}`;

// the scrobbler often sends a play twice, a minute or so apart; a real
// replay can't start sooner than this after the last one
const RESCROBBLE_MS = 120_000;

// every play once: the same song again within RESCROBBLE_MS of the play before
// is a re-scrobble. with no timestamps to compare (e.g. a live status), any
// back-to-back repeat is treated as one
export function collapse<T>(
  items: T[],
  key: (item: T) => string,
  at?: (item: T) => number | undefined,
): T[] {
  const out: T[] = [];
  let prev: T | undefined;
  for (const item of items) {
    if (prev !== undefined && key(item) === key(prev)) {
      const a = at?.(prev);
      const b = at?.(item);
      const near =
        a === undefined || b === undefined || Math.abs(a - b) < RESCROBBLE_MS;
      if (near) {
        prev = item;
        continue;
      }
    }
    prev = item;
    out.push(item);
  }
  return out;
}
