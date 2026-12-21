import { formatDate } from "@lib/format";
import type { Wrapped } from "@lib/listening-stats";
import {
  SNAPSHOT_KINDS,
  type DataFiles,
  type Snapshot,
} from "@lib/snapshot-kinds";

// what the update scripts wrote, typed and kept or dropped by
// lib/snapshot-kinds. pages read it only from here, so what a stale snapshot
// does is decided once, there. site only: the scripts read their files back
// through scripts/lib/snapshot

// a weekly job that's missed six weeks has stopped; past this, a snapshot
// isn't passed off as current
const MAX_AGE_DAYS = 45;

// a snapshot to show, or null once it's stale
const fresh = <T extends { until: string }>(snapshot: T): T | null => {
  const taken = Date.parse(snapshot.until);
  const stale =
    Number.isNaN(taken) || Date.now() - taken > MAX_AGE_DAYS * 86_400_000;
  return stale ? null : snapshot;
};

const files = import.meta.glob("../data/*.json", {
  eager: true,
  import: "default",
});

// a data file by name; one that isn't there stops the build
const read = (name: string): unknown => {
  const path = `../data/${name}.json`;
  if (!(path in files)) throw new Error(`no snapshot at src/data/${name}.json`);
  return files[path];
};

type Kinds = typeof SNAPSHOT_KINDS;
type Shown = {
  [K in keyof Kinds]: Kinds[K] extends "fresh"
    ? Snapshot<K> | null
    : Snapshot<K>;
};

const weekly = Object.fromEntries(
  Object.entries(SNAPSHOT_KINDS).map(([name, keep]) => {
    const snapshot = read(name) as { until: string };
    return [name, keep === "fresh" ? fresh(snapshot) : snapshot];
  }),
) as Shown;

// one file per year in data/wrapped, newest year first
const wrappedFiles = import.meta.glob<Wrapped>("../data/wrapped/*.json", {
  eager: true,
  import: "default",
});

export const SNAPSHOTS = {
  ...weekly,
  // a year's listening stays that year's, however old
  wrapped: Object.values(wrappedFiles).sort((a, b) => b.year - a.year),
  // undated: the machines as the dotfiles last had them
  fleet: read("fleet") as DataFiles["fleet"],
};

// when a snapshot was taken, as the site writes a date: "15 Dec 2026"
export const asOf = (snapshot: { until: string }) =>
  formatDate(new Date(snapshot.until));
