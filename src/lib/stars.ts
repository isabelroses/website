import { githubHeaders, githubUrl, ok, readEach } from "./http.ts";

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
  token?: string,
): Promise<{ stars: Stars; warnings: string[] }> {
  const headers = githubHeaders(token);
  const { values, warnings } = await readEach(slugs, previous, async (slug) => {
    const res = await ok(githubUrl(`/repos/${slug}`), { headers });
    return ((await res.json()) as { stargazers_count: number })
      .stargazers_count;
  });
  return { stars: values as Stars, warnings };
}
