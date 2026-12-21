import type { Machine, Role, Zone } from "@lib/fleet";
import { counted } from "@lib/format";

// geometry for the /fleet drawing: machines grouped into zones, a tailnet
// hub everything (but the installer iso) hangs off, and relay links

export interface Layout {
  width: number;
  height: number;
  hub: { x: number; y: number };
  zones: { zone: Zone; x: number; y: number; w: number; h: number }[];
  nodes: { name: string; role: Role; zone: Zone; x: number; y: number }[]; // node centre
  links: { from: string; to: string; kind: "tailnet" | "relay" }[];
  trunks: Layout["zones"]; // the zones the hub joins
}

export const NODE = { w: 124, h: 40 };
const ORDER: Zone[] = ["home", "cloud", "roaming", "unmanaged", "offline"];
const PAD = 14; // inside a zone, around its nodes
const LABEL = 22; // room for the zone label
const GAP = 14; // between nodes, and between zones
const HUB_Y = 28;
const ZONES_TOP = 76;

export function layoutTopology(
  machines: Machine[],
  shape: "wide" | "tall",
): Layout {
  const groups = ORDER.map((zone) => ({
    zone,
    members: machines.filter((m) => m.zone === zone),
  })).filter((g) => g.members.length > 0);

  const zones: Layout["zones"] = [];
  const nodes: Layout["nodes"] = [];
  // wide: zones are columns, one node per row. tall: zones are bands, two
  // nodes per row, so it fits a phone
  const perRow = shape === "wide" ? 1 : 2;
  const zoneW = perRow * NODE.w + (perRow - 1) * GAP + 2 * PAD;
  let cursor = 0;

  for (const { zone, members } of groups) {
    const rows = Math.ceil(members.length / perRow);
    const h = LABEL + rows * NODE.h + (rows - 1) * GAP + 2 * PAD;
    const x = shape === "wide" ? cursor : 0;
    const y = shape === "wide" ? ZONES_TOP : ZONES_TOP + cursor;
    zones.push({ zone, x, y, w: zoneW, h });
    members.forEach((m, i) => {
      const col = i % perRow;
      const row = Math.floor(i / perRow);
      nodes.push({
        name: m.name,
        role: m.role,
        zone: m.zone,
        x: x + PAD + col * (NODE.w + GAP) + NODE.w / 2,
        y: y + LABEL + PAD + row * (NODE.h + GAP) + NODE.h / 2,
      });
    });
    cursor += (shape === "wide" ? zoneW : h) + GAP;
  }

  const width = shape === "wide" ? Math.max(cursor - GAP, NODE.w) : zoneW;
  const height =
    shape === "wide"
      ? ZONES_TOP + Math.max(0, ...zones.map((z) => z.h))
      : ZONES_TOP + Math.max(cursor - GAP, 0);

  const names = new Set(machines.map((m) => m.name));
  const links: Layout["links"] = [
    ...machines
      .filter((m) => m.role !== "iso")
      .map((m) => ({ from: m.name, to: "tailnet", kind: "tailnet" as const })),
    ...machines
      .filter((m) => m.relayVia && names.has(m.relayVia))
      .map((m) => ({ from: m.name, to: m.relayVia!, kind: "relay" as const })),
  ];

  const joinedZones = new Set(
    machines.filter((m) => m.role !== "iso").map((m) => m.zone),
  );

  return {
    width,
    height,
    hub: { x: width / 2, y: HUB_Y },
    zones,
    nodes,
    links,
    trunks: zones.filter((z) => joinedZones.has(z.zone)),
  };
}

export function topologyLabel(machines: Machine[]): string {
  const onTailnet = machines.filter((m) => m.role !== "iso");
  return [
    `${counted(onTailnet.length, "machine")} on one tailnet: ${onTailnet
      .map((m) => `${m.name} (${m.role}, ${m.zone})`)
      .join(", ")}.`,
    ...machines
      .filter((m) => m.relayVia)
      .map((m) => `${m.name} is relayed through ${m.relayVia}.`),
    ...machines
      .filter((m) => m.role === "iso")
      .map((m) => `${m.name} is an installer iso, not on the tailnet.`),
  ].join(" ");
}

// svg path for a relay link: it leaves and enters the boxes on the facing
// edges along whichever axis has the bigger gap, so it never crosses over
// the machines in between
export function relayPath(layout: Layout, from: string, to: string): string {
  const a = layout.nodes.find((n) => n.name === from)!;
  const b = layout.nodes.find((n) => n.name === to)!;
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const sideways = Math.abs(dx) - NODE.w > Math.abs(dy) - NODE.h;

  if (sideways) {
    const s = Math.sign(dx);
    const x1 = a.x + (s * NODE.w) / 2;
    const x2 = b.x - (s * NODE.w) / 2;
    const mid = (x1 + x2) / 2;
    return `M ${x1} ${a.y} C ${mid} ${a.y}, ${mid} ${b.y}, ${x2} ${b.y}`;
  }
  const s = Math.sign(dy);
  const y1 = a.y + (s * NODE.h) / 2;
  const y2 = b.y - (s * NODE.h) / 2;
  const mid = (y1 + y2) / 2;
  return `M ${a.x} ${y1} C ${a.x} ${mid}, ${b.x} ${mid}, ${b.x} ${y2}`;
}
