import * as v from "valibot";
import { ATPROTO, LASTFM_PROFILE } from "@data/site";
import { ok, type Fetch } from "@lib/http";
import {
  artistNames,
  baseTitle,
  collapse,
  coverUrl,
  displayTitle,
  norm,
  playsUrl,
  songKey,
  type PlayRecord,
} from "@lib/listening-stats";

// everything the now-playing card and the recent list show, resolved from
// one status request and one play-list request per page. the longer view
// ("on repeat") is a weekly snapshot: see scripts/update-listening.ts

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
const itunesSearch = v.object({
  results: v.optional(
    v.array(v.object({ artistName: v.string(), artworkUrl100: text })),
  ),
});

export interface Track {
  title: string;
  artist: string;
  album: string;
  href: string;
  coverArt: string;
  firstArtist: string;
  // musicbrainz release, for a small cover in the recent list
  mbid?: string;
  // when it was played, if the record says; tells re-scrobbles from replays
  playedAt?: number;
}

export type ListeningState = "live" | "last" | "idle" | "offline";

export interface Listening {
  state: ListeningState;
  track: Track | null;
  // newest first, without the track above, doubled scrobbles collapsed
  recent: Track[];
  copy: { label: string; title: string; detail: string; href: string };
}

const { did, pds } = ATPROTO;
const STATUS_URL = `${pds}/xrpc/com.atproto.repo.getRecord?repo=${did}&collection=fm.teal.actor.status&rkey=self`;

async function getJson<T>(
  fetchFn: Fetch,
  url: string,
  schema: v.GenericSchema<unknown, T>,
): Promise<T> {
  return v.parse(schema, await (await ok(fetchFn, url)).json());
}

const coverArt = (releaseMbId?: string) =>
  releaseMbId ? coverUrl(releaseMbId, 500) : "";

function toTrack(record: PlayRecord | undefined): Track | null {
  const title = record?.trackName;
  if (!record || !title) return null;
  return {
    title: displayTitle(title),
    artist: artistNames(record.artists) || "unknown artist",
    album: record.releaseName || title,
    href: record.originUri || LASTFM_PROFILE,
    coverArt: coverArt(record.releaseMbId),
    firstArtist: artistNames(record.artists?.slice(0, 1)),
    ...(record.releaseMbId
      ? { mbid: record.releaseMbId.replace(/^mbid:/, "") }
      : {}),
    ...(record.playedTime ? { playedAt: Date.parse(record.playedTime) } : {}),
  };
}

const trackKey = (t: Track) => songKey(t.title, t.firstArtist);

const FALLBACK_TITLE = "listening on last.fm →";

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

export async function listening(
  fetchFn: Fetch,
  { recent = 0, now = Date.now() }: { recent?: number; now?: number } = {},
): Promise<Listening> {
  // every play tends to be scrobbled twice, so ask for enough to fill
  // `recent` after collapsing, plus the latest play itself
  const limit = Math.min(Math.max(recent * 3 + 1, 1), 100);
  const [status, plays] = await Promise.all([
    getJson(fetchFn, STATUS_URL, statusRecord).catch(() => null),
    getJson(fetchFn, playsUrl(pds, did, { limit }), playList).catch(() => null),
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
  ).slice(0, recent);

  return { state, track, recent: recentTracks, copy: copyFor(state, track) };
}

// keyless fallback for tracks musicbrainz couldn't match; only trust
// results from the same artist so we never show someone else's cover
export async function itunesArt(fetchFn: Fetch, track: Track, size = 500) {
  if (!track.firstArtist) return "";
  const term = encodeURIComponent(
    `${track.firstArtist} ${baseTitle(track.title)}`,
  );
  const data = await getJson(
    fetchFn,
    `https://itunes.apple.com/search?media=music&entity=song&limit=10&term=${term}`,
    itunesSearch,
  ).catch(() => null);
  const hit = data?.results?.find(
    (r) => norm(r.artistName) === norm(track.firstArtist),
  );
  return (
    hit?.artworkUrl100?.replace(/100x100bb\.\w+$/, `${size}x${size}bb.webp`) ??
    ""
  );
}

// back-to-back plays from one album, as rows for the recent list: an album
// played through is one row, not six near-identical ones. at most `rows`
export function groupByAlbum(tracks: Track[], rows: number): Track[][] {
  const key = (t: Track) => `${norm(t.firstArtist)}|${norm(t.album)}`;
  const out: Track[][] = [];
  for (const track of tracks) {
    const last = out.at(-1);
    if (last && key(last[0]) === key(track)) last.push(track);
    else if (out.length < rows) out.push([track]);
    else break;
  }
  return out;
}
