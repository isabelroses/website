import { Feed, type Item } from "feed";
import sanitizeHtml from "sanitize-html";
import { AUTHOR } from "@data/site";

// one of the site's atom feeds (the writing, the collection) as its route's
// response. `link` is the page the feed follows and `path` the feed's own,
// both site paths
export function atomFeed(
  site: URL,
  meta: {
    title: string;
    description: string;
    link: string;
    path: string;
    copyright: string;
    updated?: Date;
  },
  items: Item[],
): Response {
  // the feed's id: readers key on it, so the home page's stays the bare
  // origin it has always been
  const link = meta.link === "/" ? site.origin : new URL(meta.link, site).href;
  const feed = new Feed({
    title: meta.title,
    description: meta.description,
    id: link,
    link,
    language: "en",
    favicon: new URL("/favicon.svg", site).href,
    copyright: meta.copyright,
    feedLinks: { atom: new URL(meta.path, site).href },
    author: { name: AUTHOR },
    updated: meta.updated,
  });
  for (const item of items) feed.addItem(item);
  return new Response(feed.atom1(), {
    headers: { "Content-Type": "application/atom+xml; charset=utf-8" },
  });
}

// feed readers resolve relative urls against the feed, not the post
const resolveAttr =
  (attr: string, base: string) =>
  (tagName: string, attribs: sanitizeHtml.Attributes) => {
    const url = attribs[attr];
    if (!url || /^[a-z][a-z\d+.-]*:/i.test(url)) return { tagName, attribs };
    return {
      tagName,
      attribs: { ...attribs, [attr]: new URL(url, base).href },
    };
  };

// readers re-highlight from textContent, so expressive-code's per-line divs
// must become newlines and the language must use the language-* convention
const flattenCodeBlocks = (html: string) =>
  html.replace(
    /<pre\b[^>]*?\bdata-language="?([\w+#.-]+)"?[^>]*><code>([\s\S]*?)<\/code><\/pre>/g,
    (_, lang: string, inner: string) => {
      const text = inner
        .split(/<div class="?ec-line\b[^>]*>/)
        .map((line) => line.replace(/<[^>]*>/g, "").replace(/\n$/, ""))
        .filter((line, i) => i > 0 || line !== "")
        .join("\n");
      return `<pre><code class="language-${lang}">${text}</code></pre>`;
    },
  );

const SANITIZE: sanitizeHtml.IOptions = {
  allowedTags: sanitizeHtml.defaults.allowedTags.concat(["img"]),
  allowedAttributes: {
    ...sanitizeHtml.defaults.allowedAttributes,
    img: ["src", "alt", "title"],
    a: ["href", "name", "target", "rel"],
  },
  allowedClasses: { code: ["language-*"] },
  nonTextTags: ["style", "script", "textarea", "option", "noscript"],
};

// expressive-code's copy widget and heading permalinks are empty once their
// icons are stripped; filters see attributes after sanitising, so match on that
const emptyWidget = ({ tag, text, mediaChildren }: sanitizeHtml.IFrame) =>
  (tag === "a" || tag === "div") && !text.trim() && !mediaChildren.length;

export const feedHtml = (html: string, postUrl: string) =>
  sanitizeHtml(flattenCodeBlocks(html), {
    ...SANITIZE,
    exclusiveFilter: emptyWidget,
    transformTags: {
      a: resolveAttr("href", postUrl),
      img: resolveAttr("src", postUrl),
    },
  });
