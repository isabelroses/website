// refreshes src/data/on-repeat.json: the most-played artists, tracks and
// albums over the last 30 days, the hours they were played in, and the
// month's totals, counted from pds records with re-scrobbles collapsed.
// if the pds fails partway, nothing is written. commit the result.
import {
  fetchPlaysSince,
  listeningRhythm,
  topAlbums,
  topArtists,
  topTracks,
  withCovers,
} from "../src/lib/listening-stats.ts";
import { ATPROTO, TIME_ZONE } from "../src/data/site.ts";
import { writeSnapshot } from "./lib/snapshot.ts";

const DAYS = 30;
const until = new Date();
const since = new Date(until.getTime() - DAYS * 86_400_000);

const plays = await fetchPlaysSince(fetch, { ...ATPROTO, since });
const artists = topArtists(plays, { since, top: 10 });
const tracks = topTracks(plays, { since, top: 5 });
const albums = await withCovers(topAlbums(plays, { since, top: 8 }), fetch);
const rhythm = listeningRhythm(plays, { since, timeZone: TIME_ZONE });

await writeSnapshot(
  "on-repeat",
  { days: DAYS, artists, tracks, albums, rhythm },
  until,
);
console.log(
  `on repeat: ${plays.length} plays over ${DAYS} days; top artist ${artists[0]?.artist ?? "—"}, top track ${tracks[0]?.track ?? "—"}`,
);
