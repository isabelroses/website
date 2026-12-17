// cover art for a play or a record: where to look, and in what order. the
// now-playing card and the recent list try it in the browser, the weekly
// scripts once ahead of time. only relative imports: the scripts run this
// under plain node
import * as v from "valibot";
import { ok } from "./http.ts";
import { baseTitle, norm, releaseMbid } from "./plays.ts";

// what a cover is looked for by: the musicbrainz release when the play names
// one, and the artist and title for a search. a song is searched as a song,
// so a single finds its own art
export interface Release {
  mbid?: string;
  artist: string;
  title: string;
  kind: "song" | "album";
}

// the sizes asked for: itunes has each, the archive's smallest is 250, so a
// 100 thumb comes from it at 250
export type CoverSize = 100 | 250 | 500;

const archiveUrl = (mbid: string, size: CoverSize) =>
  `https://coverartarchive.org/release/${releaseMbid(mbid)}/front-${Math.max(size, 250)}`;

const itunesSearch = v.object({
  results: v.optional(
    v.array(
      v.object({
        artistName: v.optional(v.string()),
        artworkUrl100: v.optional(v.string()),
      }),
    ),
  ),
});

// keyless, for releases musicbrainz doesn't know. only the same artist's art
// is trusted, so another band's cover never turns up
async function itunesUrl(
  { artist, title, kind }: Release,
  size: CoverSize,
): Promise<string | undefined> {
  if (!artist) return undefined;
  const term = encodeURIComponent(`${artist} ${baseTitle(title)}`);
  const res = await ok(
    `https://itunes.apple.com/search?media=music&entity=${kind}&limit=10&term=${term}`,
  );
  const { results = [] } = v.parse(itunesSearch, await res.json());
  const hit = results.find(
    (r) => r.artistName && norm(r.artistName) === norm(artist),
  );
  return hit?.artworkUrl100?.replace(
    /100x100bb\.\w+$/,
    `${size}x${size}bb.webp`,
  );
}

// where a cover might be, best first: the archive's, then itunes'. each is
// only asked for when the one before has failed, so a release the archive has
// never costs an itunes search
function coverSources(release: Release, size: CoverSize) {
  return [
    ...(release.mbid ? [async () => archiveUrl(release.mbid!, size)] : []),
    () => itunesUrl(release, size),
  ];
}

// the next place to try, or undefined once there's nowhere left
async function nextSource(sources: (() => Promise<string | undefined>)[]) {
  for (let source = sources.shift(); source; source = sources.shift()) {
    const url = await source().catch(() => undefined);
    if (url) return url;
  }
  return undefined;
}

// in the browser: put the first cover that loads into `img`, moving on when
// one fails to load. `none` runs once there's nowhere left to look
export function showCover(
  img: HTMLImageElement,
  release: Release,
  size: CoverSize,
  none?: () => void,
) {
  const sources = coverSources(release, size);
  const next = async () => {
    const url = await nextSource(sources);
    if (url) img.src = url;
    else {
      img.onerror = null;
      none?.();
    }
  };
  img.onerror = () => void next();
  void next();
}

// ahead of time: the first cover that's really there, checked so a page
// built from it never shows a broken one
export async function findCover(
  release: Release,
  size: CoverSize,
): Promise<string | undefined> {
  const sources = coverSources(release, size);
  for (
    let url = await nextSource(sources);
    url;
    url = await nextSource(sources)
  ) {
    const there = await fetch(url, { method: "HEAD" })
      .then((res) => res.ok)
      .catch(() => false);
    if (there) return url;
  }
  return undefined;
}
