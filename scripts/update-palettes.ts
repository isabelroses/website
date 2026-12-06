// writes each look's colour story into its yaml: the five colours its first
// photo is mostly made of. the weekly job runs it (`just refresh`), so a new
// look gets its colours by the next monday; `just palettes` does it now. a
// file is only rewritten when its colours change
import { readdir, readFile, writeFile } from "node:fs/promises";
import { parseDocument } from "yaml";
import { palette } from "../src/lib/palette.ts";

const dir = new URL("../src/content/looks/", import.meta.url);

for (const file of (await readdir(dir)).filter((f) => f.endsWith(".yaml"))) {
  const url = new URL(file, dir);
  const doc = parseDocument(await readFile(url, "utf8"));
  const photo = doc.getIn(["photos", 0, "src"]) as string | undefined;
  if (!photo) continue;
  const colours = await palette(new URL(photo, url).pathname, 5);
  // only rewrite a file whose colours actually changed
  if (JSON.stringify(doc.toJS().colours) !== JSON.stringify(colours)) {
    doc.set("colours", doc.createNode(colours, { flow: true }));
    await writeFile(url, doc.toString({ lineWidth: 0 }));
  }
  console.log(`${file}: ${colours.join(" ")}`);
}
