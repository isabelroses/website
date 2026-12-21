// every json file the update scripts write into src/data, by name and shape:
// the scripts write through it and the site reads through it. types only,
// from relative paths: the scripts run under plain node
import type { CovenPost } from "./coven.ts";
import type { Fleet } from "./fleet.ts";
import type { ListeningSummary, Wrapped } from "./listening-stats.ts";
import type { Counts, Nixpkgs } from "./nixpkgs.ts";
import type { Stars } from "./stars.ts";
import type { Uptimes } from "./uptime.ts";

// the weekly snapshots: each also carries `until`, when it was taken
export interface Snapshots {
  coven: { posts: CovenPost[] };
  uptime: { services: Uptimes };
  // the past `days` of listening
  "on-repeat": ListeningSummary & { days: number };
  nixpkgs: Nixpkgs;
  stars: { stars: Stars };
  counts: { counts: Counts };
  // a year of listening, one file per year
  [year: `wrapped/${number}`]: Omit<Wrapped, "until">;
}

export type Snapshot<K extends keyof Snapshots> = Snapshots[K] & {
  until: string;
};

// written by the scripts too, but not a snapshot: it carries no date, and is
// shown however old, since it's only ever as current as the dotfiles
export interface DataFiles {
  fleet: Fleet;
}

type Weekly = Exclude<keyof Snapshots, `wrapped/${number}`>;

// what the site does with each weekly snapshot once it's stale: "fresh"
// ones are gone (friends' "newest" posts, the last 30 days of uptime and of
// plays, and nixpkgs' packages and months, which give way to links); "kept"
// ones stay however old, since lifetime totals and star counts are still
// true, just a little low. a new snapshot is named here, in Snapshots above,
// and by the script that writes it
export const SNAPSHOT_KINDS = {
  coven: "fresh",
  uptime: "fresh",
  "on-repeat": "fresh",
  nixpkgs: "fresh",
  counts: "kept",
  stars: "kept",
} as const satisfies Record<Weekly, "fresh" | "kept">;
