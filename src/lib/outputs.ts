// files a good build must contain, relative to dist. no imports: the
// post-build check runs this under plain node
export function expectedOutputs({
  posts,
  redirects,
  pages,
}: {
  posts: { id: string; image?: string; tags: string[]; archived?: boolean }[];
  redirects: string[];
  pages: string[];
}): string[] {
  // an archived post keeps its page but gives no tag a page of its own
  const tags = [...new Set(posts.flatMap((p) => (p.archived ? [] : p.tags)))];
  return [
    "feed.xml",
    "sitemap-index.xml",
    ...posts.flatMap((p) => [
      `blog/${p.id}.html`,
      ...(p.image ? [`blog/${p.image}`] : []),
    ]),
    ...tags.map((tag) => `blog/tag/${tag}.html`),
    ...redirects.map((from) => `${from.replace(/^\//, "")}.html`),
    ...pages.map((key) => `og/${key}.png`),
  ];
}

// "all work </a>." renders an underlined gap before the full stop. it comes
// from a link's text sitting on its own line in the source; returns each
// offending link text, so the build can fail on it
export function strayLinkSpaces(html: string): string[] {
  return [...html.matchAll(/>([^<>]{0,40}?)\s+<\/a>[.,;:!?]/g)].map((m) =>
    m[1].trim(),
  );
}

// internal hrefs in a page that no file in dist answers. `exists` checks a
// path relative to dist
export function brokenLinks(
  html: string,
  exists: (path: string) => boolean,
): string[] {
  const broken = new Set<string>();
  for (const [, raw] of html.matchAll(/\shref=["']?([^"'\s>]+)/g)) {
    if (!raw.startsWith("/") || raw.startsWith("//")) continue;
    const path = raw.split("#")[0].split("?")[0].replace(/^\//, "");
    if (!path) continue;
    if (![path, `${path}.html`, `${path}/index.html`].some(exists))
      broken.add(raw);
  }
  return [...broken];
}
