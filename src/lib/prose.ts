const CONTENTS_DEPTH = 2;
const CONTENTS_MIN_SECTIONS = 4;
// a section counts as current once its heading is this close to the top
const SECTION_OFFSET = 120;

export const tocSections = <T extends { depth: number }>(headings: T[]) =>
  headings.filter((heading) => heading.depth === CONTENTS_DEPTH);

export const hasToc = (headings: { depth: number }[]) =>
  tocSections(headings).length >= CONTENTS_MIN_SECTIONS;

// the last heading scrolled past the offset; -1 before the first one, so
// nothing claims to be "here" while the reader is still on the intro
export const currentSection = (tops: number[]) =>
  tops.findLastIndex((top) => top < SECTION_OFFSET);
