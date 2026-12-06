// what /work/nixpkgs shows, gathered from github once a week
// (scripts/update-nixpkgs.ts): the packages and modules that name me as a
// maintainer, my recent merged prs, and how many were merged each month.
// only relative imports: the script runs this under plain node

import { githubHeaders, githubUrl, ok, type Fetch } from "./http.ts";

const HANDLE = "isabelroses";
const REPO = "NixOS/nixpkgs";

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

export async function fetchNixpkgs(
  fetchFn: Fetch,
  { token, until = new Date() }: { token?: string; until?: Date },
): Promise<Nixpkgs> {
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
    const res = await ok(fetchFn, url, {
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
      `repo:${REPO} is:pr author:${HANDLE} is:merged`,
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
      until,
      24,
    ),
  };
}
