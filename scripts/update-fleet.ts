// refreshes src/data/fleet.json from the dotfiles repo: machines from
// systems/fleet.toml, public services from the gatus endpoint list. only
// allow-listed fields survive, and nothing ip-shaped is ever written.
import { parse } from "smol-toml";
import {
  assertSafe,
  buildFleet,
  parseGatus,
  unpublished,
} from "../src/lib/fleet.ts";
import { ok } from "../src/lib/http.ts";
import { warn, writeData } from "./lib/snapshot.ts";

const RAW = "https://raw.githubusercontent.com/isabelroses/dotfiles/HEAD";
const get = async (path: string) =>
  (await ok(`${RAW}/${path}`, { what: path })).text();

const endpoints = parseGatus(await get("modules/nixos/services/gatus/me.nix"));
const fleet = buildFleet(parse(await get("systems/fleet.toml")), endpoints);
assertSafe(fleet);

await writeData("fleet", fleet);
// checked by gatus but not on the page: give them a label in SERVICE_LABELS
// (src/lib/fleet.ts) to publish them
warn(unpublished(endpoints).map((name) => `not published: ${name}`));
console.log(
  `fleet: ${fleet.machines.length} machines, ${fleet.services.length} public services`,
);
