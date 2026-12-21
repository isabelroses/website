// one filter for a list, server side: FilterNav's props and each item's
// attribute from one name, so they can't drift apart (lib/facets wires it up
// in the browser). facetKey is the one case rule, tag pages included

export const facetKey = (value: string) => value.toLowerCase();

export function defineFacet<T>(name: string, values: (item: T) => string[]) {
  return {
    // the attribute lib/facets reads off an item ("a|b" for several)
    attrs: (item: T) => ({
      [`data-${name}`]: [...new Set(values(item).map(facetKey))].join("|"),
    }),
    // FilterNav's options: each value a–z, labelled as first written, with
    // how many items carry it
    nav: (items: T[]) => {
      const counts = new Map<string, { label: string; count: number }>();
      for (const item of items) {
        const own = new Map(values(item).map((v) => [facetKey(v), v]));
        for (const [value, label] of own) {
          const entry = counts.get(value);
          counts.set(value, {
            label: entry?.label ?? label,
            count: (entry?.count ?? 0) + 1,
          });
        }
      }
      return {
        facet: name,
        total: items.length,
        options: [...counts]
          .map(([value, { label, count }]) => ({ value, label, count }))
          .sort((a, b) => a.label.localeCompare(b.label)),
      };
    },
  };
}
