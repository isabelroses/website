// counting plays: the listening summaries `just listening` and `just wrapped`
// write, and reading plays back from the pds.
// only relative imports: the script runs this under plain node

import { findCover } from "./covers.ts";
import { ok } from "./http.ts";
import {
  baseTitle,
  collapse,
  firstArtist,
  norm,
  songKey,
  type PlayRecord,
} from "./plays.ts";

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
  // set by withCovers once a cover is known to be there
  cover?: string;
}

// a stretch of listening summed up. the month on /listening and each wrapped
// year are both one of these, written by `just listening` and `just wrapped`
export interface ListeningSummary {
  totals: { plays: number; artists: number; albums: number };
  // plays in each local hour, 0–23
  hours: number[];
  artists: ArtistStats[];
  tracks: TrackStats[];
  albums: AlbumStats[];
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

// how many of each a summary keeps. the month's artists and tracks sit side
// by side, so they're the same length; a year has room for more
const TOP = {
  month: { artists: 5, tracks: 5, albums: 8 },
  year: { artists: 10, tracks: 10, albums: 12 },
};

// the plays since `since`, each counted once, summed up for a month or a year.
// albums keep a cover only when one is really there (see withCovers)
export async function summarise(
  plays: PlayRecord[],
  {
    since,
    timeZone,
    span,
  }: { since: Date; timeZone: string; span: keyof typeof TOP },
): Promise<ListeningSummary> {
  const heard = uniqueRecentPlays(plays, since);
  const top = TOP[span];
  return {
    ...rhythm(heard, timeZone),
    artists: topArtists(heard, top.artists),
    tracks: topTracks(heard, top.tracks),
    albums: await withCovers(topAlbums(heard, top.albums)),
  };
}

// the counts below all take plays already through uniqueRecentPlays

function topArtists(heard: PlayRecord[], top: number): ArtistStats[] {
  const counts = new Map<string, number>();
  for (const p of heard) {
    const artist = firstArtist(p);
    if (artist) counts.set(artist, (counts.get(artist) ?? 0) + 1);
  }
  return [...counts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, top)
    .map(([artist, plays]) => ({ artist, plays }));
}

function topTracks(heard: PlayRecord[], top: number): TrackStats[] {
  const counts = new Map<string, TrackStats>();
  for (const play of heard) {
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

function topAlbums(heard: PlayRecord[], top: number): AlbumStats[] {
  const counts = new Map<string, AlbumStats>();
  for (const play of heard) {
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

// asks once a week, so the page never shows a broken cover: an album keeps a
// cover only when one is really there (lib/covers)
async function withCovers(albums: AlbumStats[]): Promise<AlbumStats[]> {
  return Promise.all(
    albums.map(async (album) => {
      const cover = await findCover(
        {
          mbid: album.mbid,
          artist: album.artist,
          title: album.album,
          kind: "album",
        },
        250,
      );
      return cover ? { ...album, cover } : album;
    }),
  );
}

// when the listening happens, in local time, and how much of it there was
function rhythm(
  heard: PlayRecord[],
  timeZone: string,
): Pick<ListeningSummary, "totals" | "hours"> {
  const hourOf = new Intl.DateTimeFormat("en-GB", {
    hour: "numeric",
    hourCycle: "h23",
    timeZone,
  });
  const hours = Array.from({ length: 24 }, () => 0);
  const artists = new Set<string>();
  const albums = new Set<string>();
  for (const play of heard) {
    hours[Number(hourOf.format(playedAt(play)))]++;
    const artist = firstArtist(play);
    if (artist) artists.add(norm(artist));
    if (artist && play.releaseName)
      albums.add(albumKey(play.releaseName, artist));
  }
  return {
    totals: { plays: heard.length, artists: artists.size, albums: albums.size },
    hours,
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
async function* playPages({
  pds,
  did,
  collection,
  maxPages,
}: {
  pds: string;
  did: string;
  collection: string;
  maxPages: number;
}): AsyncGenerator<PlayPage> {
  let cursor: string | undefined;
  for (let page = 0; page < maxPages; page++) {
    const res = await ok(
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
export async function fetchPlaysSince({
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
}): Promise<PlayRecord[]> {
  const plays: PlayRecord[] = [];
  for await (const { records } of playPages({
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
    const inMonth = months.get(month);
    if (inMonth) inMonth.push(slim(play));
    else months.set(month, [slim(play)]);
  }
  return months;
}

// every record written since `after` (a record key from an earlier run), newest
// first. record keys grow with the time a record was written, so the read
// stops exactly at the last one seen, however old the plays inside are: an
// import of past listening is read in full, not mistaken for the end. with no
// `after`, the whole collection is read. returns the newest key, to pass as
// `after` next time
export async function fetchNewRecords({
  after,
  maxPages = 3000,
  ...where
}: {
  pds: string;
  did: string;
  collection: string;
  after?: string;
  maxPages?: number;
}): Promise<{ plays: PlayRecord[]; newest?: string }> {
  const plays: PlayRecord[] = [];
  let newest: string | undefined;
  for await (const { records } of playPages({ ...where, maxPages })) {
    for (const record of records) {
      const rkey = record.uri.split("/").at(-1)!;
      if (after !== undefined && rkey <= after) return { plays, newest };
      newest ??= rkey;
      plays.push(record.value);
    }
  }
  return { plays, newest };
}
