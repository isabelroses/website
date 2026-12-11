import { ALIASES, SERVICE_LABELS } from "@lib/fleet";

const serviceLabel = (key: string) => SERVICE_LABELS[key] ?? key;

// gatus endpoint names in the services list: the same names as the machine
// rows, except the mail endpoints, which would all collapse to "mail"
const MAIL = new Set(["webmail", "imap", "smtp"]);
export const serviceRowLabel = (name: string) =>
  MAIL.has(name) ? name : serviceLabel(ALIASES[name] ?? name);
