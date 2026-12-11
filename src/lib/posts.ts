import { getCollection, type CollectionEntry } from "astro:content";
import { numberPosts } from "@lib/identity";
import { byTag } from "@lib/tags";

export type Post = CollectionEntry<"blog">;

export const postPath = (post: Post) => `/blog/${post.id}`;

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

// posts grouped by the year they were written (utc), newest year and post
// first, whatever order they arrive in
export function byYear<T extends { data: { date: Date } }>(posts: T[]) {
  // a map keeps insertion order, so the newest year comes first
  return [
    ...Map.groupBy([...posts].sort(newestFirst), (post) =>
      post.data.date.getUTCFullYear(),
    ),
  ].map(([year, posts]) => ({ year, posts }));
}

// an archived post keeps its page, its url and its number, but drops out of
// every list: the blog index and tags, the homepage, the feed, search, the
// card draw and other posts' "keep reading"
export const listed = (post: Post) => !post.data.archived;

export const getListedPosts = async () => (await getPosts()).filter(listed);

// each post with its stable number (oldest = 1), newest first
export async function getNumberedPosts() {
  const posts = await getPosts();
  const numbers = numberPosts(posts);
  return posts.map((post) => ({ post, n: numbers.get(post.id)! }));
}

// the listed posts, still numbered among all of them
export const getListedNumbered = async () =>
  (await getNumberedPosts()).filter(({ post }) => listed(post));

// everything the blog index and tag pages filter over
export async function getBlogIndex() {
  const all = await getPosts();
  const posts = all.filter(listed);
  const groups = byTag(posts);
  return {
    posts,
    numbers: numberPosts(all),
    tags: groups.map((g) => g.tag),
    counts: new Map(groups.map((g) => [g.tag, g.posts.length])),
  };
}
