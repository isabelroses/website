import { defineConfig, fontProviders } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { REDIRECTS } from "./src/data/redirects";
import { atelierDark, atelierLight } from "./src/data/code-themes";
import tailwindcss from "@tailwindcss/vite";
import expressiveCode from "satteri-expressive-code";
import umami from "@yeskunall/astro-umami";
import icon from "astro-icon";
import compress from "astro-compress";
import { satteri, satteriHeadingIdsPlugin } from "@astrojs/markdown-satteri";
import { readingTime } from "@xsynaptic/satteri-reading-time";
import satteriExternalLinks from "satteri-external-links";
import { satteriHeadingLink } from "satteri-heading-link";
import sirv from "sirv";

// https://astro.build/config
export default defineConfig({
  site: "https://isabelroses.com",

  trailingSlash: "never",

  build: { format: "file" },

  compressHTML: true,

  prefetch: { prefetchAll: true, defaultStrategy: "hover" },

  fonts: [
    {
      provider: fontProviders.local(),
      name: "Bodoni Moda",
      cssVariable: "--font-serif",
      fallbacks: ["Didot", "Bodoni 72", "serif"],
      options: {
        variants: [
          {
            src: [
              "./node_modules/@fontsource/bodoni-moda/files/bodoni-moda-latin-400-italic.woff2",
            ],
            weight: 400,
            style: "italic",
          },
        ],
      },
    },
    {
      provider: fontProviders.local(),
      name: "IBM Plex Mono",
      cssVariable: "--font-mono",
      fallbacks: ["ui-monospace", "monospace"],
      options: {
        variants: [
          {
            src: [
              "./node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2",
            ],
            weight: 400,
            style: "normal",
          },
          {
            src: [
              "./node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-700-normal.woff2",
            ],
            weight: 700,
            style: "normal",
          },
        ],
      },
    },
  ],

  integrations: [
    sitemap(),
    icon(),
    umami({
      endpointUrl: "https://analytics.isabelroses.com/script.js",
      id: "be210218-aad1-4b3a-a6a3-366952e22d8e",
    }),
    // kept for png/html/svg; vite already minifies css and js
    compress({ CSS: false, JavaScript: false }),
  ],

  redirects: REDIRECTS,

  // faster markdown processing
  markdown: {
    // let expressive-code own code blocks instead of satteri's built-in shiki,
    // which would otherwise highlight them first and leave EC nothing to do
    syntaxHighlight: false,
    processor: satteri({
      mdastPlugins: [readingTime({ countCodeBlocks: true })],
      hastPlugins: [
        () => satteriHeadingIdsPlugin(),
        satteriHeadingLink({
          levels: [2, 3, 4],
          accessibleName: (info) => `link to "${info.text}"`,
        }),
        satteriExternalLinks({
          target: "_blank",
          rel: ["noopener", "noreferrer"],
        }),
        expressiveCode({
          // light first: the dark one applies via prefers-color-scheme, and
          // [data-theme] (set by the toggle) overrides either way
          themes: [atelierLight, atelierDark],
          themeCssSelector: (theme) => `[data-theme="${theme.type}"]`,
          // plain editor frames: no fake terminal window dots. long lines
          // wrap (keeping their indent) rather than scroll out of a narrow
          // column with nothing to say they go on
          defaultProps: { frame: "code", wrap: true, preserveIndent: true },
          styleOverrides: {
            borderRadius: "0",
            borderColor: "var(--color-rule)",
            // the page's own ground, faintly inked like inline code, rather
            // than the theme's beige paper
            codeBackground:
              "color-mix(in srgb, var(--color-fg) 4%, var(--color-bg))",
            // a step under the 15px body, not two (the default 0.85rem)
            codeFontSize: "0.9rem",
            codeFontFamily: "var(--font-mono)",
            uiFontFamily: "var(--font-mono)",
            frames: {
              shadowColor: "transparent",
              // a titled block's filename tab is part of the block, on a bar
              // of plain page
              editorTabBarBackground: "var(--color-bg)",
              editorTabBarBorderBottomColor: "var(--color-rule)",
              editorActiveTabBackground:
                "color-mix(in srgb, var(--color-fg) 4%, var(--color-bg))",
              editorActiveTabForeground: "var(--color-fg)",
              editorActiveTabBorderColor: "transparent",
              editorActiveTabIndicatorTopColor: "var(--color-fg)",
              editorActiveTabIndicatorBottomColor: "transparent",
              inlineButtonBackground: "var(--color-rule)",
              inlineButtonForeground: "var(--color-fg)",
              inlineButtonBorder: "transparent",
              tooltipSuccessBackground: "var(--color-fg)",
              tooltipSuccessForeground: "var(--color-bg)",
            },
          },
        }),
      ],
    }),
  },

  vite: {
    plugins: [
      tailwindcss(),
      {
        // pagefind's index is only written to dist/ by `pnpm run build`; serve
        // it from there so search works under `astro dev` (build first)
        name: "dev-pagefind",
        apply: "serve",
        configureServer(server) {
          // dev: true re-reads the folder, so a rebuild shows without a restart
          server.middlewares.use(
            "/pagefind",
            sirv("dist/pagefind", { dev: true }),
          );
        },
      },
    ],

    // resvg (og images) ships a native binary that vite mustn't bundle
    // https://github.com/thx/resvg-js/issues/175#issuecomment-1577291297
    ssr: { external: ["@resvg/resvg-js"] },
    optimizeDeps: { exclude: ["@resvg/resvg-js"] },
    build: { rollupOptions: { external: ["@resvg/resvg-js"] } },
  },
});
