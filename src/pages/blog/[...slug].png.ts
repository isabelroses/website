import type { APIRoute, GetStaticPaths } from "astro";
import { ogResponse, postCard } from "@lib/og";
import { getNumberedPosts, type NumberedPost } from "@lib/posts";
import { postCardPath } from "@lib/routes";

// dist/blog/<slug>.png: the post's link preview, and sequoia's coverImage
export const getStaticPaths = (async () =>
  (await getNumberedPosts()).map((numbered) => ({
    params: postCardPath.params(numbered.post),
    props: { numbered },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ numbered: NumberedPost }> = ({
  props: { numbered },
}) => ogResponse(postCard(numbered));
