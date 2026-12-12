// turns the dotfiles' fleet.toml and gatus endpoint list into the curated,
// allow-listed data the /fleet page shows. no imports: `just fleet` runs this
// under plain node

export interface GatusEndpoint {
  name: string;
  group: string;
  url: string;
}
export type Role = "server" | "desktop" | "laptop" | "iso";
export type Zone = "home" | "cloud" | "roaming" | "unmanaged" | "offline";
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

// never published: the media stack
const DENY = [
  "arr",
  "sonarr",
  "radarr",
  "prowlarr",
  "qbittorrent",
  "qui",
  "jellyfin",
];

// machines kept off the page entirely
const HIDDEN_MACHINES = ["isis"];

// descriptions that read better on the page than in fleet.toml
const DESCRIPTIONS: Record<string, string> = {
  tatsumaki: "A MacBook Air",
};

// the only services that may be published, by fleet.toml key, and how each
// reads on the page. a service needs an entry here to be published at all,
// so giving one a label publishes it: anything new stays off until it is
// added here on purpose
export const SERVICE_LABELS: Record<string, string> = {
  "isabelroses-website": "this website",
  forgejo: "forgejo git",
  atuin: "atuin sync",
  wakapi: "wakapi",
  vaultwarden: "vaultwarden",
  kanidm: "kanidm sso",
  immich: "immich photos",
  linkwarden: "linkwarden bookmarks",
  umami: "umami analytics",
  matrix: "matrix",
  tranquil: "tranquil pds",
  pds: "bluesky pds",
  mailserver: "mail",
  "nixpkgs-prs-bot": "nixpkgs prs bot",
  blahaj: "blahaj bot",
  snot: "tangled knot",
  quoteit: "quoteit quotes",
  gatus: "gatus checks",
  prometheus: "prometheus",
  loki: "loki",
  grafana: "grafana",
  "fluent-bit": "fluent bit logs",
  borgbackup: "borg backups",
  postgresql: "postgres",
  redis: "redis",
  nginx: "nginx",
  cloudflared: "cloudflare tunnel",
};

export const ALLOW = new Set(Object.keys(SERVICE_LABELS));

// gatus endpoint name -> the fleet.toml service that provides it
const ALIASES: Record<string, string> = {
  website: "isabelroses-website",
  "tranquil pds": "tranquil",
  analytics: "umami",
  bookmark: "linkwarden",
  knot: "snot",
  webmail: "mailserver",
  imap: "mailserver",
  smtp: "mailserver",
};

// a public service goes by its gatus name, and a machine's services by their
// fleet.toml keys; most are the same, the aliases above aren't. these are the
// only places the two are told apart

// the fleet.toml key behind a gatus endpoint
export const serviceKey = (gatusName: string) =>
  ALIASES[gatusName] ?? gatusName;

// how a machine's service reads on the page, by its fleet.toml key
export const keyLabel = (key: string) => SERVICE_LABELS[key] ?? key;

// the mail endpoints keep their own names: by key they'd all read "mail"
const MAIL = new Set(["webmail", "imap", "smtp"]);

// how a public service reads on the page, by its gatus name
export const serviceLabel = (gatusName: string) =>
  MAIL.has(gatusName) ? gatusName : keyLabel(serviceKey(gatusName));

// gatus checks the allow-list keeps off the page, so a new service that
// gatus watches doesn't go missing from /fleet without anyone noticing.
// the media stack is left out: it's hidden on purpose and stays quiet
export const unpublished = (endpoints: GatusEndpoint[]): string[] =>
  endpoints
    .map((e) => ({ name: e.name, key: serviceKey(e.name) }))
    .filter(({ key }) => !ALLOW.has(key) && !DENY.includes(key))
    .map(({ name, key }) => (name === key ? name : `${name} (${key})`));

// a nix line comment: a # outside a string, to the end of the line
function dropComment(line: string): string {
  let inString = false;
  for (let i = 0; i < line.length; i++) {
    if (line[i] === "\\" && inString) i++;
    else if (line[i] === '"') inString = !inString;
    else if (line[i] === "#" && !inString) return line.slice(0, i);
  }
  return line;
}

