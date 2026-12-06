// refreshes src/data/uptime.json: 30-day uptime and 7-day response time for
// each service on /fleet, from gatus. if gatus can't list its endpoints,
// nothing is written.
import type { Fleet } from "../src/lib/fleet.ts";
import { fetchUptime } from "../src/lib/uptime.ts";
import { readData, warn, writeSnapshot } from "./lib/snapshot.ts";

const fleet = await readData<Fleet>("fleet");
if (!fleet) throw new Error("no src/data/fleet.json; run `just fleet` first");

const { services, warnings } = await fetchUptime(
  fleet.services.map((s) => s.name),
  fetch,
);
await writeSnapshot("uptime", { services });
warn(warnings);
console.log(`uptime: ${Object.keys(services).length} services`);
