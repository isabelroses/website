// kept free of astro:content so it can be tested on plain objects
export function sortPosts<T extends { data: { date: Date; draft: boolean } }>(
  entries: T[],
): T[] {
  return entries
    .filter((e) => !e.data.draft)
    .sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

// posts grouped by the year they were written (utc), newest year and post
// first, whatever order they arrive in
export function byYear<T extends { data: { date: Date } }>(posts: T[]) {
  const newestFirst = [...posts].sort(
    (a, b) => b.data.date.getTime() - a.data.date.getTime(),
  );
  // a map keeps insertion order, so the newest year comes first
  return [
    ...Map.groupBy(newestFirst, (post) => post.data.date.getUTCFullYear()),
  ].map(([year, posts]) => ({ year, posts }));
}
