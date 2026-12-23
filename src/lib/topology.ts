import type { Machine, Role, Service, Zone } from "@lib/fleet";
import { counted } from "@lib/format";

// geometry for the /fleet drawing: the tailnet as an orbit. the hub sits in
// the middle, every machine (but the installer iso) on the ring with a spoke
// in to it, its name outside. zones are arcs just inside the ring, and a
// relay bows in between the two machines. round it all is the internet, with
// a ray in to each machine it reaches. square, so it fits a phone and a
// desktop both

export interface Node {
  name: string;
  role: Role;
  zone: Zone;
  x: number;
  y: number;
  // where its name sits, and which way it reads from there
  label: { x: number; y: number; anchor: "start" | "middle" | "end" };
  // the name sits above the point (top of the ring) rather than beside it
  above: boolean;
}

export interface Layout {
  width: number;
  height: number;
  hub: { x: number; y: number };
  r: number;
  nodes: Node[];
  zones: { zone: Zone; arc: string; label: { x: number; y: number } }[];
  links: { from: string; to: string; kind: "tailnet" | "relay" | "public" }[];
  // the public internet, a ring round everything
  internet: number;
}

const ORDER: Zone[] = ["home", "cloud", "roaming", "unmanaged", "offline"];
const R = 120; // the ring
const LABEL_GAP = 12; // between a point and its name
const ZONE_R = R - 20; // the zone arcs
const ZONE_LABEL_R = R - 34;
const ZONE_GAP = 0.6; // the space between zones, in machines' worth
// the internet's ring, far enough out to clear the names round the tailnet
const INTERNET_R = 206;
const MARGIN = 6;

const at = (r: number, angle: number, c: { x: number; y: number }) => ({
  x: c.x + r * Math.cos(angle),
  y: c.y + r * Math.sin(angle),
});

// an svg arc along a circle round c, clockwise from a to b
const arc = (r: number, a: number, b: number, c: { x: number; y: number }) => {
  const p = at(r, a, c);
  const q = at(r, b, c);
  const large = b - a > Math.PI ? 1 : 0;
  return `M ${p.x} ${p.y} A ${r} ${r} 0 ${large} 1 ${q.x} ${q.y}`;
};

export function layoutTopology(
  machines: Machine[],
  services: Service[],
): Layout {
  const groups = ORDER.map((zone) => ({
    zone,
    members: machines.filter((m) => m.zone === zone),
  })).filter((g) => g.members.length > 0);

  const width = 2 * (INTERNET_R + MARGIN);
  const height = width;
  const hub = { x: width / 2, y: height / 2 };

  // going clockwise from the top, a step a machine and a gap after each zone
  const units = machines.length + ZONE_GAP * groups.length;
  const step = (2 * Math.PI) / Math.max(units, 1);
  let angle = -Math.PI / 2 + (ZONE_GAP * step) / 2;

  const nodes: Node[] = [];
  const zones: Layout["zones"] = [];
  for (const { zone, members } of groups) {
    const first = angle;
    for (const m of members) {
      const point = at(R, angle, hub);
      const label = at(R + LABEL_GAP, angle, hub);
      const cos = Math.cos(angle);
      const above = Math.abs(cos) < 0.35 && Math.sin(angle) < 0;
      nodes.push({
        name: m.name,
        role: m.role,
        zone: m.zone,
        ...point,
        label: {
          ...label,
          anchor: cos > 0.35 ? "start" : cos < -0.35 ? "end" : "middle",
        },
        above,
      });
      angle += step;
    }
    const last = angle - step;
    // the arc reaches half a step past its first and last machines
    zones.push({
      zone,
      arc: arc(ZONE_R, first - step / 3, last + step / 3, hub),
      label: at(ZONE_LABEL_R, (first + last) / 2, hub),
    });
    angle += ZONE_GAP * step;
  }

  const names = new Set(machines.map((m) => m.name));
  const links: Layout["links"] = [
    ...machines
      .filter((m) => m.role !== "iso")
      .map((m) => ({ from: m.name, to: "tailnet", kind: "tailnet" as const })),
    ...machines
      .filter((m) => m.relayVia && names.has(m.relayVia))
      .map((m) => ({ from: m.name, to: m.relayVia!, kind: "relay" as const })),
    ...facing(machines, services).map((name) => ({
      from: name,
      to: "internet",
      kind: "public" as const,
    })),
  ];

  return {
    width,
    height,
    hub,
    r: R,
    nodes,
    zones,
    links,
    internet: INTERNET_R,
  };
}

// the machines the internet reaches: each one hosting a public service, or,
// for one that's relayed, the machine carrying its traffic
function facing(machines: Machine[], services: Service[]): string[] {
  const entry = (host: string) =>
    machines.find((m) => m.name === host)?.relayVia ?? host;
  return [...new Set(services.flatMap((s) => (s.host ? [entry(s.host)] : [])))];
}

export function topologyLabel(
  machines: Machine[],
  services: Service[],
): string {
  const onTailnet = machines.filter((m) => m.role !== "iso");
  const public_ = facing(machines, services);
  return [
    `${counted(onTailnet.length, "machine")} on one tailnet: ${onTailnet
      .map((m) => `${m.name} (${m.role}, ${m.zone})`)
      .join(", ")}.`,
    ...machines
      .filter((m) => m.relayVia)
      .map((m) => `${m.name} is relayed through ${m.relayVia}.`),
    ...(public_.length > 0
      ? [`the internet reaches the fleet through ${public_.join(" and ")}.`]
      : []),
    ...machines
      .filter((m) => m.role === "iso")
      .map((m) => `${m.name} is an installer iso, not on the tailnet.`),
  ].join(" ");
}

// a spoke from the hub out to a machine, stopping short of both
export function spokePath(layout: Layout, name: string): string {
  const n = layout.nodes.find((node) => node.name === name)!;
  const { hub } = layout;
  const d = Math.hypot(n.x - hub.x, n.y - hub.y);
  const ux = (n.x - hub.x) / d;
  const uy = (n.y - hub.y) / d;
  return `M ${hub.x + ux * 18} ${hub.y + uy * 18} L ${n.x - ux * 7} ${n.y - uy * 7}`;
}

// a ray from a machine out to the internet's ring, along the radius it sits
// on. it passes behind the machine's name, which is knocked out of it
export function rayPath(layout: Layout, name: string): string {
  const n = layout.nodes.find((node) => node.name === name)!;
  const { hub } = layout;
  const d = Math.hypot(n.x - hub.x, n.y - hub.y);
  const ux = (n.x - hub.x) / d;
  const uy = (n.y - hub.y) / d;
  const r = layout.internet;
  return `M ${n.x + ux * 7} ${n.y + uy * 7} L ${hub.x + ux * r} ${hub.y + uy * r}`;
}

// svg path for a relay link: a curve between the two points that bows in
// toward the hub, so it stays off the names outside the ring
export function relayPath(layout: Layout, from: string, to: string): string {
  const a = layout.nodes.find((n) => n.name === from)!;
  const b = layout.nodes.find((n) => n.name === to)!;
  const { hub } = layout;
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const cx = hub.x + (mx - hub.x) * 0.45;
  const cy = hub.y + (my - hub.y) * 0.45;
  return `M ${a.x} ${a.y} Q ${cx} ${cy}, ${b.x} ${b.y}`;
}
