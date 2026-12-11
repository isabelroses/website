// 30-day uptime and 7-day response time per service, from gatus, for the
// weekly snapshot (scripts/update-uptime.ts). gatus answers these in plain
// text and without cors headers, so the browser can't ask it; the weekly job
// does. only relative imports: the script runs this under plain node

import { ok } from "./http.ts";

const GATUS = "https://status.isabelroses.com/api/v1";

export interface ServiceUptime {
  // fraction of checks that passed over 30 days
  uptime: number;
  // mean response time over 7 days, in milliseconds
  ms: number;
}

export type Uptimes = Record<string, ServiceUptime>;

const text = async (url: string) => (await (await ok(url)).text()).trim();

// only the names given are read, so nothing the fleet page leaves out (the
// media stack) ends up in the snapshot. a gatus that can't list its endpoints
// fails the run, so a half-read snapshot is never written
export async function fetchUptime(
  names: string[],
): Promise<{ services: Uptimes; warnings: string[] }> {
  const res = await ok(`${GATUS}/endpoints/statuses`, {
    what: "gatus",
  });
  const endpoints = (await res.json()) as { name: string; key: string }[];
  const wanted = endpoints.filter((e) => names.includes(e.name));

  const services: Uptimes = {};
  const warnings: string[] = [];
  for (const { name, key } of wanted) {
    try {
      const base = `${GATUS}/endpoints/${encodeURIComponent(key)}`;
      const uptime = Number(await text(`${base}/uptimes/30d`));
      const ms = Number(await text(`${base}/response-times/7d`));
      if (!Number.isFinite(uptime) || !Number.isFinite(ms))
        throw new Error("not a number");
      // kept to the precision the page shows (99.94%), so a wobble in the
      // fifth decimal isn't a change worth a commit
      services[name] = { uptime: Math.floor(uptime * 10_000) / 10_000, ms };
    } catch (err) {
      warnings.push(`${name}: ${(err as Error).message}`);
    }
  }
  return { services, warnings };
}

// floored, so 99.996% never shows as a perfect 100%
export const formatUptime = (uptime: number) =>
  `${Math.floor(uptime * 10_000) / 100}%`;

export function meanUptime(services: Uptimes): number | undefined {
  const all = Object.values(services);
  if (all.length === 0) return undefined;
  return all.reduce((sum, s) => sum + s.uptime, 0) / all.length;
}
