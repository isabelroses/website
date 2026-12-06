export interface Neighbour<T> {
  post: T;
  n: number;
}

export interface Neighbours<T> {
  previous: Neighbour<T> | null;
  next: Neighbour<T> | null;
}

// `numbered` is newest first, as getNumberedPosts returns it: the previous
// piece is older (the next index), the next piece is newer (the previous one)
export function postNeighbours<T extends { id: string }>(
  numbered: Neighbour<T>[],
  id: string,
): Neighbours<T> {
  const i = numbered.findIndex((entry) => entry.post.id === id);
  if (i === -1) return { previous: null, next: null };
  return {
    previous: numbered[i + 1] ?? null,
    next: numbered[i - 1] ?? null,
  };
}

// pieces on the same subjects: most tags in common first, newest first on a
// tie. posts already linked (the older/newer pair) are left out, and so is
// anything sharing no tag at all
export function relatedPosts<
  T extends { id: string; data: { tags: string[] } },
>(
  numbered: Neighbour<T>[],
  id: string,
  { top, exclude = [] }: { top: number; exclude?: string[] },
): Neighbour<T>[] {
  const self = numbered.find((entry) => entry.post.id === id);
  if (!self) return [];
  const tags = new Set(self.post.data.tags);
  return numbered
    .filter(({ post }) => post.id !== id && !exclude.includes(post.id))
    .map((entry) => ({
      entry,
      shared: entry.post.data.tags.filter((tag) => tags.has(tag)).length,
    }))
    .filter(({ shared }) => shared > 0)
    .sort((a, b) => b.shared - a.shared)
    .slice(0, top)
    .map(({ entry }) => entry);
}
