import { getCollection, type CollectionEntry } from "astro:content";
import { numberPosts } from "@lib/identity";
import { neighbours, relatedPosts } from "@lib/post-nav";

export type Post = CollectionEntry<"blog">;

export const lastChanged = (post: Post) => post.data.updated ?? post.data.date;

// injected into the rendered frontmatter by @xsynaptic/satteri-reading-time
type ReadingFrontmatter = { minutesRead?: number };

export const readTime = (post: Post) =>
  (post.rendered?.metadata?.frontmatter as ReadingFrontmatter | undefined)
    ?.minutesRead ?? 1;

const newestFirst = <T extends { data: { date: Date } }>(a: T, b: T) =>
  b.data.date.getTime() - a.data.date.getTime();

// every post but drafts, newest first
export const getPosts = async () =>
  (await getCollection("blog"))
    .filter((post) => !post.data.draft)
    .sort(newestFirst);

// numbered posts grouped by the year they were written (utc), newest year and
// post first, whatever order they arrive in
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

// an archived post keeps its page, its url and its number, but drops out of
// every list: the blog index and tags, the homepage, the feed, search, the
// card draw and other posts' "keep reading"
export const listed = (post: Post) => !post.data.archived;

export const getListedPosts = async () => (await getPosts()).filter(listed);

// each post with its stable number (oldest = 1), newest first
async function getNumberedPosts() {
  const posts = await getPosts();
  const numbers = numberPosts(posts);
  return posts.map((post) => ({ post, n: numbers.get(post.id)! }));
}

// the listed posts, still numbered among all of them
export const getListedNumbered = async () =>
  (await getNumberedPosts()).filter(({ post }) => listed(post));

// each post's page: its number, and what "keep reading" offers. that only
// offers listed posts; an archived post still finds the listed ones either
// side of it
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

// a tag has a page while a listed post carries it: each such tag, a–z, with
// the listed posts under it, numbered and newest first. a tag only an
// archived post carries has none
export async function getTagPages() {
  const posts = await getListedNumbered();
  return [...new Set(posts.flatMap(({ post }) => post.data.tags))]
    .sort((a, b) => a.localeCompare(b))
    .map((tag) => ({
      tag,
      posts: posts.filter(({ post }) => post.data.tags.includes(tag)),
    }));
}
