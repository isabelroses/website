import counts from "@data/counts.json";
import coven from "@data/coven.json";
import fleet from "@data/fleet.json";
import nixpkgs from "@data/nixpkgs.json";
import onRepeat from "@data/on-repeat.json";
import uptime from "@data/uptime.json";
import type { DataFiles, Snapshot } from "@lib/snapshot-kinds";

// what the update scripts wrote (listening, uptime, github numbers, the
// fleet), typed by lib/snapshot-kinds, which the scripts write through. the
// weekly snapshots each carry `until`, when they were taken. pages read them
// only from here, so what a stale one does is decided once, below, not on
// each page that shows it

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

export const SNAPSHOTS = {
  // gone once stale: friends' "newest" posts, the last 30 days of uptime and
  // of plays, and nixpkgs' packages and months, which give way to links
  coven: fresh(coven as Snapshot<"coven">),
  uptime: fresh(uptime as Snapshot<"uptime">),
  onRepeat: fresh(onRepeat as Snapshot<"on-repeat">),
  nixpkgs: fresh(nixpkgs as Snapshot<"nixpkgs">),
  // kept however old: lifetime totals are still true, just a little low.
  // so are star counts, which data/work reads itself under plain node
  counts: counts as Snapshot<"counts">,
  // undated: the machines as the dotfiles last had them
  fleet: fleet as DataFiles["fleet"],
};
