// Shared recurring weekly public-skate schedule + one-off date overrides.
//
// Loaded by both / (home page's "next session" countdown and admission table)
// and /calendar/ (the printable monthly calendar) via a root-relative
// <script src="/schedule-data.js">, so there is exactly ONE place to update
// hours, prices, holidays, and special sessions instead of three hand-synced
// copies. Each page's own inline <script> still owns how this data gets
// displayed (DOM rendering, countdown math, print styling) -- this file only
// owns the data and the date -> sessions lookup.
//
// To publish a new month: update WEEKLY_SCHEDULE if the recurring pattern
// itself changed, then replace OVERRIDES with that month's closures/specials.
var SKATE_SCHEDULE = (function () {
  "use strict";

  // Index 0 = Sunday ... 6 = Saturday, matching Date.getDay().
  var WEEKLY_SCHEDULE = [
    [{ start: "14:00", end: "16:30", price: 10, label: "Public Skate" }], // Sunday
    [{ start: "19:30", end: "22:00", price: 10, label: "Adult Skate (18+)" }], // Monday
    [], // Tuesday — no public sessions
    [], // Wednesday — no public sessions
    [
      { start: "10:00", end: "12:00", price: 8, label: "Public Skate" },
      { start: "19:00", end: "21:00", price: 8, label: "Christian Music" },
    ], // Thursday
    [{ start: "20:00", end: "22:30", price: 11, label: "Public Skate" }], // Friday
    [
      { start: "10:30", end: "12:30", price: 9, label: "Public Skate" },
      { start: "14:00", end: "16:30", price: 10, label: "Public Skate" },
      { start: "20:00", end: "22:30", price: 11, label: "Public Skate" },
    ], // Saturday
  ];

  // One-off exceptions, keyed by "YYYY-MM-DD". Use { closed: true, reason,
  // note, icon } for a closure, or { sessions: [...] } to fully replace that
  // date's normal sessions (list them in chronological order -- both the
  // calendar page's display and the home page's "next session" lookup
  // depend on that order). Add `special: true` to a session to highlight it.
  var OVERRIDES = {
    // Christmas week 2026: added a midday public session on the days the
    // rink is otherwise open as usual; closed on Christmas Eve/Day.
    "2026-12-21": {
      sessions: [
        { start: "12:30", end: "14:30", price: 10, label: "Public Skate" },
        { start: "19:30", end: "22:00", price: 10, label: "Adult Skate (18+)" }, // normal Monday session
      ],
    },
    "2026-12-22": {
      sessions: [{ start: "12:30", end: "14:30", price: 10, label: "Public Skate" }],
    },
    "2026-12-23": {
      sessions: [{ start: "12:30", end: "14:30", price: 10, label: "Public Skate" }],
    },
    "2026-12-24": {
      closed: true,
      reason: "Christmas Eve",
      note: "RINK CLOSED",
      icon: "🎄",
    },
    "2026-12-25": {
      closed: true,
      reason: "Christmas Day",
      note: "RINK CLOSED",
      icon: "🎄",
    },
    // New Year's week: same midday addition, plus New Year's Eve replaces the
    // normal Thursday evening session (it would overlap the late-night one
    // below) with a special late skate.
    "2026-12-28": {
      sessions: [
        { start: "12:30", end: "14:30", price: 10, label: "Public Skate" },
        { start: "19:30", end: "22:00", price: 10, label: "Adult Skate (18+)" }, // normal Monday session
      ],
    },
    "2026-12-29": {
      sessions: [{ start: "12:30", end: "14:30", price: 10, label: "Public Skate" }],
    },
    "2026-12-30": {
      sessions: [{ start: "12:30", end: "14:30", price: 10, label: "Public Skate" }],
    },
    "2026-12-31": {
      // Normal Thursday morning session (10:00-12:00) cancelled 2026-12-10 -- removed
      // entirely rather than shown as closed/reserved, matching the booking API's
      // schedule override for the same date.
      sessions: [
        { start: "12:30", end: "14:30", price: 10, label: "Public Skate" },
        { start: "20:00", end: "01:00", price: 20, label: "New Year's Eve Skate", special: true },
      ],
    },
    // 2027-01-01 doesn't render on December's calendar page (out of month
    // range) — included here so January's calendar/home-page data starts
    // from the same source once that month rolls over.
    "2027-01-01": {
      sessions: [
        { start: "12:30", end: "14:30", price: 10, label: "Public Skate" },
        { start: "20:00", end: "22:30", price: 11, label: "Public Skate" }, // normal Friday session
      ],
    },

    // Saturday evening public skate (8:00-10:30 PM) is bought out for a
    // private event; replaced with the buyout's own block instead of the
    // normal session. The two earlier Saturday sessions are unaffected.
    "2027-01-16": {
      sessions: [
        { start: "10:30", end: "12:30", price: 9, label: "Public Skate" }, // normal Saturday session
        { start: "14:00", end: "16:30", price: 10, label: "Public Skate" }, // normal Saturday session
        { start: "22:00", end: "01:00", label: "Private Event (Buyout)", special: true },
      ],
    },

    // MLK Jr. Day (Monday) 2027: added midday public session. Monday has no
    // normal session to carry forward (Adult Skate moved to Sunday as of
    // 2027-01-01), so this is the only session that day.
    "2027-01-18": {
      sessions: [{ start: "12:30", end: "14:30", price: 10, label: "Public Skate" }],
    },

    // Spring break 2027: added a midday public session on the days the rink
    // is otherwise open as usual (Hanover County Public Schools' spring
    // break week).
    "2027-03-29": {
      // Adult Skate moved to Sunday as of 2027-01-01 -- Monday has no normal session
      // to carry forward here anymore, just the spring-break midday addition.
      sessions: [{ start: "12:30", end: "14:30", price: 10, label: "Public Skate" }],
    },
    "2027-03-30": {
      sessions: [{ start: "12:30", end: "14:30", price: 10, label: "Public Skate" }],
    },
    "2027-03-31": {
      sessions: [{ start: "12:30", end: "14:30", price: 10, label: "Public Skate" }],
    },
    "2027-04-01": {
      sessions: [
        { start: "10:00", end: "12:00", price: 8, label: "Public Skate" }, // normal Thursday morning session
        { start: "12:30", end: "14:30", price: 10, label: "Public Skate" },
        { start: "19:00", end: "21:00", price: 8, label: "Christian Music" }, // normal Thursday evening session
      ],
    },
    "2027-04-02": {
      sessions: [
        { start: "12:30", end: "14:30", price: 10, label: "Public Skate" },
        { start: "20:00", end: "22:30", price: 11, label: "Public Skate" }, // normal Friday session
      ],
    },
  };

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function dateKey(year, month, day) {
    return year + "-" + pad(month + 1) + "-" + pad(day);
  }

  // Adult Skate (18+) moves from Monday 7:30-10:00 PM to Sunday 8:00-10:30 PM,
  // effective 2027-01-01 (decided 2026-12-10) -- matches the same cutover in
  // ashlandskateland-booking-api's lib/schedule.ts. WEEKLY_SCHEDULE above stays the
  // pre-move source of truth (still correct for dates before the cutover); this is
  // the one place that diverges from it for dates on/after the cutover.
  var ADULT_SKATE_MOVES_TO_SUNDAY_DATE = "2027-01-01";
  var SUNDAY_SESSIONS_FROM_2027 = WEEKLY_SCHEDULE[0].concat([
    { start: "20:00", end: "22:30", price: 10, label: "Adult Skate (18+)" },
  ]);

  /** Returns either { closed, reason, note, icon } or { sessions }. `month`
   * is 0-indexed, matching Date's own convention. */
  function sessionsForDate(year, month, day) {
    var key = dateKey(year, month, day);
    var override = OVERRIDES[key];
    if (override && override.closed) {
      return { closed: true, reason: override.reason, note: override.note, icon: override.icon };
    }
    if (override && override.sessions) {
      return { sessions: override.sessions };
    }
    var dayOfWeek = new Date(year, month, day).getDay();
    if (key >= ADULT_SKATE_MOVES_TO_SUNDAY_DATE) {
      if (dayOfWeek === 0) return { sessions: SUNDAY_SESSIONS_FROM_2027 };
      if (dayOfWeek === 1) return { sessions: [] };
    }
    return { sessions: WEEKLY_SCHEDULE[dayOfWeek] };
  }

  return {
    WEEKLY_SCHEDULE: WEEKLY_SCHEDULE,
    OVERRIDES: OVERRIDES,
    dateKey: dateKey,
    sessionsForDate: sessionsForDate,
  };
})();
