import * as v from "valibot";
import { ATPROTO, LASTFM_PROFILE } from "@data/site";
import { ok } from "@lib/http";
import type { Release } from "@lib/covers";
import {
  albumKey,
  artistNames,
  collapse,
  displayTitle,
  firstArtist,
  playsUrl,
  songKey,
  type PlayRecord,
} from "@lib/plays";

// what the now-playing card and the recent list show, from one status and
// one play-list request per page

// remote json is checked before use; a malformed response counts as a failed
// one. valibot rather than zod: this runs in the browser on every page with
// the now-playing card, and tree-shakes to a kilobyte or two
const text = v.optional(v.string());
const playRecord = v.object({
  trackName: text,
  artists: v.optional(
    v.array(v.union([v.string(), v.object({ artistName: text })])),
  ),
  releaseName: text,
  releaseMbId: text,
  originUri: text,
  playedTime: text,
}) satisfies v.GenericSchema<PlayRecord>;
const statusRecord = v.object({
  value: v.optional(v.object({ item: v.optional(playRecord), expiry: text })),
});
const playList = v.object({
  records: v.array(v.object({ value: playRecord })),
});
export interface Track {
  title: string;
  artist: string;
  album: string;
  href: string;
  firstArtist: string;
  // what its cover is looked for by (lib/covers)
  release: Release;
  // when it was played, if the record says; tells re-scrobbles from replays
  playedAt?: number;
}

export type ListeningState = "live" | "last" | "idle" | "offline";

export interface Listening {
  state: ListeningState;
  track: Track | null;
  // the recent list's rows, newest first, without the track above and with
  // doubled scrobbles collapsed: back-to-back plays from one album share a row
  recent: Track[][];
  copy: { label: string; title: string; detail: string; href: string };
}

// rows in the recent list, and the tracks read to fill them: an album played
// through folds into one row
const RECENT_ROWS = 10;
const RECENT_TRACKS = RECENT_ROWS * 3;

const { did, pds } = ATPROTO;
const STATUS_URL = `${pds}/xrpc/com.atproto.repo.getRecord?repo=${did}&collection=fm.teal.actor.status&rkey=self`;

async function getJson<T>(
  url: string,
  schema: v.GenericSchema<unknown, T>,
): Promise<T> {
  return v.parse(schema, await (await ok(url)).json());
}

function toTrack(record: PlayRecord | undefined): Track | null {
  const title = record?.trackName;
  if (!record || !title) return null;
  const lead = firstArtist(record);
  return {
    title: displayTitle(title),
    artist: artistNames(record.artists) || "unknown artist",
    album: record.releaseName || title,
    href: record.originUri || LASTFM_PROFILE,
    firstArtist: lead,
    release: {
      mbid: record.releaseMbId,
      artist: lead,
      title,
      kind: "song",
    },
    ...(record.playedTime ? { playedAt: Date.parse(record.playedTime) } : {}),
  };
}

const trackKey = (t: Track) => songKey(t.title, t.firstArtist);

const FALLBACK_TITLE = "listening on last.fm";

function copyFor(state: ListeningState, track: Track | null) {
  if (track && (state === "live" || state === "last"))
    return {
      label: state === "live" ? "now playing" : "last played",
      title: track.title,
      detail: track.artist,
      href: track.href,
    };
  return {
    label: "not scrobbling",
    title: FALLBACK_TITLE,
    detail:
      state === "offline"
        ? "couldn't reach my pds"
        : "nothing playing right now",
    href: LASTFM_PROFILE,
  };
}

// the copy shown before (or without) javascript: true whatever the pds says,
// so it never claims "not scrobbling" while the real answer is on its way
export const placeholderCopy = {
  label: "listening",
  title: FALLBACK_TITLE,
  detail: "",
  href: LASTFM_PROFILE,
};

// the page's listening: the now-playing card's, and with `recent`, the
// recent list's rows too
export async function listening({
  recent = false,
  now = Date.now(),
}: { recent?: boolean; now?: number } = {}): Promise<Listening> {
  // every play tends to be scrobbled twice, so ask for enough to fill the
  // list after collapsing, plus the latest play itself
  const tracks = recent ? RECENT_TRACKS : 0;
  const limit = Math.min(tracks * 3 + 1, 100);
  const [status, plays] = await Promise.all([
    getJson(STATUS_URL, statusRecord).catch(() => null),
    getJson(playsUrl(pds, did, { limit }), playList).catch(() => null),
  ]);

  const item = status?.value?.item;
  const expiry = status?.value?.expiry;
  const live = !!item?.trackName && (!expiry || Date.parse(expiry) > now);
  const records = plays?.records ?? [];

  const track = live ? toTrack(item) : toTrack(records[0]?.value);
  const state: ListeningState = live
    ? "live"
    : track
      ? "last"
      : plays
        ? "idle"
        : "offline";

  const heard = collapse(
    records.flatMap((r) => toTrack(r.value) ?? []),
    trackKey,
    (t) => t.playedAt,
  );
  const shown = track ? trackKey(track) : "";
  const recentTracks = (
    heard[0] && trackKey(heard[0]) === shown ? heard.slice(1) : heard
  ).slice(0, tracks);

  return {
    state,
    track,
    recent: groupByAlbum(recentTracks, RECENT_ROWS),
    copy: copyFor(state, track),
  };
}

// back-to-back plays from one album as one row, at most `rows` rows
function groupByAlbum(tracks: Track[], rows: number): Track[][] {
  const key = (t: Track) => albumKey(t.album, t.firstArtist);
  const out: Track[][] = [];
  for (const track of tracks) {
    const last = out.at(-1);
    if (last && key(last[0]) === key(track)) last.push(track);
    else if (out.length < rows) out.push([track]);
    else break;
  }
  return out;
}
