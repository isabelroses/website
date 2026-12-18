export const formatDate = (
  date: Date,
  month: "short" | "long" = "short",
  withYear = true,
) =>
  date.toLocaleDateString("en-GB", {
    day: "numeric",
    month,
    year: withYear ? "numeric" : undefined,
    // utc, to match the year groups whatever zone builds the site
    timeZone: "UTC",
  });

// a count and its noun: "1 play", "4 plays"
export const counted = (n: number, one: string, many = `${one}s`) =>
  `${formatCount(n)} ${n === 1 ? one : many}`;

// a big number as the site writes it: "12,345"
export const formatCount = (n: number) => n.toLocaleString("en-GB");

export const formatReadTime = (minutes: number) => counted(minutes, "min");

// how the site counts writing: "1 piece", "4 pieces"
export const pieces = (n: number) => counted(n, "piece");

// a month as the site writes it, lowercase: "january", "jan", "january 2026"
export const monthName = (
  date: Date,
  month: "short" | "long" = "long",
  withYear = false,
) =>
  date
    .toLocaleDateString("en-GB", {
      month,
      year: withYear ? "numeric" : undefined,
      timeZone: "UTC",
    })
    .toLowerCase();
