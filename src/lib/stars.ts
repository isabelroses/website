import { githubHeaders, githubUrl, ok, readEach, type Fetch } from "./http.ts";

export type Stars = Record<string, number>; // "owner/name" -> count

export function repoSlug(url: string | undefined): string | undefined {
  const m = url && /^https:\/\/github\.com\/([^/]+\/[^/]+?)\/?$/.exec(url);
  return m ? m[1] : undefined;
}

// a repo github won't answer keeps its last count rather than dropping
// to zero
export async function fetchStars(
  slugs: string[],
  previous: Stars,
  fetchFn: Fetch,
  token?: string,
): Promise<{ stars: Stars; warnings: string[] }> {
  const headers = githubHeaders(token);
  const { values, warnings } = await readEach(slugs, previous, async (slug) => {
    const res = await ok(fetchFn, githubUrl(`/repos/${slug}`), { headers });
    return ((await res.json()) as { stargazers_count: number })
      .stargazers_count;
  });
  return { stars: values as Stars, warnings };
}

// the numbers in the record on /work, kept true by the weekly job instead of
// typed in once and left to drift
export const COUNT_QUERIES = {
  nixpkgsMerged: "repo:NixOS/nixpkgs is:pr author:isabelroses is:merged",
  nixpkgsReviews: "repo:NixOS/nixpkgs is:pr reviewed-by:isabelroses",
  catppuccinMerged: "repo:catppuccin/nix is:pr author:isabelroses is:merged",
  catppuccinReviews: "repo:catppuccin/nix is:pr reviewed-by:isabelroses",
} as const;

type CountKey = keyof typeof COUNT_QUERIES;
export type Counts = Partial<Record<CountKey, number>>;

// one search per number; like stars, one github won't answer keeps its last
// value rather than dropping to nothing
export async function fetchCounts(
  previous: Counts,
  fetchFn: Fetch,
  token?: string,
): Promise<{ counts: Counts; warnings: string[] }> {
  const headers = githubHeaders(token);
  const keys = Object.keys(COUNT_QUERIES) as CountKey[];
  const { values, warnings } = await readEach(keys, previous, async (key) => {
    const url = githubUrl("/search/issues", {
      q: COUNT_QUERIES[key],
      per_page: "1",
    });
    const res = await ok(fetchFn, url, { headers });
    return ((await res.json()) as { total_count: number }).total_count;
  });
  return { counts: values, warnings };
}
