// counting plays for `just listening` and `just wrapped`, and reading them
// from the pds. only relative imports: the scripts run this under plain node

import { findCover } from "./covers.ts";
import { ok } from "./http.ts";
import {
  PLAYS,
  albumKey,
  collapse,
  displayTitle,
  firstArtist,
  norm,
  playsUrl,
  releaseMbid,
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

// a stretch of listening summed up: the month on /listening, or a wrapped year
export interface ListeningSummary {
  totals: { plays: number; artists: number; albums: number };
  // plays in each local hour, 0–23
  hours: number[];
  artists: ArtistStats[];
  tracks: TrackStats[];
  albums: AlbumStats[];
}

// one file per year in src/data/wrapped, written by `just wrapped`: a year's
// listening summary, plus what only a year has. read through lib/snapshot
export interface Wrapped extends ListeningSummary {
  year: number;
  // the first play counted: teal arrived partway through 2025
  from: string;
  until: string;
  complete: boolean;
  // plays in each local month, january first
  months: number[];
}

// a summary's totals as the pages' row of big numbers
export const totalsStats = ({ totals }: ListeningSummary) => [
  { n: totals.plays, label: "plays" },
  { n: totals.artists, label: "artists" },
  { n: totals.albums, label: "albums" },
];

// when a year's counting began, if that was well after new year: the year
// teal arrived, say
export function startedPartway({ year, from }: Wrapped): Date | undefined {
  const started = new Date(from);
  return started > new Date(Date.UTC(year, 0, 7)) ? started : undefined;
}

const playedAt = (p: PlayRecord) =>
  p.playedTime ? Date.parse(p.playedTime) : undefined;

// the plays since `since`, newest first, each counted once: a re-scrobble is
// only told apart from its play while the two sit side by side
function uniqueRecentPlays(plays: PlayRecord[], since: Date) {
  const recent = plays
    .filter((p) => p.trackName && (playedAt(p) ?? -Infinity) >= since.getTime())
    .sort((a, b) => (b.playedTime ?? "").localeCompare(a.playedTime ?? ""));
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

function summed(
  heard: PlayRecord[],
  timeZone: string,
  span: keyof typeof TOP,
): ListeningSummary {
  const top = TOP[span];
  return {
    ...rhythm(heard, timeZone),
    artists: topArtists(heard, top.artists),
    tracks: topTracks(heard, top.tracks),
    albums: topAlbums(heard, top.albums),
  };
}

// the plays since `since`, in any order, each counted once and summed up
export const summarise = (
  plays: PlayRecord[],
  { since, timeZone }: { since: Date; timeZone: string },
): ListeningSummary =>
  summed(uniqueRecentPlays(plays, since), timeZone, "month");

// a year's plays, in any order, as its wrapped file: the summary, plus its
// months and where it really started. a year still going isn't complete
export function summariseYear(
  plays: PlayRecord[],
  { year, timeZone, now }: { year: number; timeZone: string; now: Date },
): Omit<Wrapped, "until"> {
  const since = new Date(Date.UTC(year, 0, 1));
  const heard = uniqueRecentPlays(plays, since);
  return {
    year,
    from: heard.at(-1)?.playedTime ?? since.toISOString(),
    complete: new Date(Date.UTC(year + 1, 0, 1)) <= now,
    months: playsByMonth(heard, { year, timeZone }),
    ...summed(heard, timeZone, "year"),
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
      const mbid = releaseMbid(play.releaseMbId);
      counts.set(key, {
        album: displayTitle(album) || album,
        artist,
        plays: 1,
        ...(mbid ? { mbid } : {}),
      });
    }
  }
  return [...counts.values()].sort((a, b) => b.plays - a.plays).slice(0, top);
}

// a summary with its albums' covers, looked for over the network once the
// counting is done. an album keeps a cover only when one is really there, so
// the page never shows a broken one
export async function withCovers<S extends ListeningSummary>(
  summary: S,
): Promise<S> {
  const albums = await Promise.all(
    summary.albums.map(async (album) => {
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
  return { ...summary, albums };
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
function playsByMonth(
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
