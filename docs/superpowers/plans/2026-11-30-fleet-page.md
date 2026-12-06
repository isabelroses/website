# /fleet Page Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A `/fleet` page (no. 7) showing Isabel's machines and public services from her dotfiles: a topology SVG on top, row lists below, and live status dots.

**Architecture:**

- `just fleet` fetches `systems/fleet.toml` and `modules/nixos/services/gatus/me.nix` from the dotfiles repo.
- A pure module turns them into an allow-listed `src/data/fleet.json`, which is committed.
- The page renders that JSON. A topology layout module computes SVG geometry at build time.
- A small status module maps the gatus API response to up/down, applied client-side when the browser can read gatus.

**Tech Stack:** Astro, vitest, `smol-toml` (new devDependency, used only by the sync script).

**Spec:** `docs/superpowers/specs/2026-11-30-fleet-page-design.md`

## Global Constraints

- **Nothing IP-shaped is ever published:** no IPv4/IPv6, no `tailnetIp`, `ipv4`, `wakeOnLan`, `device`, `monitors`, or `system` fields.
- **Denied services, never shown anywhere:** `arr`, `sonarr`, `radarr`, `prowlarr`, `qbittorrent`, `qui`, `jellyfin`.
- **Runs under plain node:** `src/lib/fleet.ts` and `scripts/update-fleet.ts` use relative imports with `.ts` extensions, no aliases.
- **Status source:** `https://status.isabelroses.com/api/v1/endpoints/statuses`. Failure means no dots plus a link to `https://status.isabelroses.com`.
- **Visuals:** the SVG uses `currentColor` and theme tokens and adds no client JS. Rows use `Row`; numbers use `ordinal`.
- **Page registry:** key `fleet`, num `7`, path `/fleet`, title `fleet`, description `the machines and services i run from one nix flake`.

## Review Focus

1. **A new field or machine appears in `fleet.toml`** (a new class, no location). The build still succeeds with sensible defaults; unknown fields are dropped. Test in Task 1.
2. **An IP slips into a description string.** The sync throws before writing. Test in Task 1 (`assertSafe`).
3. **The gatus API is unreachable, returns non-JSON, or sends no CORS header.** The page shows no dots and the status-page link. Test in Task 3 (`statusByName` on garbage returns `{}`).
4. **A relay names a host that isn't in the fleet.** The link is skipped, not drawn to nowhere. Test in Task 2.
5. **A phone-width visitor.** The topology switches to a vertical layout with no sideways scroll. Verified in Task 3's browser check.

---

### Task 1: Fleet data (sync + allow-list)

**Files:**

- Create: `src/lib/fleet.ts`, `src/lib/fleet.test.ts`, `scripts/update-fleet.ts`, `src/data/fleet.json`
- Modify: `package.json` (devDep `smol-toml`), `pnpm-lock.yaml`, `nix/package.nix` (hash, regenerate with `--rebuild`), `justfile` (`fleet: node scripts/update-fleet.ts`)

**Interfaces:**

- Produces:
  ```ts
  export interface GatusEndpoint {
    name: string;
    group: string;
    url: string;
  }
  export type Role = "server" | "desktop" | "laptop" | "iso";
  export type Zone = "home" | "cloud" | "roaming" | "unmanaged";
  export interface Machine {
    name: string;
    description: string;
    role: Role;
    zone: Zone;
    arch: "x86_64" | "aarch64";
    os: "nixos" | "darwin" | "ubuntu";
    services: string[];
    relayVia?: string;
  }
  export interface Service {
    name: string;
    group: string;
    url?: string;
    host?: string;
  }
  export interface Fleet {
    machines: Machine[];
    services: Service[];
  }
  export const DENY: string[];
  export function parseGatus(nix: string): GatusEndpoint[];
  export function buildFleet(
    toml: Record<string, any>,
    endpoints: GatusEndpoint[],
  ): Fleet;
  export function assertSafe(fleet: Fleet): void; // throws on ip-shaped strings or denied names
  ```
