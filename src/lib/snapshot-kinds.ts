// every json file the update scripts write into src/data, by name, with the
// shape it holds. the scripts write through this (scripts/lib/snapshot.ts)
// and the site reads through it (lib/snapshot.ts), so what's written is what's
// read back. types only, from relative paths: the scripts run under plain node
import type { CovenPost } from "./coven.ts";
import type { Fleet } from "./fleet.ts";
import type { ListeningSummary } from "./listening-stats.ts";
import type { Counts, Nixpkgs } from "./nixpkgs.ts";
import type { Stars } from "./stars.ts";
import type { Uptimes } from "./uptime.ts";
import type { Wrapped } from "./wrapped.ts";

// the weekly snapshots: each also carries `until`, when it was taken, so the
// site can tell a stale one. lib/snapshot decides what each does once stale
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
