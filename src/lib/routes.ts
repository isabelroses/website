// where everything the site builds lives: every page links with these

export const postPath = ({ id }: { id: string }) => `/blog/${id}`;

// the post's link preview card, also sequoia's cover image
export const postCardPath = ({ id }: { id: string }) => `/blog/${id}.png`;

export const tagPath = (tag: string) => `/blog/tag/${tag}`;

export const lookPath = ({ id }: { id: string }) => `/collection/${id}`;

// a major arcana card's page: /craft/tarot/the-fool
export const cardPath = ({ slug }: { slug: string }) => `/craft/tarot/${slug}`;

// a machine's page on /fleet
export const machinePath = ({ name }: { name: string }) => `/fleet/${name}`;

// a case study under /work: /work/chessdle, /work/nixpkgs
export const caseStudyPath = (name: string) => `/work/${name}`;

// a year in music
export const wrappedPath = ({ year }: { year: number }) => `/listening/${year}`;

// a top-level page's link preview card, by its key in data/pages
export const pageCardPath = (key: string) => `/og/${key}.png`;

export const FEEDS = {
  posts: "/feed.xml",
  looks: "/collection/feed.xml",
} as const;
