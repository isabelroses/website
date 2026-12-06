// how the update scripts read and write json. every weekly snapshot is
// src/data/<name>.json with `until` (when it was true) first, so pages can
// tell a stale one with `fresh()` from src/lib/snapshot.ts
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

// a file's parsed contents, or undefined when there's none yet
export async function readJson<T>(path: string | URL): Promise<T | undefined> {
  try {
    return JSON.parse(await readFile(path, "utf8")) as T;
  } catch {
    return undefined;
  }
}

// pretty for anything committed; `compact` for caches, which only machines read
export async function writeJson(
  path: string | URL,
  data: unknown,
  { compact = false } = {},
) {
  const file = path instanceof URL ? fileURLToPath(path) : path;
  await mkdir(dirname(file), { recursive: true });
  await writeFile(
    file,
    compact ? JSON.stringify(data) : `${JSON.stringify(data, null, 2)}\n`,
  );
}

const DATA = new URL("../../src/data/", import.meta.url);
const data = (name: string) => new URL(`${name}.json`, DATA);

export const readData = <T>(name: string) => readJson<T>(data(name));
export const writeData = (name: string, value: unknown) =>
  writeJson(data(name), value);

export const writeSnapshot = (
  name: string,
  value: object,
  until: Date = new Date(),
) => writeData(name, { until: until.toISOString(), ...value });

// github lifts its anonymous rate limit for a token; code search needs one
export const GITHUB_TOKEN = process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN;

// what a fetch kept going past (a repo, a friend, a service that didn't answer)
export const warn = (warnings: string[]) => {
  for (const w of warnings) console.warn(`warning: ${w}`);
};
