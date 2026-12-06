// refreshes src/data/nixpkgs.json for /work/nixpkgs: packages and modules that
// name me as a maintainer, recent merged prs, and merges per month. github's
// code search needs a token, so set GH_TOKEN (or GITHUB_TOKEN). if github
// fails, nothing is written. commit the result.
import { fetchNixpkgs } from "../src/lib/nixpkgs.ts";
import { GITHUB_TOKEN, writeSnapshot } from "./lib/snapshot.ts";

const data = await fetchNixpkgs(fetch, { token: GITHUB_TOKEN });
await writeSnapshot("nixpkgs", data);
console.log(
  `nixpkgs: ${data.packages.length} packages, ${data.modules.length} modules, latest "${data.recent[0]?.title ?? "—"}"`,
);
