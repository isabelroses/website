import type { AlbumStats, ArtistStats, TrackStats } from "@lib/listening-stats";

// one file per year in src/data/wrapped, written by `just wrapped`
export interface Wrapped {
  year: number;
  // the first play counted: teal arrived partway through 2025
  from: string;
  until: string;
  complete: boolean;
  totals: { plays: number; artists: number; albums: number };
  hours: number[];
  months: number[];
  artists: ArtistStats[];
  tracks: TrackStats[];
  albums: AlbumStats[];
}

const files = import.meta.glob<Wrapped>("../data/wrapped/*.json", {
  eager: true,
  import: "default",
});

// newest year first
export const WRAPPED: Wrapped[] = Object.values(files).sort(
  (a, b) => b.year - a.year,
);
