import { setFilteredVisibility } from "@lib/filter-animation";

// one-facet filtering for server-rendered lists. markup, inside one
// [data-facets="<noun>"] scope:
//   - a FilterNav: [data-facet="<name>"] holding [data-facet-value] buttons
//   - [data-facet-item]s carrying data-<name> ("a|b" for several values)

function wireFacets(scope: HTMLElement) {
  const nav = scope.querySelector<HTMLElement>("[data-facet]");
  if (!nav) return;
  const noun = scope.dataset.facets ?? "items";
  const attribute = `data-${nav.dataset.facet}`;
  const items = [
    ...scope.querySelectorAll<HTMLElement>("[data-facet-item]"),
  ].map((element) => ({
    element,
    values: new Set(element.getAttribute(attribute)?.split("|")),
  }));
  const buttons = [
    ...nav.querySelectorAll<HTMLButtonElement>("[data-facet-value]"),
  ];
  const summary = scope.querySelector<HTMLElement>("[data-filter-summary]");

  for (const button of buttons) {
    button.addEventListener("click", () => {
      const selected = button.dataset.facetValue!;
      let visible = 0;
      for (const { element, values } of items) {
        const shown = selected === "all" || values.has(selected);
        setFilteredVisibility(element, shown);
        if (shown) visible++;
      }
      for (const other of buttons)
        other.setAttribute("aria-pressed", String(other === button));
      if (summary) {
        summary.hidden = selected === "all";
        summary.textContent = `showing ${visible} of ${items.length} ${noun}`;
      }
    });
  }
  nav.hidden = false;
}

for (const scope of document.querySelectorAll<HTMLElement>("[data-facets]"))
  wireFacets(scope);
