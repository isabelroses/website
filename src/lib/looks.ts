import { getCollection, type CollectionEntry } from "astro:content";

export type Look = CollectionEntry<"looks">;

// newest look first
export const getLooks = async () =>
  (await getCollection("looks")).sort(
    (a, b) => b.data.date.getTime() - a.data.date.getTime(),
  );

export const lookPath = (look: Look) => `/collection/${look.id}`;

export const lookName = (look: Look) => look.data.theme ?? "untitled";

// the photos carry the same view-transition name in the collection and on
// the look's own page, so following a look grows them into place (and back)
export const lookPhotosStyle = (look: Look) =>
  `view-transition-name: look-${look.id}; view-transition-class: look-photos`;

// credits by garment: "ring: regal rose, drop dead"
export function creditGroups(look: Look) {
  const groups: { key: string; item?: string; brands: string[] }[] = [];
  for (const { brand, item } of look.data.credits ?? []) {
    const key = item?.trim().toLowerCase() ?? "";
    const group = groups.find((entry) => entry.key === key);
    if (group) group.brands.push(brand);
    else groups.push({ key, item: item?.trim(), brands: [brand] });
  }
  return groups;
}
