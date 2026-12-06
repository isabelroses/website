import { glob } from "astro/loaders";
import { defineCollection } from "astro:content";
import { z } from "astro/zod";

const blog = z.object({
  title: z.string(),
  description: z.string(),
  date: z.coerce.date(),
  updated: z.coerce.date().optional(),
  // sequoia's coverImage, resolved against dist/blog (the generated og image)
  image: z.string().optional(),
  tags: z.array(z.string()),
  draft: z.boolean().default(false),
  archived: z.boolean().default(false),
  atUri: z.string(),
});

const blogCollection = defineCollection({
  loader: glob({
    base: "./src/content/blog",
    pattern: "**/*.md",
    generateId: ({ entry }) => entry.split("/").at(-1)!.replace(/\.md$/, ""),
  }),
  schema: blog,
});

// One yaml file and its photos per look.
const looksCollection = defineCollection({
  loader: glob({
    base: "./src/content/looks",
    pattern: "*.yaml",
    generateId: ({ entry }) => entry.replace(/\.yaml$/, ""),
  }),
  schema: ({ image }) =>
    z.object({
      theme: z.string().optional(),
      text: z.string().default(""),
      date: z.coerce.date(),
      url: z.url(),
      source: z.enum(["bluesky", "instagram"]),
      credits: z
        .array(z.object({ brand: z.string(), item: z.string().optional() }))
        .default([]),
      photos: z
        .array(z.object({ src: image(), alt: z.string().min(1) }))
        .min(1),
      // the colour story, written by `just palettes` from the first photo
      colours: z.array(z.string().regex(/^#[0-9a-f]{6}$/)).default([]),
    }),
});

export const collections = { blog: blogCollection, looks: looksCollection };
