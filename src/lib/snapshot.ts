// the weekly snapshots (listening, uptime, github numbers) each carry when
// they were taken. no imports: the update scripts run under plain node

// a weekly job that's missed six weeks has stopped; past this, a snapshot
// isn't passed off as current
export const MAX_AGE_DAYS = 45;

// whether a snapshot taken at `until` is too old to show
export const isStale = (until: string, now: Date, maxDays = MAX_AGE_DAYS) => {
  const t = Date.parse(until);
  return Number.isNaN(t) || now.getTime() - t > maxDays * 86_400_000;
};

// a snapshot to show, or null once it's stale: every page reads its weekly
// data through this, so they all agree on when to stop showing it
export const fresh = <T extends { until: string }>(
  snapshot: T,
  now = new Date(),
): T | null => (isStale(snapshot.until, now) ? null : snapshot);
