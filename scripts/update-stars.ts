// refreshes src/data/stars.json and src/data/counts.json (the numbers in the
// record on /work) from github. set GH_TOKEN (or GITHUB_TOKEN) to avoid the
// anonymous rate limit; commit the result.
import {
  fetchCounts,
  fetchStars,
  repoSlug,
  type Counts,
  type Stars,
} from "../src/lib/stars.ts";
import { PROJECTS } from "../src/data/work.ts";
import {
  GITHUB_TOKEN,
  readData,
  warn,
  writeData,
  writeSnapshot,
} from "./lib/snapshot.ts";

const previous = (await readData<Stars>("stars")) ?? {};
const slugs = PROJECTS.flatMap((p) => repoSlug(p.repo) ?? []);
const { stars, warnings } = await fetchStars(
  slugs,
  previous,
  fetch,
  GITHUB_TOKEN,
);
await writeData("stars", stars);
warn(warnings);

const previousCounts =
  (await readData<{ counts: Counts }>("counts"))?.counts ?? {};
const counted = await fetchCounts(previousCounts, fetch, GITHUB_TOKEN);
await writeSnapshot("counts", { counts: counted.counts });
warn(counted.warnings);
console.log(`counts: ${JSON.stringify(counted.counts)}`);
for (const slug of slugs) {
  const was = previous[slug];
  const now = stars[slug];
  console.log(`${slug}: ${now}${was !== now ? ` (was ${was ?? "—"})` : ""}`);
}
