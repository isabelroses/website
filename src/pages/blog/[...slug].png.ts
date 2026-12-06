import type { APIRoute, GetStaticPaths } from "astro";
import { renderOg } from "@lib/og";
import { getPosts, type Post } from "@lib/posts";
import { PAGES } from "@data/pages";
import { kicker } from "@lib/identity";

// dist/blog/<slug>.png: the post's link preview, and sequoia's coverImage
export const getStaticPaths = (async () =>
  (await getPosts()).map((post) => ({
    params: { slug: post.id },
    props: { post },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ post: Post }> = async ({ props: { post } }) =>
  new Response(
    new Uint8Array(
      await renderOg({
        kicker: kicker(PAGES.blog),
        title: post.data.title,
        subtitle: post.data.description,
      }),
    ),
    { headers: { "Content-Type": "image/png" } },
  );
