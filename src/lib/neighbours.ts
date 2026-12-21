// what lies either side of an item in a list: posts and looks, the deck,
// the fleet

// a post with its stable number
export interface Neighbour<T> {
  post: T;
  n: number;
}

interface Neighbours<T> {
  older: T | null;
  newer: T | null;
}

// what lies either side of the item at `index` in a newest-first list, as
// both catalogues keep theirs: older is the next index, newer the one before
export const neighbours = <T>(
  newestFirst: T[],
  index: number,
): Neighbours<T> =>
  index === -1
    ? { older: null, newer: null }
    : {
        older: newestFirst[index + 1] ?? null,
        newer: newestFirst[index - 1] ?? null,
      };

// what lies either side of each item in a list that goes round, as the deck
// and the fleet do: the first's prev is the last, the last's next the first
export const around = <T>(list: T[]): { item: T; prev: T; next: T }[] =>
  list.map((item, index) => ({
    item,
    prev: list[(index - 1 + list.length) % list.length],
    next: list[(index + 1) % list.length],
  }));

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
