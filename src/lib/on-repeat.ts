import snapshot from "@data/on-repeat.json";
import { fresh } from "@lib/snapshot";
import {
  type AlbumStats,
  type ArtistStats,
  type Rhythm,
  type TrackStats,
} from "@lib/listening-stats";

// the weekly snapshot from `just listening`: the last 30 days of plays, each
// counted once even when the scrobbler sent it twice. every view of it goes
// through here, so they all agree on when it's too old to show

export const TEAL = "https://teal.fm/profile/isabelroses.com";

export interface OnRepeat {
  days: number;
  until: string;
  artists: ArtistStats[];
  tracks: TrackStats[];
  albums: AlbumStats[];
  rhythm?: Rhythm;
}

// null once the weekly job has stopped: an old snapshot isn't passed off as
// "the past 30 days"
export function onRepeat(now = new Date()): OnRepeat | null {
  const data = snapshot as Partial<OnRepeat> & Pick<OnRepeat, "days" | "until">;
  if (!fresh(data, now)) return null;
  return {
    days: data.days,
    until: data.until,
    artists: data.artists ?? [],
    tracks: data.tracks ?? [],
    albums: data.albums ?? [],
    ...(data.rhythm ? { rhythm: data.rhythm } : {}),
  };
}

// the hour with the most plays, and the one with the fewest
export function peaks(hours: number[]) {
  const busiest = hours.indexOf(Math.max(...hours));
  const quietest = hours.indexOf(Math.min(...hours));
  return { busiest, quietest };
}

export const hourLabel = (hour: number) =>
  `${String(hour).padStart(2, "0")}:00`;
