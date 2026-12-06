// writes src/data/wrapped/<year>.json for /listening/<year>: the year's top
// artists, tracks and albums, its hours and months, and totals, from every
// play in both teal collections. `just wrapped` does this year; pass a year
// for an older one.
//
// the year's plays are cached in .cache/wrapped/<year> (the weekly job keeps
// that folder between runs) along with the newest record read from each
// collection, so a run only reads records written since the last one. a cold
// cache reads both collections once, which takes a few minutes. if the pds
// fails partway, nothing is written.
import {
  ALPHA_PLAYS,
  PLAYS,
  fetchNewRecords,
  listeningRhythm,
  playsByMonth,
  splitByMonth,
  topAlbums,
  topArtists,
  topTracks,
  uniqueRecentPlays,
  withCovers,
  type PlayRecord,
} from "../src/lib/listening-stats.ts";
import { ATPROTO, TIME_ZONE } from "../src/data/site.ts";
import { readJson, writeJson, writeSnapshot } from "./lib/snapshot.ts";

const year = Number(process.argv[2] ?? new Date().getUTCFullYear());
const since = new Date(Date.UTC(year, 0, 1));
const yearEnd = new Date(Date.UTC(year + 1, 0, 1));
const now = new Date();

const dir = new URL(`../.cache/wrapped/${year}/`, import.meta.url);
const CURSORS = new URL("cursors.json", dir);
const MONTHS = new URL("months.json", dir);

const cursors = (await readJson<Record<string, string>>(CURSORS)) ?? {};
const months = new Map<number, PlayRecord[]>(
  (await readJson<[number, PlayRecord[]][]>(MONTHS)) ?? [],
);

let added = 0;
for (const collection of [ALPHA_PLAYS, PLAYS]) {
  const { plays, newest } = await fetchNewRecords(fetch, {
    ...ATPROTO,
    collection,
    after: cursors[collection],
  });
  for (const [month, inMonth] of splitByMonth(plays, year)) {
    months.set(month, [...(months.get(month) ?? []), ...inMonth]);
    added += inMonth.length;
  }
  if (newest) cursors[collection] = newest;
}

// the cache only moves on once every collection read cleanly
await writeJson(MONTHS, [...months], { compact: true });
await writeJson(CURSORS, cursors, { compact: true });

// newest first, the order every count expects
const plays = [...months.values()]
  .flat()
  .sort((a, b) => (b.playedTime ?? "").localeCompare(a.playedTime ?? ""));
const unique = uniqueRecentPlays(plays, since);
const rhythm = listeningRhythm(plays, { since, timeZone: TIME_ZONE });
const artists = topArtists(plays, { since, top: 10 });

await writeSnapshot(
  `wrapped/${year}`,
  {
    year,
    // the first play counted, for a year that started partway (teal arrived
    // in 2025)
    from: unique.at(-1)?.playedTime ?? since.toISOString(),
    complete: yearEnd <= now,
    totals: {
      plays: rhythm.plays,
      artists: rhythm.artists,
      albums: rhythm.albums,
    },
    hours: rhythm.hours,
    months: playsByMonth(unique, { year, timeZone: TIME_ZONE }),
    artists,
    tracks: topTracks(plays, { since, top: 10 }),
    albums: await withCovers(topAlbums(plays, { since, top: 12 }), fetch),
  },
  yearEnd < now ? yearEnd : now,
);
console.log(
  `wrapped ${year}: ${rhythm.plays} plays (${added} newly read), top artist ${artists[0]?.artist ?? "—"}`,
);
