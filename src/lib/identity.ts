import type { SitePage } from "@data/pages";
import { season } from "@lib/season";

// how the site names and numbers things: the "no. N · …" kickers on pages
// and og cards, document titles, and the zero-padded numbers ("007")

export const ordinal = (n: number) => String(n).padStart(3, "0");

export function kicker(
  page: SitePage,
  { meta, date = new Date() }: { meta?: string; date?: Date } = {},
): string {
  const label =
    meta ?? (page.key === "home" ? `collection ${season(date)}` : page.title);
  return `${pageMark(page)} · ${label}`;
}

export const documentTitle = (page: SitePage, title?: string) =>
  page.key === "home" && !title ? "isabel" : `${title ?? page.title} · isabel`;

// how a page's place on the strip is written everywhere: "no. 2"
export const pageMark = (page: SitePage) => `no. ${page.num}`;
