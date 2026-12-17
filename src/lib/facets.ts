import { setFilteredVisibility } from "@lib/filter-animation";

// one-facet filtering for server-rendered lists. markup, inside one
// [data-facets="<noun>"] scope (data-facets-one="<singular>" if it isn't
// the noun without its "s"):
//   - a FilterNav: [data-facet="<name>"] holding [data-facet-value] filters,
//     buttons, or links when it's [data-facet-links]
//   - [data-facet-item]s carrying data-<name> ("a|b" for several values)
//   - optionally [data-facet-group]s around them (a year of posts), hidden
//     when nothing in them shows, each with a [data-facet-group-count]
//
// buttons filter in place. links are real pages; with [data-in-place] they
// filter here instead and keep the url and the tab title in step

function wireFacets(scope: HTMLElement) {
  const nav = scope.querySelector<HTMLElement>("[data-facet]");
  if (!nav) return;
  const links = nav.hasAttribute("data-facet-links");
  // links that aren't in place are just links: the page they go to is the
  // filtered list
  if (links && !nav.hasAttribute("data-in-place")) return;

  const noun = scope.dataset.facets ?? "items";
  const one = scope.dataset.facetsOne ?? noun.replace(/s$/, "");
  const count = (n: number) => `${n} ${n === 1 ? one : noun}`;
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
      if (label) label.textContent = count(n);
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

for (const scope of document.querySelectorAll<HTMLElement>("[data-facets]"))
  wireFacets(scope);
