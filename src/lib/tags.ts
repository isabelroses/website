export const tagPath = (tag: string) => `/blog/tag/${tag}`;

// every tag with the posts that carry it, tags a–z, posts in the order given
export function byTag<T extends { data: { tags: string[] } }>(posts: T[]) {
  const groups = new Map<string, T[]>();
  for (const post of posts)
    for (const tag of post.data.tags)
      groups.set(tag, [...(groups.get(tag) ?? []), post]);
  return [...groups]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([tag, posts]) => ({ tag, posts }));
}
