// the few http helpers the weekly scripts and the browser share. no imports:
// the scripts run these under plain node, which knows no @lib alias

// the slice of fetch everything here needs, so tests can pass a plain function
export type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

// a response that isn't 2xx throws, named by `what` ("pds 500")
export async function ok(
  fetchFn: Fetch,
  url: string,
  { what, ...init }: RequestInit & { what?: string } = {},
): Promise<Response> {
  const res = await fetchFn(url, init);
  if (!res.ok)
    throw new Error(what ? `${what} ${res.status}` : `${res.status}`);
  return res;
}

const GITHUB_API = "https://api.github.com";

// a token lifts the anonymous rate limit; code search needs one
export const githubHeaders = (token?: string): Record<string, string> => ({
  accept: "application/vnd.github+json",
  ...(token && { authorization: `Bearer ${token}` }),
});

// a github api url with its query set
export function githubUrl(path: string, query: Record<string, string> = {}) {
  const url = new URL(path, GITHUB_API);
  for (const [key, value] of Object.entries(query))
    url.searchParams.set(key, value);
  return url.toString();
}

// for each key, a number read from somewhere that can fail; one that fails
// keeps its previous value (with a warning) rather than dropping out, so a
// rate limit never zeroes a count on the page
export async function readEach<K extends string>(
  keys: readonly K[],
  previous: Partial<Record<K, number>>,
  read: (key: K) => Promise<number>,
): Promise<{ values: Partial<Record<K, number>>; warnings: string[] }> {
  const values: Partial<Record<K, number>> = {};
  const warnings: string[] = [];
  for (const key of keys) {
    try {
      values[key] = await read(key);
    } catch (err) {
      warnings.push(`${key}: ${(err as Error).message}`);
      if (previous[key] !== undefined) values[key] = previous[key];
    }
  }
  return { values, warnings };
}
