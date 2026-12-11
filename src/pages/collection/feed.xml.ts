import type { APIRoute } from "astro";
import { Feed } from "feed";
import sanitizeHtml from "sanitize-html";

import { PAGES } from "@data/pages";
import { creditGroups, getLooks, lookName, lookPath } from "@lib/looks";

// the looks as their own atom feed, beside the writing one at /feed.xml:
// each entry is the first photo, the note and the credits
export const GET: APIRoute = async ({ site }) => {
  const looks = await getLooks();
  const siteUrl = site!.origin;
  const esc = (text: string) => sanitizeHtml(text, { allowedTags: [] });

  const feed = new Feed({
    title: "isabel · collection",
    description: PAGES.collection.description,
    id: `${siteUrl}${PAGES.collection.path}`,
    link: `${siteUrl}${PAGES.collection.path}`,
    language: "en",
    favicon: `${siteUrl}/favicon.svg`,
    copyright: "photos © isabel roses",
    feedLinks: { atom: `${siteUrl}/collection/feed.xml` },
    author: { name: "isabel roses" },
    updated: looks[0]?.data.date,
  });

  for (const look of looks) {
    const url = new URL(lookPath(look), site).href;
    const [photo] = look.data.photos;
    const credits = creditGroups(look)
      .map(({ item, brands }) =>
        esc([item, brands.join(", ")].filter(Boolean).join(": ")),
      )
      .map((line) => `<li>${line}</li>`)
      .join("");
    const content = [
      // esc leaves quotes alone, which text can keep but an attribute can't
      `<p><img src="${new URL(photo.src.src, site).href}" alt="${esc(photo.alt).replaceAll('"', "&quot;")}"></p>`,
      look.data.text && `<p>${esc(look.data.text)}</p>`,
      credits && `<ul>${credits}</ul>`,
    ]
      .filter(Boolean)
      .join("");

    feed.addItem({
      title: lookName(look),
      id: url,
      link: url,
      date: look.data.date,
      content,
    });
  }

  return new Response(feed.atom1(), {
    headers: { "Content-Type": "application/atom+xml; charset=utf-8" },
  });
};
