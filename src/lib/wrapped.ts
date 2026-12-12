import type { ListeningSummary } from "@lib/listening-stats";

// one file per year in src/data/wrapped, written by `just wrapped`: a year's
// listening summary, plus what only a year has
export interface Wrapped extends ListeningSummary {
  year: number;
  // the first play counted: teal arrived partway through 2025
  from: string;
  until: string;
  complete: boolean;
  // plays in each local month, january first
  months: number[];
}

const files = import.meta.glob<Wrapped>("../data/wrapped/*.json", {
  eager: true,
  import: "default",
});

// newest year first
export const WRAPPED: Wrapped[] = Object.values(files).sort(
  (a, b) => b.year - a.year,
);
