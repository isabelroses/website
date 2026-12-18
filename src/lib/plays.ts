// what a play is, and how plays are named, told apart and fetched: one home
// for every identity rule (song, album, artist, release) and the plays url,
// shared by the live now-playing code, the weekly counts and the cover
// lookup. no imports: the scripts run this under plain node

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

// every play once: the same song again within RESCROBBLE_MS of the last play
// kept is a re-scrobble. measured from the kept play, not the one just
// dropped, so a short song on repeat isn't folded into one long run. with no
// timestamps to compare (e.g. a live status), any back-to-back repeat is
// treated as one
export function collapse<T>(
  items: T[],
  key: (item: T) => string,
  at?: (item: T) => number | undefined,
): T[] {
  const out: T[] = [];
  for (const item of items) {
    const kept = out.at(-1);
    if (kept !== undefined && key(item) === key(kept)) {
      const a = at?.(kept);
      const b = at?.(item);
      if (a === undefined || b === undefined || Math.abs(a - b) < RESCROBBLE_MS)
        continue;
    }
    out.push(item);
  }
  return out;
}

// albums by name and first artist, so the deluxe and standard editions of one
// record are one album, wherever albums are grouped or counted
export const albumKey = (album: string, artist: string) =>
  `${norm(artist)}|${norm(baseTitle(album))}`;

// a release's musicbrainz id, without the "mbid:" some scrobblers prefix it with
export const releaseMbid = (id: string | undefined) =>
  id?.replace(/^mbid:/, "") || undefined;

// teal's play records. the alpha collection holds plays from before teal
// moved to the stable one (august 2026); a whole year can span both
export const PLAYS = "fm.teal.feed.play";
export const ALPHA_PLAYS = "fm.teal.alpha.feed.play";

// a page of plays from a pds, newest first: the pds's default order. never
// set `reverse`, which would start from the oldest records
export function playsUrl(
  pds: string,
  did: string,
  {
    limit,
    cursor,
    collection = PLAYS,
  }: { limit: number; cursor?: string; collection?: string },
): string {
  const url = new URL(`${pds}/xrpc/com.atproto.repo.listRecords`);
  url.searchParams.set("repo", did);
  url.searchParams.set("collection", collection);
  url.searchParams.set("limit", String(limit));
  if (cursor) url.searchParams.set("cursor", cursor);
  return url.toString();
}
