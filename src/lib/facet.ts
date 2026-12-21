import { counted } from "@lib/format";

// one-facet filtering for server-rendered lists, server and browser halves
// in one place. markup, inside one [data-facets="<noun>"] scope
// (data-facets-one="<singular>" if it isn't the noun without its "s"):
//   - a FilterNav, from defineFacet's nav: [data-facet="<name>"] holding
//     [data-facet-value] filters, buttons, or links when it's
//     [data-facet-links]. it runs wireFacets itself
//   - items spread with defineFacet's item: data-facet-item, and
//     data-<name> ("a|b" for several values)
//   - optionally [data-facet-group]s around them (a year of posts), hidden
//     when nothing in them shows, each with a [data-facet-group-count]
//
// buttons filter in place. links are real pages; with [data-in-place] they
// filter here instead and keep the url and the tab title in step

// the one case rule, tag pages included
export const facetKey = (value: string) => value.toLowerCase();

// FilterNav's props and each item's attributes from one name, so they can't
// drift apart
export function defineFacet<T>(name: string, values: (item: T) => string[]) {
  return {
    // what an item to filter carries
    item: (item: T) => ({
      "data-facet-item": "",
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

// in the browser: every scope on the page, wired up
export function wireFacets(doc: Document) {
  for (const scope of doc.querySelectorAll<HTMLElement>("[data-facets]"))
    wireScope(scope);
}

function wireScope(scope: HTMLElement) {
  const nav = scope.querySelector<HTMLElement>("[data-facet]");
  if (!nav) return;
  const links = nav.hasAttribute("data-facet-links");
  // plain links: the page they go to is the filtered list
  if (links && !nav.hasAttribute("data-in-place")) return;

  const noun = scope.dataset.facets ?? "items";
  const one = scope.dataset.facetsOne ?? noun.replace(/s$/, "");
  const attribute = `data-${nav.dataset.facet}`;
  const items = [
    ...scope.querySelectorAll<HTMLElement>("[data-facet-item]"),
  ].map((element) => ({
    element,
    values: new Set(element.getAttribute(attribute)?.split("|")),
    group: element.closest<HTMLElement>("[data-facet-group]"),
  }));
  const groups = new Set(items.flatMap(({ group }) => (group ? [group] : [])));
  const filters = [...nav.querySelectorAll<HTMLElement>("[data-facet-value]")];
  const summary = scope.querySelector<HTMLElement>("[data-filter-summary]");

  const show = (filter: HTMLElement) => {
    const selected = filter.dataset.facetValue!;
    let visible = 0;
    const perGroup = new Map<HTMLElement, number>();
    for (const { element, values, group } of items) {
      const shown = selected === "all" || values.has(selected);
      setFilteredVisibility(element, shown);
      if (!shown) continue;
      visible++;
      if (group) perGroup.set(group, (perGroup.get(group) ?? 0) + 1);
    }
    for (const group of groups) {
      const n = perGroup.get(group) ?? 0;
      group.hidden = n === 0;
      const label = group.querySelector("[data-facet-group-count]");
      if (label) label.textContent = counted(n, one, noun);
    }
    for (const other of filters) {
      const on = other === filter;
      if (links) {
        if (on) other.setAttribute("aria-current", "page");
        else other.removeAttribute("aria-current");
      } else other.setAttribute("aria-pressed", String(on));
    }
    if (summary) {
      summary.hidden = selected === "all";
      summary.textContent = `showing ${visible} of ${items.length} ${noun}`;
    }
    if (links && filter.dataset.title) document.title = filter.dataset.title;
  };

  for (const filter of filters) {
    filter.addEventListener("click", (event) => {
      if (links) {
        // a new tab, a download, a modified click: let the link be a link
        if (
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        )
          return;
        event.preventDefault();
        const href = (filter as HTMLAnchorElement).href;
        if (location.href !== href) history.pushState(null, "", href);
      }
      show(filter);
    });
  }

  if (links) {
    // back and forward step through the filters; a url none of them names
    // is a real page, so load it
    window.addEventListener("popstate", () => {
      const filter = filters.find(
        (f) => (f as HTMLAnchorElement).pathname === location.pathname,
      );
      if (filter) show(filter);
      else location.reload();
    });
  }
  nav.hidden = false;
}

// show or hide an item, easing a newly shown one in unless the visitor
// asked for less motion
function setFilteredVisibility(element: HTMLElement, shown: boolean) {
  for (const animation of element.getAnimations()) animation.cancel();
  element.hidden = !shown;
  if (shown && !matchMedia("(prefers-reduced-motion: reduce)").matches)
    element.animate(
      [
        { opacity: 0, transform: "translateY(6px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 200, easing: "ease-out" },
    );
}
