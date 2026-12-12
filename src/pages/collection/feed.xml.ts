import type { APIRoute } from "astro";
import sanitizeHtml from "sanitize-html";

import { PAGES } from "@data/pages";
import { AUTHOR } from "@data/site";
import { atomFeed } from "@lib/feed";
import { creditGroups, getLooks, lookName } from "@lib/looks";
import { FEEDS, lookPath } from "@lib/routes";

// the looks as their own atom feed, beside the writing one at /feed.xml:
// each entry is the first photo, the note and the credits
export const GET: APIRoute = async ({ site }) => {
  const looks = await getLooks();
  const esc = (text: string) => sanitizeHtml(text, { allowedTags: [] });

  return atomFeed(
    site!,
    {
      title: "isabel · collection",
      description: PAGES.collection.description,
      link: PAGES.collection.path,
      path: FEEDS.looks,
      copyright: `photos © ${AUTHOR}`,
      updated: looks[0]?.data.date,
    },
    looks.map((look) => {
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
      return {
        title: lookName(look),
        id: url,
        link: url,
        date: look.data.date,
        content,
      };
    }),
  );
};
