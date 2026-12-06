import { PAGES, type SitePage } from "@data/pages";

export const navPages = (): SitePage[] =>
  Object.values(PAGES)
    .filter((p) => p.key !== "notFound")
    .sort((a, b) => a.num - b.num);

// the strip's groups, each in number order: the tech pages, then the
// personal ones
export const stripGroups = (): SitePage[][] =>
  (["tech", "personal"] as const).map((group) =>
    navPages().filter((p) => p.strip === group),
  );
