import { PALETTE } from "@data/brand";

// the evil eye favicon, drawn at any openness: 1 is public/favicon.svg as it
// is, wide open for a full moon; 0 is shut for a new moon. the upper lid comes
// down from its arc (y 7) to meet the lower one (y 25), and the iris shows
// only through what's still open

const OPEN_LID = 7;
const SHUT_LID = 25;

function eyeIcon(openness: number): string {
  const lid = OPEN_LID + (1 - openness) * (SHUT_LID - OPEN_LID);
  const ink = PALETTE.dark.fg;
  const almond = `M3 16 C8.5 ${lid} 23.5 ${lid} 29 16 C23.5 25 8.5 25 3 16 Z`;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none" stroke="${ink}" stroke-width="1.6">`,
    `<defs><clipPath id="open"><path d="${almond}"/></clipPath></defs>`,
    `<rect width="32" height="32" rx="6" fill="#111" stroke="none"/>`,
    `<g clip-path="url(#open)">`,
    `<circle cx="16" cy="16" r="6"/><circle cx="16" cy="16" r="3"/>`,
    `<circle cx="16" cy="16" r="1.2" fill="${ink}"/>`,
    `</g>`,
    `<path d="${almond}"/>`,
    `</svg>`,
  ].join("");
}

// one icon for each of the moon's eight steps (0 new, 4 full), as data urls
// the head script can swap in: open at full, shut at new, half between
export const MOON_ICONS = Array.from({ length: 8 }, (_, step) => {
  const openness = 1 - Math.abs(4 - step) / 4;
  return `data:image/svg+xml,${encodeURIComponent(eyeIcon(openness))}`;
});
