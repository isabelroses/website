// one filter for a list: the server half of lib/facets (which wires the
// buttons up in the browser, and so can't be imported here). a facet gives
// FilterNav its props and each item its attribute from the same name, so the
// two can't drift apart. values match whatever their case: facetKey is the
// one rule for that, which anything naming the same values (tag pages) uses

export const facetKey = (value: string) => value.toLowerCase();
const key = facetKey;

// `values` reads an item's values for the facet: one or several
export function defineFacet<T>(name: string, values: (item: T) => string[]) {
  return {
    // the attribute lib/facets reads off an item ("a|b" for several)
    attrs: (item: T) => ({
      [`data-${name}`]: [...new Set(values(item).map(key))].join("|"),
    }),
    // FilterNav's facet, total and options: each value a–z, labelled as it's
    // first written, with how many items carry it (each item once)
    nav: (items: T[]) => {
      const counts = new Map<string, { label: string; count: number }>();
      for (const item of items) {
        const own = new Map(values(item).map((v) => [key(v), v]));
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
          .sort((a, b) => (a.label < b.label ? -1 : a.label > b.label ? 1 : 0)),
      };
    },
  };
}
