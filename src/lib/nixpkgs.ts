// my nixpkgs record, gathered from github once a week: the packages and
// modules that name me as a maintainer, my recent merged prs and how many
// were merged each month (scripts/update-nixpkgs.ts), and the lifetime
// counts of reviews and merges (scripts/update-stars.ts). only relative
// imports: the scripts run this under plain node

import { githubHeaders, githubUrl, ok, readEach } from "./http.ts";

const HANDLE = "isabelroses";
const REPO = "NixOS/nixpkgs";

// the github searches the record is counted from
const SEARCHES = {
  nixpkgsMerged: `repo:${REPO} is:pr author:${HANDLE} is:merged`,
  nixpkgsReviews: `repo:${REPO} is:pr reviewed-by:${HANDLE}`,
} as const;

// my merged prs on github, for when the snapshot's too old to list them
export const MERGED_PRS = `https://github.com/${REPO}/pulls?q=${encodeURIComponent(
  SEARCHES.nixpkgsMerged.replace(`repo:${REPO} `, ""),
)}`;

export type Counts = Partial<Record<keyof typeof SEARCHES, number>>;

// one search per number. one github won't answer keeps its last value rather
// than dropping to nothing
export async function fetchCounts(
  previous: Counts,
  token?: string,
): Promise<{ counts: Counts; warnings: string[] }> {
  const headers = githubHeaders(token);
  const keys = Object.keys(SEARCHES) as (keyof typeof SEARCHES)[];
  const { values, warnings } = await readEach(keys, previous, async (key) => {
    const url = githubUrl("/search/issues", {
      q: SEARCHES[key],
      per_page: "1",
    });
    const res = await ok(url, { headers });
    return ((await res.json()) as { total_count: number }).total_count;
  });
  return { counts: values, warnings };
}

export interface MergedPr {
  title: string;
  url: string;
  merged: string;
}

export interface Nixpkgs {
  packages: string[];
  modules: string[];
  recent: MergedPr[];
  months: { month: string; merged: number }[];
}

export const packageName = (path: string) =>
  /pkgs\/by-name\/[^/]+\/([^/]+)\//.exec(path)?.[1] ?? path.split("/").at(-2)!;

export const moduleName = (path: string) =>
  path
    .split("/")
    .at(-1)!
    .replace(/\.nix$/, "");

const monthOf = (date: Date) => date.toISOString().slice(0, 7);

// the last `months` calendar months up to `until`, oldest first; a month with
// nothing merged stays in as a zero so the chart keeps its spacing
export function mergedByMonth(dates: string[], until: Date, months: number) {
  const keys = Array.from({ length: months }, (_, i) => {
    const d = new Date(
      Date.UTC(until.getUTCFullYear(), until.getUTCMonth() - (months - 1 - i)),
    );
    return monthOf(d);
  });
  const counts = new Map(keys.map((key) => [key, 0]));
  for (const date of dates) {
    const key = monthOf(new Date(date));
    if (counts.has(key)) counts.set(key, counts.get(key)! + 1);
  }
  return keys.map((month) => ({ month, merged: counts.get(month)! }));
}

export async function fetchNixpkgs({
  token,
}: {
  token?: string;
}): Promise<Nixpkgs> {
  const headers = githubHeaders(token);

  const search = async <T>(
    kind: "code" | "issues",
    q: string,
    page = 1,
  ): Promise<T[]> => {
    const url = githubUrl(`/search/${kind}`, {
      q,
      per_page: "100",
      page: String(page),
      ...(kind === "issues" && { sort: "updated", order: "desc" }),
    });
    const res = await ok(url, {
      headers,
      what: `github ${kind} search`,
    });
    return ((await res.json()) as { items?: T[] }).items ?? [];
  };

  // code search matches the handle in maintainer lists
  const names = async (path: string, name: (p: string) => string) => [
    ...new Set(
      (
        await search<{ path: string }>(
          "code",
          `${HANDLE} repo:${REPO} path:${path}`,
        )
      ).map((item) => name(item.path)),
    ),
  ];
  const packages = (await names("pkgs", packageName)).sort();
  const modules = (await names("nixos/modules", moduleName)).sort();

  // every merged pr, a page of 100 at a time (search stops at 1000)
  const merged: { title: string; html_url: string; closed_at: string }[] = [];
  for (let page = 1; page <= 10; page++) {
    const items = await search<(typeof merged)[number]>(
      "issues",
      SEARCHES.nixpkgsMerged,
      page,
    );
    merged.push(...items);
    if (items.length < 100) break;
  }
  merged.sort((a, b) => b.closed_at.localeCompare(a.closed_at));

  return {
    packages,
    modules,
    recent: merged.slice(0, 8).map((pr) => ({
      title: pr.title,
      url: pr.html_url,
      merged: pr.closed_at,
    })),
    months: mergedByMonth(
      merged.map((pr) => pr.closed_at),
      new Date(),
      24,
    ),
  };
}
