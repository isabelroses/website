import { MOON_INPUTS, skyAt } from "@lib/sky";

const PHASES = [
  "new moon",
  "waxing crescent",
  "waxing half moon",
  "waxing gibbous",
  "full moon",
  "waning gibbous",
  "waning half moon",
  "waning crescent",
] as const;

export type PhaseName = (typeof PHASES)[number];

export interface MoonPhase {
  name: PhaseName;
  // 0 = new, 0.5 = full, through to 1
  fraction: number;
}

// the phase by name, from skyAt's reading of the mean cycle
export function moonPhase(date: Date): MoonPhase {
  const { step, fraction } = skyAt(date, MOON_INPUTS);
  return { name: PHASES[step], fraction };
}

// the moons worth marking, and where each falls in the cycle: the crescents
// halfway between the new moon and the half moons
export const MAIN_PHASES = {
  "new moon": 0,
  "waxing crescent": 0.125,
  "waxing half moon": 0.25,
  "full moon": 0.5,
  "waning half moon": 0.75,
  "waning crescent": 0.875,
} as const;
export type MainPhase = keyof typeof MAIN_PHASES;

const num = (n: number) => String(Math.round(n * 100) / 100);

// svg path (centred on 0,0) for the lit part of the moon, as seen from the
// northern hemisphere: waxing lights the right side, waning the left
export function moonPath(fraction: number, r: number): string {
  const waxing = fraction < 0.5;
  const rx = num(r * Math.abs(Math.cos(2 * Math.PI * fraction)));
  const outer = waxing ? 1 : 0;
  const inner = waxing ? (fraction < 0.25 ? 0 : 1) : fraction > 0.75 ? 1 : 0;
  const R = num(r);
  return `M 0 -${R} A ${R} ${R} 0 0 ${outer} 0 ${R} A ${rx} ${R} 0 0 ${inner} 0 -${R} Z`;
}
