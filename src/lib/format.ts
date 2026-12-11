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

export const formatReadTime = (minutes: number) =>
  `${minutes} ${minutes === 1 ? "min" : "mins"}`;

// how the site counts writing: "1 piece", "4 pieces"
export const pieces = (n: number) => `${n} ${n === 1 ? "piece" : "pieces"}`;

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
