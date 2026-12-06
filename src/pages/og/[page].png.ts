import type { APIRoute, GetStaticPaths } from "astro";
import { renderOg } from "@lib/og";
import { PAGES, type SitePage } from "@data/pages";
import { TITLE_LINE } from "@data/site";
import { kicker } from "@lib/identity";

// /og/<page key>.png: link previews for the top-level pages
export const getStaticPaths = (() =>
  Object.values(PAGES).map((page) => ({
    params: { page: page.key },
    props: { page },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ page: SitePage }> = async ({ props: { page } }) =>
  new Response(
    new Uint8Array(
      await renderOg({
        kicker: kicker(page),
        title: page.title,
        subtitle: page.key === "home" ? TITLE_LINE : page.description,
      }),
    ),
    { headers: { "Content-Type": "image/png" } },
  );
