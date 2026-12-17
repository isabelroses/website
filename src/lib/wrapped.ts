import type { ListeningSummary } from "@lib/listening-stats";

// one file per year in src/data/wrapped, written by `just wrapped`: a year's
// listening summary, plus what only a year has. read through lib/snapshot
export interface Wrapped extends ListeningSummary {
  year: number;
  // the first play counted: teal arrived partway through 2025
  from: string;
  until: string;
  complete: boolean;
  // plays in each local month, january first
  months: number[];
}
