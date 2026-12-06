export interface Friend {
  name: string;
  link: string;
  image: string;
}

export interface Webring {
  name: string;
  href: string;
  prev: string;
  next: string;
}

export const FRIENDS: Friend[] = [
  { name: "gen", link: "https://genshibe.ca", image: "gen.png" },
  { name: "alyxia", link: "https://alyxia.dev", image: "alyxia.png" },
  { name: "chloe", link: "https://sapphic.moe", image: "chloe.png" },
  { name: "nax", link: "https://nax.dev", image: "nax.gif" },
  { name: "kaya", link: "https://tired.moe", image: "kaya.gif" },
  { name: "april", link: "https://aprl.pet", image: "april.png" },
  { name: "rooot", link: "https://rooot.gay", image: "rooot.gif" },
  { name: "autumn", link: "https://autumn.town", image: "autumn.webp" },
  { name: "maeve", link: "https://les.bi", image: "maeve.png" },
  { name: "basil", link: "https://basil.cafe", image: "basil.gif" },
  {
    name: "arimelody",
    link: "https://arimelody.space",
    image: "arimelody.gif",
  },
  { name: "ezri", link: "https://ezri.pet", image: "ezri.png" },
  { name: "abigail", link: "https://abigail.sh", image: "abigail.png" },
  { name: "notnite", link: "https://notnite.com", image: "notnite.png" },
  { name: "sketch", link: "https://sketchni.uk", image: "sketch.png" },
  { name: "slonking", link: "https://slonk.ing", image: "slonking.webp" },
  {
    name: "thermia",
    link: "https://girlthi.ng/~thermia",
    image: "thermia.gif",
  },
  { name: "da157", link: "https://da157.id", image: "0xda157.png" },
  { name: "dbw", link: "https://dbw.neocities.org", image: "dbw.gif" },
  { name: "elissa", link: "https://elissa.moe", image: "elissa.png" },
  { name: "tasky", link: "https://tasky.nuxt.dev", image: "tasky.webp" },
  { name: "sydney", link: "https://sydney.blue", image: "sydney.png" },
  { name: "lyna", link: "https://blooym.dev", image: "lyna.webp" },
  { name: "quinn", link: "https://emo.gay", image: "quinn.png" },
  {
    name: "foorloops",
    link: "https://looparchive.pages.dev",
    image: "foorloops.gif",
  },
  { name: "fiftysix", link: "https://fiftysix.dev", image: "fiftysix.webp" },
  //{
  //  link: "https://garfunkles.space",
  //  badge: "garfunkles.webp",
  //},
];

export const WEBRINGS: Webring[] = [
  {
    name: "Catppuccin Webring",
    href: "https://ctp-webr.ing",
    prev: "/isabelroses/previous",
    next: "/isabelroses/next",
  },
  {
    name: "Aberystwyth Webring",
    href: "https://aberwebr.ing",
    prev: "/isabelroses/left",
    next: "/isabelroses/right",
  },
  {
    name: "Sapphic Webring",
    href: "https://ring.sapphic.moe",
    prev: "/isabelroses/previous",
    next: "/isabelroses/next",
  },
];