- Rules buildFleet pins:
  - `role`: class iso → iso; profiles.laptop → laptop; profiles.graphical or workstation → desktop; else server.
  - `zone`: class unmanaged → unmanaged; location home/roaming → as given; else cloud.
  - `os`: class darwin → darwin; unmanaged → ubuntu; else nixos.
  - `services`: the keys of `[host.services]` whose value is `true` or has `enable = true`, minus DENY, minus infra-only keys (`server`, `headless`, `upcloud`, `hetzner`, `graphical`, `workstation`, `laptop`, `gaming`), sorted.
  - `services[].host`: the machine whose services include the gatus name or its alias. `ALIASES = { website: "isabelroses-website", "tranquil pds": "tranquil", analytics: "umami", bookmark: "linkwarden", webmail: "mailserver", imap: "mailserver", smtp: "mailserver" }`.
  - `services[].url`: the http(s) origin of the gatus url (health paths stripped); undefined for tcp/tls.

- [ ] **Step 1: Write failing tests** in `src/lib/fleet.test.ts`, with small inline fixtures:
  - `parseGatus` on two `{ name = "forgejo"; group = "dev"; url = "https://git.isabelroses.com"; }` blocks returns both, in order.
  - `buildFleet`:
    - minerva (`description`, services `forgejo.enable = true`, `nginx = { enable = true }`, `server.enable = true`) becomes `{ role: "server", zone: "cloud", os: "nixos", arch: "x86_64", services: ["forgejo","nginx"] }`
    - freyja with `location = "home"`, `relay = { via = "minerva" }` and `arr.enable = true` has zone home, relayVia minerva, and no arr
    - tatsumaki with `class = "darwin"`, `location = "roaming"`, `arch = "aarch64"` is a laptop if `profiles.laptop.enable`
    - lilith with `class = "iso"` is role iso
    - amity with `class = "unmanaged"` is zone unmanaged, os ubuntu
  - Review Focus 1: a host with an unknown field `foo = 1` and no location builds, and the output has no `foo`.
  - Services: "tranquil pds" with url `https://pds.isabelroses.com/xrpc/_health` gives `{ url: "https://pds.isabelroses.com", host: "skadi" }`; "imap" with `tcp://mail…:993` has no url; "jellyfin" is absent.
  - Review Focus 2: `assertSafe` throws for a description containing `100.64.1.2` and for a service named `sonarr`, and passes a clean fleet.
- [ ] **Step 2: Run `pnpm test`.** Expected: FAIL, module missing.
- [ ] **Step 3: Implement `src/lib/fleet.ts`** to the interface. `parseGatus` uses a regex over `{ … }` blocks, reading the `name`/`group`/`url` string assignments.
- [ ] **Step 4: Run `pnpm test`.** Expected: PASS.
- [ ] **Step 5: Write the sync script.** `scripts/update-fleet.ts` fetches both raw files from `https://raw.githubusercontent.com/isabelroses/dotfiles/HEAD/…`, parses the TOML with `smol-toml`, then runs `buildFleet` and `assertSafe` and writes pretty JSON to `src/data/fleet.json`. Run `just fleet`. Expected: the JSON has 8 machines, and `grep -E '[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+' src/data/fleet.json` prints nothing.
- [ ] **Step 6: Update the nix hash**, then commit `feat: fleet data synced from dotfiles`.

### Task 2: Topology layout

**Files:**

- Create: `src/lib/topology.ts`, `src/lib/topology.test.ts`, `src/components/Topology.astro`

**Interfaces:**

- Consumes: `Machine`, `Zone` (Task 1).
- Produces:

  ```ts
  export interface Layout {
    width: number;
    height: number;
    zones: { zone: Zone; x: number; y: number; w: number; h: number }[];
    nodes: { name: string; role: Role; x: number; y: number }[]; // node centre
    links: { from: string; to: string; kind: "tailnet" | "relay" }[];
  }
  export function layoutTopology(
    machines: Machine[],
    shape: "wide" | "tall",
  ): Layout;
  ```
  - Zone order is home, cloud, roaming, unmanaged; empty zones are omitted.
  - "wide" puts the zones side by side; "tall" stacks them.
  - The tailnet links every non-iso machine to a central "tailnet" hub node (role server). A relay adds a `relay` link `from` → `relayVia`.
  - The iso node has no links ("installs new machines").

