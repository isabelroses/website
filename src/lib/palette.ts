import sharp from "sharp";

// a look's colour story: the few colours its photo is mostly made of, read at
// build time. the middle of the frame (where the outfit is) counts double, so
// a bedroom wall doesn't outvote the clothes

const SIZE = 48;
// colours closer than this (0–441, straight-line rgb) are one colour
const DISTINCT = 48;

const hex = (rgb: number[]) =>
  `#${rgb.map((c) => c.toString(16).padStart(2, "0")).join("")}`;

export async function palette(
  input: string | Buffer,
  count: number,
): Promise<string[]> {
  const { data, info } = await sharp(input)
    .resize(SIZE, SIZE, { fit: "cover" })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  // 4 bits a channel: 4096 bins, each keeping the sum of its pixels
  const bins = new Map<number, { weight: number; sum: number[] }>();
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * 3;
      const rgb = [data[i], data[i + 1], data[i + 2]];
      const middle =
        Math.abs(x - info.width / 2) < info.width / 4 &&
        Math.abs(y - info.height / 2) < info.height * 0.4;
      const weight = middle ? 2 : 1;
      const key = (rgb[0] >> 4) * 256 + (rgb[1] >> 4) * 16 + (rgb[2] >> 4);
      const bin = bins.get(key) ?? { weight: 0, sum: [0, 0, 0] };
      bin.weight += weight;
      for (let c = 0; c < 3; c++) bin.sum[c] += rgb[c] * weight;
      bins.set(key, bin);
    }
  }

  const picked: number[][] = [];
  for (const bin of [...bins.values()].sort((a, b) => b.weight - a.weight)) {
    const rgb = bin.sum.map((s) => Math.round(s / bin.weight));
    const near = picked.some(
      (p) => Math.hypot(p[0] - rgb[0], p[1] - rgb[1], p[2] - rgb[2]) < DISTINCT,
    );
    if (!near) picked.push(rgb);
    if (picked.length === count) break;
  }
  return picked.map(hex);
}
