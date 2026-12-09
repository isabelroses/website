export const SYNODIC_DAYS = 29.530588853;
export const KNOWN_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14); // 2000-01-06 18:14 utc
const DAY = 86_400_000;

const PHASES = [
  "new moon",
  "waxing crescent",
  "first quarter",
  "waxing gibbous",
  "full moon",
  "waning gibbous",
  "last quarter",
  "waning crescent",
] as const;

export type PhaseName = (typeof PHASES)[number];

export interface MoonPhase {
  name: PhaseName;
  // 0 = new, 0.5 = full, through to 1
  fraction: number;
}

// a mean-cycle approximation: good to within a few hours, which is plenty
// for naming the phase
export function moonPhase(date: Date): MoonPhase {
  const age = ((date.getTime() - KNOWN_NEW_MOON) / DAY) % SYNODIC_DAYS;
  const fraction = (age < 0 ? age + SYNODIC_DAYS : age) / SYNODIC_DAYS;
  return { name: PHASES[Math.round(fraction * 8) % 8], fraction };
}

// when the next new or full moon falls, by the same mean cycle. a moon less
// than a day off counts as already here, so tonight's never "next"
export function nextMoon(date: Date, phase: "new moon" | "full moon"): Date {
  const target = phase === "new moon" ? 0 : 0.5;
  const age = moonPhase(date).fraction;
  let ahead = target - age;
  if (ahead * SYNODIC_DAYS < 1) ahead += 1;
  return new Date(date.getTime() + ahead * SYNODIC_DAYS * DAY);
}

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

// the next `count` new and full moons in order, by the same mean cycle
export function upcomingMoons(
  date: Date,
  count: number,
): { name: "new moon" | "full moon"; date: Date }[] {
  const moons: { name: "new moon" | "full moon"; date: Date }[] = [];
  let from = date;
  while (moons.length < count) {
    const full = nextMoon(from, "full moon");
    const fresh = nextMoon(from, "new moon");
    const next =
      full < fresh
        ? { name: "full moon" as const, date: full }
        : { name: "new moon" as const, date: fresh };
    moons.push(next);
    // a day on, so nextMoon's "less than a day off" rule moves past it
    from = new Date(next.date.getTime() + 86_400_000);
  }
  return moons;
}
