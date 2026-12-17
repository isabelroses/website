import counts from "@data/counts.json";
import coven from "@data/coven.json";
import fleet from "@data/fleet.json";
import nixpkgs from "@data/nixpkgs.json";
import onRepeat from "@data/on-repeat.json";
import stars from "@data/stars.json";
import uptime from "@data/uptime.json";
import { formatDate } from "@lib/format";
import type { DataFiles, Snapshot } from "@lib/snapshot-kinds";
import type { Wrapped } from "@lib/wrapped";

// what the update scripts wrote (listening, uptime, github numbers, the
// fleet, each year's wrapped), typed by lib/snapshot-kinds, which the
// scripts write through. the weekly snapshots each carry `until`, when they
// were taken. pages read them only from here, so what a stale one does is
// decided once, below, not on each page that shows it. site only: the
// scripts read their own files back through scripts/lib/snapshot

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

// one file per year in data/wrapped, newest year first
const wrappedFiles = import.meta.glob<Wrapped>("../data/wrapped/*.json", {
  eager: true,
  import: "default",
});

export const SNAPSHOTS = {
  // gone once stale: friends' "newest" posts, the last 30 days of uptime and
  // of plays, and nixpkgs' packages and months, which give way to links
  coven: fresh(coven as Snapshot<"coven">),
  uptime: fresh(uptime as Snapshot<"uptime">),
  onRepeat: fresh(onRepeat as Snapshot<"on-repeat">),
  nixpkgs: fresh(nixpkgs as Snapshot<"nixpkgs">),
  // kept however old: lifetime totals and star counts are still true, just
  // a little low, and a year's listening stays that year's
  counts: counts as Snapshot<"counts">,
  stars: stars as Snapshot<"stars">,
  wrapped: Object.values(wrappedFiles).sort((a, b) => b.year - a.year),
  // undated: the machines as the dotfiles last had them
  fleet: fleet as DataFiles["fleet"],
};

// when a snapshot was taken, as the site writes a date: "15 Dec 2026"
export const asOf = (snapshot: { until: string }) =>
  formatDate(new Date(snapshot.until));
