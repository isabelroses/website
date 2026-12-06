# /fleet: the stuff i host

## Intent

A page on the machines and services in Isabel's dotfiles. Two readers:

- people weighing her skills: they should understand the infrastructure
  work and be impressed by it
- friends and the nix crowd: they should be intrigued and want to poke
  around the repo

## Goals

- Show at a glance that this is a real fleet run from one flake: how
  many machines, how many services, how they connect.
- A topology drawing at the top that does the "wow".
- Lists below it, in the site's existing row style.
- Live up/down dots for public services, when the browser can read
  gatus.

## Non-goals and anti-goals

- **Never published:** IPs (public or tailnet), wake-on-lan interfaces,
  hardware serials, anything from `secrets/`.
- **The media stack stays off:** arr, sonarr, radarr, prowlarr, qbittorrent.
  _Builder's call:_ jellyfin is the front of that stack, so it's left off
  too (Isabel: say if you want it shown).
- Not a dump of `fleet.toml`. It's a curated view, built from an
  allow-list.
- No new client dependencies. The drawing is static SVG.

## Approaches

**Data source.**

- **Chosen:** a `just fleet` script (like `just stars`) that fetches
  `systems/fleet.toml` and the gatus endpoint list from the dotfiles repo.
  It keeps an allow-list of fields and services, and writes
  `src/data/fleet.json`, which is committed and reviewable in diffs.
- **Rejected:** dotfiles as a flake input read at build time. The repos
  would depend on each other, and local dev would need the path.
- **Rejected:** hand-written data, which drifts.

**Drawing.**

- **Chosen:** an SVG generated at build time from `fleet.json`, in the
  site's line style and theme tokens.
- **Rejected:** Mermaid, which is a big client library and looks generic.

## Design

Page `/fleet`, label no. **7**, title "fleet", description "the
machines and services i run from one nix flake".

1. **Header kicker:** "no. 7 · 8 machines". Intro line:
   "everything below runs from one flake:" with a link to
   github.com/isabelroses/dotfiles.
2. **Topology SVG:**
   - every machine is a node (name plus a short role), grouped by where
     it lives: home, cloud, roaming, unmanaged
   - lines show the tailnet, plus freyja's relay through minerva (behind
     home NAT)
   - uses `currentColor` and theme tokens, so it works in both modes
   - at phone width it stacks vertically (same data, different layout)
3. **`001 machines`:** a Row per machine: name, description, then a muted
   line with class/arch/location and the services it runs. The aside
   shows the role (server, desktop, laptop, iso).
4. **`002 services`:** the public services as Rows, grouped (identity,
   comms, data, tools, monitoring). Each links to its URL; the aside shows
   which machine runs it and a status dot.
5. **`003 how it's built`:** short rows: `fleet.toml` as one source of
   truth, sops secrets, gatus checks, prometheus/loki/grafana,
   borgbackup, aarch64 builds on skadi.

**Live status** (progressive):

- The page script fetches
  `https://status.isabelroses.com/api/v1/endpoints/statuses` and sets
  each service's dot to up or down from its latest result.
- If the request fails (including no CORS header), the dots stay hidden
  and a line links to the status page.
- **Needs a dotfiles change:** gatus has to send
  `Access-Control-Allow-Origin: https://isabelroses.com` on `/api/`. A
  snippet will be handed to Isabel; this repo doesn't touch the dotfiles.

**Safety test:** a test fails if any string in `fleet.json` looks like an
IPv4/IPv6 address, or if any denied service name appears.

## Left to the builder

- Which group each service goes in, the role labels, the SVG layout
  geometry, and the wording of the "how it's built" rows (kept factual;
  no claims the dotfiles don't back up).
- Adding `fleet` to the weekly stars workflow is optional.
