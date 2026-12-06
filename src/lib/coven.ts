// "lately in the coven" on /friends: each friend's newest post, found through
// their site's own feed, once a week (scripts/update-coven.ts). a feed that
// doesn't parse just leaves that friend out

import { getElementsByTagName, textContent } from "domutils";
import { parseDocument } from "htmlparser2";
import { ok, type Fetch } from "./http.ts";

export interface CovenPost {
  name: string;
  site: string;
  title: string;
  url: string;
  date: string;
}

// only posts from the past year count as "lately"
const RECENT_DAYS = 365;

// where feeds usually live, for a site that doesn't link its own
const FEED_PATHS = [
  "/rss.xml",
  "/feed.xml",
  "/atom.xml",
  "/index.xml",
  "/blog/rss.xml",
  "/blog/feed.xml",
  "/blog/index.xml",
];

type Element = ReturnType<typeof getElementsByTagName>[number];

const absolute = (href: string, base: string) => {
  try {
    return new URL(href, base).toString();
  } catch {
    return undefined;
  }
};

// the page's <link rel="alternate"> to an rss or atom feed
export function findFeed(html: string, base: string): string | undefined {
  const href = getElementsByTagName("link", parseDocument(html).children).find(
    ({ attribs }) =>
      /alternate/i.test(attribs.rel ?? "") &&
      /(rss|atom)\+xml/i.test(attribs.type ?? "") &&
      attribs.href,
  )?.attribs.href;
  return href ? absolute(href, base) : undefined;
}

// the text of an entry's own child element (not one nested deeper, like a
// media:title)
const child = (entry: Element, name: string) => {
  const [found] = getElementsByTagName(name, entry.children, false, 1);
  return (found && textContent(found).trim()) || undefined;
};

// the newest item in an rss or atom feed, by its own date
export function newestEntry(xml: string, base: string) {
  const feed = parseDocument(xml, { xmlMode: true });
  const entries = getElementsByTagName(
    (name) => name === "item" || name === "entry",
    feed.children,
  ).flatMap((entry) => {
    const title = child(entry, "title");
    const when =
      child(entry, "pubDate") ??
      child(entry, "published") ??
      child(entry, "updated") ??
      child(entry, "dc:date");
    // rss: <link>url</link>; atom: <link href> (the alternate one if marked)
    const links = getElementsByTagName("link", entry.children, false);
    const atomLink =
      links.find((l) => l.attribs.rel === "alternate") ??
      links.find((l) => !l.attribs.rel && l.attribs.href);
    const href = atomLink?.attribs.href ?? child(entry, "link");
    const time = when ? Date.parse(when) : NaN;
    const url = href ? absolute(href, base) : undefined;
    if (!title || !url || Number.isNaN(time)) return [];
    return [{ title, url, time }];
  });
  const newest = entries.sort((a, b) => b.time - a.time)[0];
  return newest
    ? {
        title: newest.title,
        url: newest.url,
        date: new Date(newest.time).toISOString(),
      }
    : undefined;
}

const text = async (fetchFn: Fetch, url: string) =>
  (await ok(fetchFn, url, { signal: AbortSignal.timeout(10_000) })).text();

export async function fetchCoven(
  friends: { name: string; link: string }[],
  fetchFn: Fetch,
  { now = new Date() }: { now?: Date } = {},
): Promise<{ posts: CovenPost[]; warnings: string[] }> {
  const warnings: string[] = [];
  const since = now.getTime() - RECENT_DAYS * 86_400_000;
  const results = await Promise.all(
    friends.map(async ({ name, link }) => {
      try {
        const home = new URL(link).toString();
        const linked = findFeed(await text(fetchFn, home), home);
        const candidates = linked
          ? [linked]
          : FEED_PATHS.map((path) => new URL(path, home).toString());
        let entry: ReturnType<typeof newestEntry>;
        for (const feed of candidates) {
          entry = newestEntry(await text(fetchFn, feed).catch(() => ""), feed);
          if (entry) break;
        }
        if (!entry || Date.parse(entry.date) < since) return [];
        return [{ name, site: link, ...entry }];
      } catch (err) {
        warnings.push(`${name}: ${(err as Error).message}`);
        return [];
      }
    }),
  );
  const posts = results.flat().sort((a, b) => b.date.localeCompare(a.date));
  return { posts, warnings };
}
