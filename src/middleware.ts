import { defineMiddleware } from "astro:middleware";
import { skyCalendar } from "@lib/ephemeris";
import { today } from "@lib/today";

// one clock a page: components read the sky calendar and today off
// Astro.locals instead of each asking the time
export const onRequest = defineMiddleware((context, next) => {
  const now = new Date();
  const calendar = skyCalendar(now);
  context.locals.calendar = calendar;
  context.locals.today = today(now, calendar);
  return next();
});
