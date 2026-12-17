import { defineMiddleware } from "astro:middleware";
import { skyCalendar } from "@lib/ephemeris";
import { today } from "@lib/today";

// one clock a page: the moment it's built, the sky calendar from then, and
// that day's today, for every component on the page to read off
// Astro.locals rather than each asking the time for itself
export const onRequest = defineMiddleware((context, next) => {
  const now = new Date();
  const calendar = skyCalendar(now);
  context.locals.calendar = calendar;
  context.locals.today = today(now, calendar);
  return next();
});
