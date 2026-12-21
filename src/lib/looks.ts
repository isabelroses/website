import { getCollection, type CollectionEntry } from "astro:content";
import { defineFacet } from "@lib/facet";
import { formatDate } from "@lib/format";
import { neighbours } from "@lib/neighbours";

export type Look = CollectionEntry<"looks">;

// newest look first
export const getLooks = async () =>
  (await getCollection("looks")).sort(
    (a, b) => b.data.date.getTime() - a.data.date.getTime(),
  );

// each look's page, with the looks either side of it
export const getLookRoutes = async () =>
  (await getLooks()).map((look, index, looks) => ({
    look,
    ...neighbours(looks, index),
  }));

// a look goes by its theme; one without is named for its day, so two untitled
// looks never share a name (in the feed, the card draw, a tab)
export const lookName = (look: Look) =>
  look.data.theme ?? `untitled, ${formatDate(look.data.date)}`;

// how a look is described to search engines and link previews
export const lookDescription = (look: Look) =>
  `${lookName(look)}: a look from isabel's collection, ${formatDate(look.data.date, "long")}.`;

// the collection filters by the brands each look credits
export const BRANDS = defineFacet("look-brands", (look: Look) =>
  look.data.credits.map((c) => c.brand),
);

// the photos carry the same view-transition name in the collection and on
// the look's own page, so following a look grows them into place (and back)
export const lookPhotosStyle = (look: Look) =>
  `view-transition-name: look-${look.id}; view-transition-class: look-photos`;

// credits by garment: "ring: regal rose, drop dead"
export function creditGroups(look: Look) {
  const groups: { key: string; item?: string; brands: string[] }[] = [];
  for (const { brand, item } of look.data.credits) {
    const key = item?.trim().toLowerCase() ?? "";
    const group = groups.find((entry) => entry.key === key);
    if (group) group.brands.push(brand);
    else groups.push({ key, item: item?.trim(), brands: [brand] });
  }
  return groups;
}
