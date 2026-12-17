// what the middleware puts on Astro.locals for every page
declare namespace App {
  interface Locals {
    calendar: import("@lib/sky").SkyCalendar;
    today: import("@lib/today").Today;
  }
}
