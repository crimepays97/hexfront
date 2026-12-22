// day-hour.js - the hour of the day of a match (Bene 22.12.2026): 6:00 at the start, midnight at the time limit. No three.js here, so tests can use it. Light: day-cycle.js.
export const DAY = { start: 6, end: 24, sunset: 20.4, moonrise: 20.9 }; // sunset and moonrise: chosen by the AI
export const hourAt = (tick, limit) => DAY.start + (DAY.end - DAY.start) * Math.min(1, Math.max(0, tick / limit));
