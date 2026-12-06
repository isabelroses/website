import * as v from "valibot";

export const STATUS_URL =
  "https://status.isabelroses.com/api/v1/endpoints/statuses";
export const STATUS_PAGE = "https://status.isabelroses.com";

const endpointSchema = v.object({
  name: v.string(),
  results: v.array(
    v.object({
      success: v.optional(v.boolean()),
      timestamp: v.optional(v.string()),
    }),
  ),
});

// gatus only lets the real site read it (docs/dotfiles-gatus-cors.md), so dev
// servers and previews skip the request instead of logging a cors error
export const shouldFetchStatus = (
  origin: string,
  site: string = import.meta.env.SITE,
) => origin === new URL(site).origin;

// gatus endpoint statuses -> up/down by endpoint name, from each one's latest
// result. anything unexpected gives no statuses rather than wrong ones
export function statusByName(json: unknown): Record<string, "up" | "down"> {
  if (!Array.isArray(json)) return {};
  const out: Record<string, "up" | "down"> = {};
  for (const value of json) {
    const endpoint = v.safeParse(endpointSchema, value);
    if (!endpoint.success) continue;
    const last = endpoint.output.results.at(-1);
    if (typeof last?.success === "boolean")
      out[endpoint.output.name] = last.success ? "up" : "down";
  }
  return out;
}

export function latestStatusAt(json: unknown): Date | null {
  if (!Array.isArray(json)) return null;
  let latest = Number.NEGATIVE_INFINITY;
  for (const value of json) {
    const endpoint = v.safeParse(endpointSchema, value);
    if (!endpoint.success) continue;
    const timestamp = endpoint.output.results.at(-1)?.timestamp;
    const time = timestamp ? Date.parse(timestamp) : Number.NaN;
    if (Number.isFinite(time)) latest = Math.max(latest, time);
  }
  return Number.isFinite(latest) ? new Date(latest) : null;
}

// shows a labelled dot for every service with a status; returns how many, so
// the page can fall back to the status-page link when it's none
export function applyStatus(
  root: ParentNode,
  states: Record<string, "up" | "down">,
): number {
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
  const summary = root.querySelector<HTMLElement>("[data-status-summary]");
  if (summary && shown > 0) {
    const unknown = dots.length - shown;
    summary.textContent = unknown
      ? `${up}/${dots.length} up · ${down} down · ${unknown} unknown`
      : down === 0
        ? `all ${up} services up`
        : `${up}/${shown} up · ${down} down`;
    summary.hidden = false;
  }
  return shown;
}
