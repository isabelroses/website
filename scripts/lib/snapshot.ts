// how the update scripts read and write json. every weekly snapshot is
// src/data/<name>.json with `until` (when it was true) first, so pages can
// tell a stale one: src/lib/snapshot.ts decides what each does once stale
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";
import type {
  DataFiles,
  Snapshot,
  Snapshots,
} from "../../src/lib/snapshot-kinds.ts";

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

// each file's name and shape come from src/lib/snapshot-kinds, which the
// site reads them back with
export const readData = <K extends keyof DataFiles>(name: K) =>
  readJson<DataFiles[K]>(data(name));
export const writeData = <K extends keyof DataFiles>(
  name: K,
  value: DataFiles[K],
) => writeJson(data(name), value);

export const readSnapshot = <K extends keyof Snapshots>(name: K) =>
  readJson<Snapshot<K>>(data(name));
export const writeSnapshot = <K extends keyof Snapshots>(
  name: K,
  value: Snapshots[K],
  until: Date = new Date(),
) => writeJson(data(name), { until: until.toISOString(), ...value });

// github lifts its anonymous rate limit for a token; code search needs one
export const GITHUB_TOKEN = process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN;

// what a fetch kept going past (a repo, a friend, a service that didn't answer)
export const warn = (warnings: string[]) => {
  for (const w of warnings) console.warn(`warning: ${w}`);
};
