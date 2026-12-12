// the byline on the feeds, the author meta and the structured data
export const AUTHOR = "isabel roses";

export const ATPROTO = {
  did: "did:plc:qxichs7jsycphrsmbujwqbfb",
  pds: "https://pds.isabelroses.com",
};

// the hours on /listening are counted in this zone
export const TIME_ZONE = "Europe/London";
export const LASTFM_PROFILE = "https://www.last.fm/user/isabelroses";
export const TEAL = "https://teal.fm/profile/isabelroses.com";
export const INSTAGRAM = "https://www.instagram.com/isabel.roses";
export const CV_PATH = "/isabel_roses_cv.pdf";
export const TITLE_LINE =
  "I make complex systems easier to work with, from Nix-powered infrastructure to small developer tools.";

export const JOBS_EMAIL = "jobs@isabelroses.com";
export const EMAIL = "isabel@isabelroses.com";

export interface Link {
  label: string;
  handle: string;
  href: string;
  icon: string;
}

// in order of where i'm most active; the hero and footer list them this way
export const LINKS: Link[] = [
  {
    label: "instagram",
    handle: "@isabel.roses",
    href: INSTAGRAM,
    icon: "fa7-brands:instagram",
  },
  {
    label: "email",
    handle: JOBS_EMAIL,
    href: `mailto:${JOBS_EMAIL}`,
    icon: "fa7-solid:envelope",
  },
  {
    label: "github",
    handle: "@isabelroses",
    href: "https://github.com/isabelroses",
    icon: "fa7-brands:github",
  },
  {
    label: "bluesky",
    handle: "@isabelroses.com",
    href: `https://bsky.app/profile/${ATPROTO.did}`,
    icon: "fa7-brands:bluesky",
  },
  {
    label: "twitter",
    handle: "@isabelrosesss",
    href: "https://x.com/isabelrosesss",
    icon: "fa7-brands:x-twitter",
  },
];
export const DOTFILES = "https://github.com/isabelroses/dotfiles";
