import type { APIRoute, GetStaticPaths } from "astro";
import { ogResponse, postCard } from "@lib/og";
import { getPosts, type Post } from "@lib/posts";

// dist/blog/<slug>.png: the post's link preview, and sequoia's coverImage
export const getStaticPaths = (async () =>
  (await getPosts()).map((post) => ({
    params: { slug: post.id },
    props: { post },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ post: Post }> = ({ props: { post } }) =>
  ogResponse(postCard(post));
