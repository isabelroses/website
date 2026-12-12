import { PALETTE } from "@data/brand";

// the evil eye favicon, drawn at any openness: wide open it's public/
// favicon.svg as it is, for a full moon; shut, for a new one. the upper lid
// comes down from its arc (y 7) to meet the lower one (y 25), and the iris
// shows only through what's still open
const OPEN_LID = 7;
const SHUT_LID = 25;

// a stand-in for the upper lid's y: nothing else in the svg spells it
const LID = "LID";

function eyeIcon(lid: string): string {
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

// the icon as a data url with the lid left as LID, for dressSky in lib/sky to
// fill in from the night's moon: it opens with the square root of the moon's
// lit fraction, so it's shut only near a new moon and most of the way open by
// a quarter
export const EYE_ICON = {
  url: `data:image/svg+xml,${encodeURIComponent(eyeIcon(LID))}`,
  lid: LID,
  open: OPEN_LID,
  shut: SHUT_LID,
};
