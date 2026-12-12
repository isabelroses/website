import type { APIRoute } from "astro";

import { atomFeed, feedHtml } from "@lib/feed";
import { PAGES } from "@data/pages";
import { getListedPosts, lastChanged } from "@lib/posts";
import { FEEDS, postPath } from "@lib/routes";

export const GET: APIRoute = async ({ site }) => {
  const posts = await getListedPosts();
  return atomFeed(
    site!,
    {
      title: "isabel",
      description: PAGES.blog.description,
      link: "/",
      path: FEEDS.posts,
      copyright: "content licensed under CC BY-NC-SA 4.0",
      updated: posts
        .map(lastChanged)
        .sort((a, b) => b.getTime() - a.getTime())[0],
    },
    posts.map((post) => {
      const postUrl = new URL(postPath(post), site).href;
      return {
        title: post.data.title,
        description: post.data.description,
        date: lastChanged(post),
        published: post.data.date,
        content: feedHtml(post.rendered?.html ?? "", postUrl),
        link: postUrl,
      };
    }),
  );
};
