import { getCollection, type CollectionEntry } from "astro:content";
import { PAGES } from "@data/pages";
import { ordinal, pageMark } from "@lib/identity";
import { postCardPath } from "@lib/routes";
import { defineFacet, facetKey } from "@lib/facet";
import { neighbours, relatedPosts } from "@lib/neighbours";

export type Post = CollectionEntry<"blog">;

export const lastChanged = (post: Post) => post.data.updated ?? post.data.date;

// injected into the rendered frontmatter by @xsynaptic/satteri-reading-time
type ReadingFrontmatter = { minutesRead?: number };

export const readTime = (post: Post) =>
  (post.rendered?.metadata?.frontmatter as ReadingFrontmatter | undefined)
    ?.minutesRead ?? 1;

const newestFirst = <T extends { data: { date: Date } }>(a: T, b: T) =>
  b.data.date.getTime() - a.data.date.getTime();

// every post but drafts, newest first. a frontmatter image (sequoia's cover)
// must match the card this site serves, or the build stops
const checkCard = (post: Post) => {
  const card = postCardPath(post).split("/").pop();
  if (post.data.image !== undefined && post.data.image !== card)
    throw new Error(
      `${post.id}: frontmatter image is "${post.data.image}", but its card is "${card}"`,
    );
  return post;
};

const getPosts = async () =>
  (await getCollection("blog"))
    .filter((post) => !post.data.draft)
    .map(checkCard)
    .sort(newestFirst);

// numbered posts grouped by utc year, newest first
export function byYear<T extends { post: { data: { date: Date } } }>(
  posts: T[],
) {
  // a map keeps insertion order, so the newest year comes first
  return [
    ...Map.groupBy(
      [...posts].sort((a, b) => newestFirst(a.post, b.post)),
      ({ post }) => post.data.date.getUTCFullYear(),
    ),
  ].map(([year, posts]) => ({ year, posts }));
}

// an archived post keeps its page, url and number, but drops out of every
// list: index, tags, homepage, feed, search, the draw and "keep reading"
export const listed = (post: Post) => !post.data.archived;

export const getListedPosts = async () => (await getPosts()).filter(listed);

// oldest is 1, so a post keeps its number as new ones are written
function numberPosts(posts: Post[]): Map<string, number> {
  const oldestFirst = [...posts].sort(
    (a, b) => a.data.date.getTime() - b.data.date.getTime(),
  );
  return new Map(oldestFirst.map((post, i) => [post.id, i + 1]));
}

// a post by its number: "piece 007"
export const postPiece = (n: number) => `piece ${ordinal(n)}`;
export const postKicker = (n: number) =>
  `${pageMark(PAGES.blog)} · ${postPiece(n)}`;

// a post with its stable number (oldest = 1)
export interface NumberedPost {
  post: Post;
  n: number;
}

export async function getNumberedPosts(): Promise<NumberedPost[]> {
  const posts = await getPosts();
  const numbers = numberPosts(posts);
  return posts.map((post) => ({ post, n: numbers.get(post.id)! }));
}

// the listed posts, still numbered among all of them
export const getListedNumbered = async () =>
  (await getNumberedPosts()).filter(({ post }) => listed(post));

// each post's page. "keep reading" offers listed posts only; an archived
// post still finds the listed ones either side of it
export async function getPostRoutes() {
  const numbered = await getNumberedPosts();
  return numbered.map(({ post, n }) => {
    const shelf = numbered.filter(
      (entry) => listed(entry.post) || entry.post.id === post.id,
    );
    const { older, newer } = neighbours(
      shelf,
      shelf.findIndex((entry) => entry.post.id === post.id),
    );
    const related = relatedPosts(shelf, post.id, {
      top: 2,
      exclude: [older, newer].flatMap((entry) => entry?.post.id ?? []),
    });
    return { post, n, total: numbered.length, older, newer, related };
  });
}

// a page for each tag a listed post carries (by facetKey), a–z, with its
// listed posts numbered and newest first
export async function getTagPages() {
  const posts = await getListedNumbered();
  return [...new Set(posts.flatMap(({ post }) => post.data.tags.map(facetKey)))]
    .sort((a, b) => a.localeCompare(b))
    .map((tag) => ({
      tag,
      posts: posts.filter(({ post }) =>
        post.data.tags.map(facetKey).includes(tag),
      ),
    }));
}

// the blog's tag filter, by the same facetKey as the tag pages
export const TAGS = defineFacet(
  "post-tags",
  ({ post }: NumberedPost) => post.data.tags,
);
