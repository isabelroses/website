import type { ImageMetadata } from "astro";
import { imageMap } from "@cometpisces/tarot-kit-images";

// the 1909 rider–waite–smith art for each card (@cometpisces/tarot-kit-images),
// keyed by the same slugs as data/tarot and data/minor-arcana. build time
// only: the readings' words are in lib/usual-reading

// every card's art, gathered at build time so astro can resize it. the pngs
// are the wikimedia commons scans of the 1909 deck (Cups03.jpg and so on,
// checked by eye against them), cropped, so the public domain caption holds
const ART_DIR = "/node_modules/@cometpisces/tarot-kit-images/images/";
const art = import.meta.glob<{ default: ImageMetadata }>(
  "/node_modules/@cometpisces/tarot-kit-images/images/*.png",
  { eager: true },
);

export function cardArt(slug: string): ImageMetadata {
  const file = imageMap[slug];
  const image = file && art[ART_DIR + file]?.default;
  if (!image) throw new Error(`tarot-kit-images has no art for "${slug}"`);
  return image;
}
