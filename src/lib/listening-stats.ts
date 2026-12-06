// play-record helpers shared by the live now-playing code and `just listening`.
// only relative imports: the script runs this under plain node

import { ok, type Fetch } from "./http.ts";

export interface PlayRecord {
  trackName?: string;
  artists?: (string | { artistName?: string })[];
  releaseName?: string;
  releaseMbId?: string;
  originUri?: string;
  playedTime?: string;
}

export interface ArtistStats {
  artist: string;
  plays: number;
}

export interface TrackStats {
  track: string;
  artist: string;
  plays: number;
}

export interface AlbumStats {
  album: string;
  artist: string;
  plays: number;
  // musicbrainz release of the edition heard most, for its cover
  mbid?: string;
  // set by withCovers once the archive is known to have one
  cover?: string;
}

export interface Rhythm {
  // plays in each local hour, 0–23
  hours: number[];
  plays: number;
  artists: number;
  albums: number;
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

const firstArtist = (record: PlayRecord) =>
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

const playedAt = (p: PlayRecord) =>
  p.playedTime ? Date.parse(p.playedTime) : undefined;

export function uniqueRecentPlays(plays: PlayRecord[], since: Date) {
  const recent = plays.filter(
    (p) => p.trackName && (playedAt(p) ?? -Infinity) >= since.getTime(),
  );
  return collapse(
    recent,
    (p) => songKey(p.trackName!, firstArtist(p)),
    playedAt,
  );
}

export function topArtists(
  plays: PlayRecord[],
  { since, top }: { since: Date; top: number },
): ArtistStats[] {
  const counts = new Map<string, number>();
  for (const p of uniqueRecentPlays(plays, since)) {
    const artist = firstArtist(p);
    if (artist) counts.set(artist, (counts.get(artist) ?? 0) + 1);
  }
  return [...counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, top)
    .map(([artist, plays]) => ({ artist, plays }));
}

export function topTracks(
  plays: PlayRecord[],
  { since, top }: { since: Date; top: number },
): TrackStats[] {
  const counts = new Map<string, TrackStats>();
  for (const play of uniqueRecentPlays(plays, since)) {
    const track = play.trackName!;
    const artist = firstArtist(play) || "unknown artist";
    const key = songKey(track, artist);
    const existing = counts.get(key);
    if (existing) existing.plays++;
    else counts.set(key, { track, artist, plays: 1 });
  }
  return [...counts.values()].sort((a, b) => b.plays - a.plays).slice(0, top);
}

// albums by name and first artist, so the deluxe and standard editions of one
// record count together
const albumKey = (album: string, artist: string) =>
  `${norm(artist)}|${norm(baseTitle(album))}`;

export function topAlbums(
  plays: PlayRecord[],
  { since, top }: { since: Date; top: number },
): AlbumStats[] {
  const counts = new Map<string, AlbumStats>();
  for (const play of uniqueRecentPlays(plays, since)) {
    const album = play.releaseName;
    const artist = firstArtist(play);
    if (!album || !artist) continue;
    const key = albumKey(album, artist);
    const existing = counts.get(key);
    if (existing) existing.plays++;
    else {
      const mbid = play.releaseMbId?.replace(/^mbid:/, "");
      counts.set(key, {
        album: baseTitle(album) || album,
        artist,
        plays: 1,
        ...(mbid ? { mbid } : {}),
      });
    }
  }
  return [...counts.values()].sort((a, b) => b.plays - a.plays).slice(0, top);
}

export const coverUrl = (mbid: string, size: 250 | 500) =>
  `https://coverartarchive.org/release/${mbid.replace(/^mbid:/, "")}/front-${size}`;

const archiveCover = async (mbid: string, fetchFn: Fetch) => {
  const cover = coverUrl(mbid, 250);
  const res = await fetchFn(cover, { method: "HEAD" });
  return res.ok ? cover : undefined;
};

// keyless fallback for albums musicbrainz doesn't know; only the same artist's
// art is trusted, so another band's cover never turns up
async function itunesCover({ album, artist }: AlbumStats, fetchFn: Fetch) {
  const term = encodeURIComponent(`${artist} ${album}`);
  const res = await fetchFn(
    `https://itunes.apple.com/search?media=music&entity=album&limit=10&term=${term}`,
  );
  if (!res.ok) return undefined;
  const { results = [] } = (await res.json()) as {
    results?: { artistName?: string; artworkUrl100?: string }[];
  };
  const hit = results.find((r) => norm(r.artistName ?? "") === norm(artist));
  return hit?.artworkUrl100?.replace(/100x100bb/, "250x250bb");
}

// asks once a week, so the page never shows a broken cover: an album keeps a
// cover only when one is really there. the archive first, then itunes
export async function withCovers(
  albums: AlbumStats[],
  fetchFn: Fetch,
): Promise<AlbumStats[]> {
  return Promise.all(
    albums.map(async (album) => {
      const cover =
        (album.mbid &&
          (await archiveCover(album.mbid, fetchFn).catch(() => undefined))) ||
        (await itunesCover(album, fetchFn).catch(() => undefined));
      return cover ? { ...album, cover } : album;
    }),
  );
}

// when the listening happens, in local time, plus the month's totals
export function listeningRhythm(
  plays: PlayRecord[],
  { since, timeZone }: { since: Date; timeZone: string },
): Rhythm {
  const hourOf = new Intl.DateTimeFormat("en-GB", {
    hour: "numeric",
    hourCycle: "h23",
    timeZone,
  });
  const hours = Array.from({ length: 24 }, () => 0);
  const artists = new Set<string>();
  const albums = new Set<string>();
  const unique = uniqueRecentPlays(plays, since);
  for (const play of unique) {
    hours[Number(hourOf.format(playedAt(play)))]++;
    const artist = firstArtist(play);
    if (artist) artists.add(norm(artist));
    if (artist && play.releaseName)
      albums.add(albumKey(play.releaseName, artist));
  }
  return {
    hours,
    plays: unique.length,
    artists: artists.size,
    albums: albums.size,
  };
}

// teal's play records. the alpha collection holds plays from before teal
// moved to the stable one (august 2026); a whole year can span both
export const PLAYS = "fm.teal.feed.play";
export const ALPHA_PLAYS = "fm.teal.alpha.feed.play";

// newest first: the pds's default order. never set `reverse`, which would
// start from the oldest records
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

interface PlayPage {
  records: { uri: string; value: PlayRecord }[];
}

// a collection a page of 100 at a time, newest first, for the caller to stop
// reading whenever it has enough. running out of pages throws, so a half-read
// history is never mistaken for the whole one; so does a pds that fails
async function* playPages(
  fetchFn: Fetch,
  {
    pds,
    did,
    collection,
    maxPages,
  }: { pds: string; did: string; collection: string; maxPages: number },
): AsyncGenerator<PlayPage> {
  let cursor: string | undefined;
  for (let page = 0; page < maxPages; page++) {
    const res = await ok(
      fetchFn,
      playsUrl(pds, did, { limit: 100, cursor, collection }),
      { what: "pds" },
    );
    const body = (await res.json()) as Partial<PlayPage> & { cursor?: string };
    yield { records: body.records ?? [] };
    if (!body.cursor) return;
    cursor = body.cursor;
  }
  throw new Error(`hit the ${maxPages}-page cap reading ${collection}`);
}

// plays since `since`. an old-dated record (an import, a late sync) is
// skipped rather than taken as the end; reading stops once a whole page is
// older than `since`
export async function fetchPlaysSince(
  fetchFn: Fetch,
  {
    since,
    collection = PLAYS,
    maxPages = 300,
    ...where
  }: {
    pds: string;
    did: string;
    since: Date;
    collection?: string;
    maxPages?: number;
  },
): Promise<PlayRecord[]> {
  const plays: PlayRecord[] = [];
  for await (const { records } of playPages(fetchFn, {
    ...where,
    collection,
    maxPages,
  })) {
    const inWindow = records.filter(
      (r) => (playedAt(r.value) ?? Infinity) >= since.getTime(),
    );
    plays.push(...inWindow.map((r) => r.value));
    if (records.length > 0 && inWindow.length === 0) break;
  }
  return plays;
}

// a year's plays in each local month, january first
export function playsByMonth(
  plays: PlayRecord[],
  { year, timeZone }: { year: number; timeZone: string },
): number[] {
  const parts = new Intl.DateTimeFormat("en-GB", {
    year: "numeric",
    month: "numeric",
    timeZone,
  });
  const months = Array.from({ length: 12 }, () => 0);
  for (const play of plays) {
    const at = playedAt(play);
    if (at === undefined) continue;
    const date = Object.fromEntries(
      parts.formatToParts(at).map((p) => [p.type, p.value]),
    );
    if (Number(date.year) === year) months[Number(date.month) - 1]++;
  }
  return months;
}

// just what the counts read, for caching a month of plays on disk
const slim = ({
  trackName,
  artists,
  releaseName,
  releaseMbId,
  playedTime,
}: PlayRecord): PlayRecord => ({
  trackName,
  artists,
  releaseName,
  releaseMbId,
  playedTime,
});

// a year's plays by utc month (0–11), slimmed: the wrapped cache's unit
export function splitByMonth(
  plays: PlayRecord[],
  year: number,
): Map<number, PlayRecord[]> {
  const months = new Map<number, PlayRecord[]>();
  for (const play of plays) {
    const at = playedAt(play);
    if (at === undefined) continue;
    const date = new Date(at);
    if (date.getUTCFullYear() !== year) continue;
    const month = date.getUTCMonth();
    months.set(month, [...(months.get(month) ?? []), slim(play)]);
  }
  return months;
}

// every record written since `after` (a record key from an earlier run), newest
// first. record keys grow with the time a record was written, so the read
// stops exactly at the last one seen, however old the plays inside are: an
// import of past listening is read in full, not mistaken for the end. with no
// `after`, the whole collection is read. returns the newest key, to pass as
// `after` next time
export async function fetchNewRecords(
  fetchFn: Fetch,
  {
    after,
    maxPages = 3000,
    ...where
  }: {
    pds: string;
    did: string;
    collection: string;
    after?: string;
    maxPages?: number;
  },
): Promise<{ plays: PlayRecord[]; newest?: string }> {
  const plays: PlayRecord[] = [];
  let newest: string | undefined;
  for await (const { records } of playPages(fetchFn, { ...where, maxPages })) {
    for (const record of records) {
      const rkey = record.uri.split("/").at(-1)!;
      if (after !== undefined && rkey <= after) return { plays, newest };
      newest ??= rkey;
      plays.push(record.value);
    }
  }
  return { plays, newest };
}