// reads the flat `{ name = "…"; group = "…"; url = "…"; }` list in gatus/me.nix.
// it's a pattern match, not a nix parser, so it refuses to guess: if any
// endpoint can't be read (nested sets, interpolation), the sync stops
export function parseGatus(nix: string): GatusEndpoint[] {
  const source = nix.split("\n").map(dropComment).join("\n");
  const field = (block: string, key: string) =>
    new RegExp(`(?:^|[\\s;{])${key}\\s*=\\s*"([^"$]*)"`).exec(block)?.[1];
  const endpoints = [...source.matchAll(/\{([^{}]*)\}/g)].flatMap(
    ([, block]) => {
      const name = field(block, "name");
      const group = field(block, "group");
      const url = field(block, "url");
      return name && group && url ? [{ name, group, url }] : [];
    },
  );
  const declared = (source.match(/(?:^|[\s;{])name\s*=/g) ?? []).length;
  if (endpoints.length !== declared)
    throw new Error(
      `gatus: read ${endpoints.length} of ${declared} endpoints; one is nested or interpolated`,
    );
  return endpoints;
}

type Host = Record<string, unknown>;

const table = (value: unknown): Host =>
  typeof value === "object" && value !== null ? (value as Host) : {};

const enabled = (value: unknown) =>
  value === true ||
  (typeof value === "object" &&
    value !== null &&
    (value as Host).enable === true);

function toMachine(name: string, host: Host): Machine {
  const profiles = table(host.profiles);
  const role: Role =
    host.class === "iso"
      ? "iso"
      : enabled(profiles.laptop)
        ? "laptop"
        : enabled(profiles.graphical) || enabled(profiles.workstation)
          ? "desktop"
          : "server";
  const zone: Zone =
    host.class === "iso"
      ? "offline" // an installer, not a running machine
      : host.class === "unmanaged"
        ? "unmanaged"
        : host.location === "home" || host.location === "roaming"
          ? host.location
          : "cloud";
  const services = Object.entries(table(host.services))
    .filter(([key, value]) => enabled(value) && ALLOW.has(key))
    .map(([key]) => key)
    .sort();
  const relayVia = table(host.relay).via;

  return {
    name,
    description: DESCRIPTIONS[name] ?? String(host.description ?? ""),
    role,
    zone,
    arch: host.arch === "aarch64" ? "aarch64" : "x86_64",
    os:
      host.class === "darwin"
        ? "darwin"
        : host.class === "unmanaged"
          ? "ubuntu"
          : "nixos",
    services,
    // a relay through a hidden machine would name it, so it goes unsaid
    ...(typeof relayVia === "string" && !HIDDEN_MACHINES.includes(relayVia)
      ? { relayVia }
      : {}),
  };
}

// the public origin of a health-check url; nothing for tcp/tls checks
const origin = (url: string) =>
  /^https?:\/\//.test(url) ? new URL(url).origin : undefined;

export function buildFleet(
  toml: Record<string, unknown>,
  endpoints: GatusEndpoint[],
): Fleet {
  const machines = Object.entries(toml)
    .filter(
      ([name, host]) =>
        typeof host === "object" &&
        host !== null &&
        !HIDDEN_MACHINES.includes(name),
    )
    .map(([name, host]) => toMachine(name, table(host)));

  const services = endpoints
    .filter((e) => ALLOW.has(serviceKey(e.name)))
    .map((e) => {
      const key = serviceKey(e.name);
      const host = machines.find((m) => m.services.includes(key))?.name;
      const url = origin(e.url);
      return {
        name: e.name,
        group: e.group,
        ...(url ? { url } : {}),
        ...(host ? { host } : {}),
      };
    });

  return { machines, services };
}

const IPV4 = /\b(?:\d{1,3}\.){3}\d{1,3}\b/;
// two or more hex groups joined by colons, with "::" or at least four colons
const looksLikeIpv6 = (s: string) =>
  (s.match(/[0-9a-f:]{6,}/gi) ?? []).some(
    (m) =>
      (m.match(/:/g) ?? []).length >= 2 &&
      (m.includes("::") || (m.match(/:/g) ?? []).length >= 4),
  );

export function assertSafe(fleet: Fleet): void {
  const strings: string[] = [];
  JSON.stringify(fleet, (_key, value) => {
    if (typeof value === "string") strings.push(value);
    return value;
  });
  const ip = strings.find((s) => IPV4.test(s) || looksLikeIpv6(s));
  if (ip) throw new Error(`refusing to publish an ip-shaped value: ${ip}`);
  const named = [
    ...fleet.services.map((s) => s.name),
    ...fleet.machines.flatMap((m) => m.services),
  ];
  const denied = named.find((n) => DENY.includes(n));
  if (denied)
    throw new Error(`refusing to publish a denied service: ${denied}`);
}
