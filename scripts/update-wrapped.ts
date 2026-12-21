// writes src/data/wrapped/<year>.json from every play in both teal
// collections. `just wrapped` does this year; pass a year for an older one.
//
// plays are cached in .cache/wrapped/<year> with the newest record read from
// each collection, so a run only reads what's new; a cold cache takes a few
// minutes. if the pds fails partway, nothing is written.
import {
  fetchNewRecords,
  splitByMonth,
  summariseYear,
  withCovers,
} from "../src/lib/listening-stats.ts";
import { ALPHA_PLAYS, PLAYS, type PlayRecord } from "../src/lib/plays.ts";
import { ATPROTO, TIME_ZONE } from "../src/data/site.ts";
import { readJson, writeJson, writeSnapshot } from "./lib/snapshot.ts";

const year = Number(process.argv[2] ?? new Date().getUTCFullYear());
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
  const { plays, newest } = await fetchNewRecords({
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

const wrapped = await withCovers(
  summariseYear([...months.values()].flat(), {
    year,
    timeZone: TIME_ZONE,
    now,
  }),
);

await writeSnapshot(`wrapped/${year}`, wrapped, yearEnd < now ? yearEnd : now);
console.log(
  `wrapped ${year}: ${wrapped.totals.plays} plays (${added} newly read), top artist ${wrapped.artists[0]?.artist ?? "—"}`,
);
