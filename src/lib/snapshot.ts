// the weekly snapshots (listening, uptime, github numbers) each carry when
// they were taken. no imports: the update scripts run under plain node

// a weekly job that's missed six weeks has stopped; past this, a snapshot
// isn't passed off as current
const MAX_AGE_DAYS = 45;

// a snapshot to show, or null once it's stale: every page reads its weekly
// data through this, so they all agree on when to stop showing it
export const fresh = <T extends { until: string }>(snapshot: T): T | null => {
  const taken = Date.parse(snapshot.until);
  const stale =
    Number.isNaN(taken) || Date.now() - taken > MAX_AGE_DAYS * 86_400_000;
  return stale ? null : snapshot;
};
