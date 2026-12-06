// fails the build when dist is missing something people or tools rely on:
// post pages, the og images sequoia publishes as cover images, tag pages,
// legacy redirects, page cards and the feed. it also fails on an internal
// link to a page that wasn't built, and on a link with a stray space before
// its closing punctuation ("all work ."). runs under plain node after astro
// build.
import { existsSync } from "node:fs";
import { access, readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { postMeta } from "../src/lib/frontmatter.ts";
import {
  brokenLinks,
  expectedOutputs,
  strayLinkSpaces,
} from "../src/lib/outputs.ts";
import { PAGES } from "../src/data/pages.ts";
import { REDIRECTS } from "../src/data/redirects.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const contentDir = `${root}src/content/blog`;

const posts = [];
for (const file of await readdir(contentDir)) {
  if (!file.endsWith(".md")) continue;
  const meta = postMeta(
    file.replace(/\.md$/, ""),
    await readFile(`${contentDir}/${file}`, "utf8"),
  );
  if (!meta.draft) posts.push(meta);
}

const expected = expectedOutputs({
  posts,
  redirects: Object.keys(REDIRECTS),
  pages: Object.keys(PAGES),
});

const missing: string[] = [];
for (const path of expected) {
  await access(`${root}dist/${path}`).catch(() => missing.push(path));
}

if (missing.length > 0) {
  console.error(`dist is missing ${missing.length} file(s):`);
  for (const path of missing) console.error(`  ${path}`);
  process.exit(1);
}
const pages = (await readdir(`${root}dist`, { recursive: true })).filter(
  (path) => path.endsWith(".html"),
);
const problems: string[] = [];
for (const page of pages) {
  const html = await readFile(join(root, "dist", page), "utf8");
  for (const href of brokenLinks(html, (path) =>
    existsSync(join(root, "dist", path)),
  ))
    problems.push(`${page}: links to ${href}, which wasn't built`);
  for (const text of strayLinkSpaces(html))
    problems.push(`${page}: a space before the punctuation after "${text}"`);
}
if (problems.length > 0) {
  console.error(`dist has ${problems.length} problem(s):`);
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}

console.log(
  `dist check: all ${expected.length} expected files present; ${pages.length} pages, links and spacing fine`,
);
