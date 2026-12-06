import { ALIASES } from "@lib/fleet";

// how fleet.toml's service keys read on the page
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

export const serviceLabel = (key: string) => SERVICE_LABELS[key] ?? key;

// gatus endpoint names in the services list: the same names as the machine
// rows, except the mail endpoints, which would all collapse to "mail"
const MAIL = new Set(["webmail", "imap", "smtp"]);
export const serviceRowLabel = (name: string) =>
  MAIL.has(name) ? name : serviceLabel(ALIASES[name] ?? name);