- [ ] **Step 1: Write failing tests:**
  - every machine has exactly one node
  - every node lies inside its zone's rect
  - the `tall` layout's width is at most 360
  - freyja has a relay link to minerva
  - Review Focus 4: a relay to `ghost` (not a machine) produces no link
  - lilith has no links
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement** the simple grid geometry: zone columns or rows, nodes evenly spaced within each zone.
- [ ] **Step 4: Run them.** Expected: PASS.
- [ ] **Step 5: Build `Topology.astro`.** It renders both layouts: `wide` as `hidden sm:block` and `tall` as `sm:hidden`.
  - zones: dashed `rect`s with care-style labels
  - nodes: small boxes with the name (serif italic) and role (mono)
  - links: `stroke="currentColor"` at 0.4 opacity for tailnet, dashed for relay
  - set `role="img"` with an `aria-label` that summarises the fleet
- [ ] **Step 6: Commit** `feat: fleet topology layout`.

### Task 3: The page, status dots, nav

**Files:**

- Create: `src/lib/status.ts`, `src/lib/status.test.ts`, `src/data/fleet-notes.ts`, `src/pages/fleet.astro`, `docs/dotfiles-gatus-cors.md`
- Modify: `src/data/pages.ts` (add `fleet`), `src/lib/label.test.ts` (nav includes fleet), `src/pages/index.astro` (fleet in "elsewhere")

**Interfaces:**

- Consumes: `Fleet` from `@data/fleet.json`; `Topology`; `Row`, `SectionHead`, `PageHeader`.
- Produces: `export function statusByName(json: unknown): Record<string, "up" | "down">`. It takes each endpoint's last result (`results.at(-1).success`) by `name`, and returns `{}` for anything that isn't the expected array.

- [ ] **Step 1: Write failing tests:**
  - `statusByName`: last result success → up, last result failure → down, no results → absent
  - Review Focus 3: `statusByName("nope")` and `statusByName({})` return `{}`
  - the nav test expects `[…, "friends", "fleet"]`
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement** `status.ts`, and add `fleet` to `pages.ts` (values from Global Constraints).
- [ ] **Step 4: Build the page.**
  - **Header:** kicker meta `${machines.length} machines`. Intro: "everything below runs from one flake:" plus a link to `https://github.com/isabelroses/dotfiles`.
  - **Topology** below the header.
  - **`001 machines`:** a Row per machine. Main text is the name plus description. The muted line is `os · arch · zone`, then services joined by `, `. The aside is the role.
  - **`002 services`:** grouped by gatus group, a Row per service. It links to the url when there is one. The aside is the host plus `<span data-status={name} hidden>` (dot).
  - **`003 how it's built`:** Rows from `src/data/fleet-notes.ts` (`{ title, detail }[]`), factual items only:
    - fleet.toml as one source of truth
    - sops-nix secrets
    - gatus health checks
    - prometheus + loki + grafana
    - borgbackup
    - aarch64 builds on skadi
  - **Script:** fetch the status URL, run `statusByName`, unhide the matching dots and set `data-state`. On any failure, show the `<p data-status-fallback>` link.
- [ ] **Step 5: Run `pnpm test`.** Expected: PASS.
- [ ] **Step 6: Write the dotfiles doc.** `docs/dotfiles-gatus-cors.md` holds the nginx `locations."/api/"` snippet adding `Access-Control-Allow-Origin "https://isabelroses.com"` for the status vhost.
- [ ] **Step 7: Verify.**
  - Run `just build` (the dist check now expects `og/fleet.png`).
  - Browser check at 375px and 1280px: no horizontal scroll, the tall topology on phones and the wide one on desktop.
  - The dots stay hidden and the fallback link shows, because gatus has no CORS header yet.
  - `grep -E '[0-9]+\.[0-9]+\.[0-9]+\.[0-9]+' dist/fleet.html` prints nothing.
- [ ] **Step 8: Run the full check.** `nix flake check -L` passes. Commit `feat: fleet page`.
