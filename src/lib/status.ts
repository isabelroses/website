import * as v from "valibot";
import { counted } from "@lib/format";
import { GATUS } from "@lib/uptime";

// live status on /fleet, from gatus: a dot beside each service, a summary
// line, and when gatus last checked. the markup it fills:
//   - [data-status="<gatus name>"] dots, hidden until they have a state
//   - [data-status-summary], [data-status-checked] holding a
//     [data-status-checked-at] <time>, each hidden until filled
//   - [data-status-fallback], shown instead when there's no live status

const STATUS_URL = `${GATUS}/endpoints/statuses`;
// past this, gatus is taken to be down rather than slow
const TIMEOUT_MS = 5000;

type State = "up" | "down";

const statuses = v.array(
  v.object({
    name: v.string(),
    results: v.array(
      v.object({
        success: v.optional(v.boolean()),
        timestamp: v.optional(v.string()),
      }),
    ),
  }),
);

// each endpoint's latest result: up or down by name, and when the newest was
// checked. an endpoint that doesn't parse is skipped, so a change on gatus'
// side gives fewer statuses rather than wrong ones
function readStatuses(json: unknown) {
  const states: Record<string, State> = {};
  let checked = Number.NEGATIVE_INFINITY;
  for (const value of Array.isArray(json) ? json : []) {
    const endpoint = v.safeParse(statuses.item, value);
    if (!endpoint.success) continue;
    const last = endpoint.output.results.at(-1);
    if (typeof last?.success === "boolean")
      states[endpoint.output.name] = last.success ? "up" : "down";
    const time = last?.timestamp ? Date.parse(last.timestamp) : Number.NaN;
    if (Number.isFinite(time)) checked = Math.max(checked, time);
  }
  return {
    states,
    checkedAt: Number.isFinite(checked) ? new Date(checked) : null,
  };
}

// gatus only lets the real site read it (docs/dotfiles-gatus-cors.md), so dev
// servers and previews skip the request instead of logging a cors error
const onRealSite = (origin: string) =>
  origin === new URL(import.meta.env.SITE).origin;

// gatus' statuses, or null when it isn't asked, fails or hangs
const fetchStatuses = (origin: string) =>
  onRealSite(origin)
    ? fetch(STATUS_URL, { signal: AbortSignal.timeout(TIMEOUT_MS) })
        .then((res) => (res.ok ? res.json() : null))
        .catch(() => null)
    : Promise.resolve(null);

// in the browser: ask gatus, then fill the markup above or show the fallback
export async function showStatus(root: ParentNode, origin: string) {
  const { states, checkedAt } = readStatuses(await fetchStatuses(origin));
  if (fillDots(root, states) === 0) {
    root.querySelector("[data-status-fallback]")?.removeAttribute("hidden");
    return;
  }
  const time = root.querySelector<HTMLTimeElement>("[data-status-checked-at]");
  if (checkedAt && time) {
    time.dateTime = checkedAt.toISOString();
    time.textContent = new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(checkedAt);
    time.closest("[data-status-checked]")?.removeAttribute("hidden");
  }
}

// one state for a machine from those of the public services it hosts
// (undefined where gatus had nothing for one). undefined leaves its ring off
export function machineState(
  services: (State | undefined)[],
): State | undefined {
  // strict: one service down is the machine down. a service gatus said
  // nothing about doesn't count either way
  if (services.includes("down")) return "down";
  return services.includes("up") ? "up" : undefined;
}

// each machine's ring in the drawing, from the dots of the services it hosts
// (a dot's data-host); a machine hosting none public gets no ring
function fillMachines(root: ParentNode, dots: Iterable<HTMLElement>) {
  const byHost = new Map<string, (State | undefined)[]>();
  for (const dot of dots) {
    const host = dot.dataset.host;
    if (!host) continue;
    const state = dot.dataset.state as State | undefined;
    byHost.set(host, [...(byHost.get(host) ?? []), state]);
  }
  for (const [host, states] of byHost) {
    const state = machineState(states);
    if (!state) continue;
    for (const ring of root.querySelectorAll<SVGElement>(
      `[data-machine-status="${CSS.escape(host)}"]`,
    )) {
      ring.dataset.state = state;
      const title = document.createElementNS(ring.namespaceURI, "title");
      title.textContent = `${host}: ${state}`;
      ring.replaceChildren(title);
    }
  }
}

// a labelled dot for every service with a state, and the summary line;
// returns how many dots it showed
function fillDots(root: ParentNode, states: Record<string, State>): number {
  let shown = 0;
  let up = 0;
  let down = 0;
  const dots = root.querySelectorAll<HTMLElement>("[data-status]");
  for (const dot of dots) {
    const state = states[dot.dataset.status ?? ""];
    if (!state) continue;
    dot.dataset.state = state;
    dot.setAttribute("aria-label", state);
    dot.title = state;
    dot.hidden = false;
    shown++;
    if (state === "up") up++;
    else down++;
  }
  fillMachines(root, dots);
  const summary = root.querySelector<HTMLElement>("[data-status-summary]");
  if (summary && shown > 0) {
    const unknown = dots.length - shown;
    summary.textContent = unknown
      ? `${up}/${dots.length} up · ${down} down · ${unknown} unknown`
      : down === 0
        ? `all ${counted(up, "service")} up`
        : `${up}/${shown} up · ${down} down`;
    summary.hidden = false;
  }
  return shown;
}
