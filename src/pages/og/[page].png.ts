import type { APIRoute, GetStaticPaths } from "astro";
import { ogResponse, pageCard } from "@lib/og";
import { PAGES, type SitePage } from "@data/pages";
import { pageCardPath } from "@lib/routes";

// /og/<page key>.png: link previews for the top-level pages
export const getStaticPaths = (() =>
  Object.values(PAGES).map((page) => ({
    params: pageCardPath.params(page.key),
    props: { page },
  }))) satisfies GetStaticPaths;

export const GET: APIRoute<{ page: SitePage }> = ({ props: { page } }) =>
  ogResponse(pageCard(page));
