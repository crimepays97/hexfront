// sit-clock.js - the seconds of the situation cards (Bene, 29.12.2026: they shall run evenly). The panel is drawn only every quarter of a second and the ticks of the match come in
// bursts, so a second of it was now 0.75 s, now 1.25 s long. Here the watch of the browser counts: the match only says once, at the start of a phase, how long it lasts.
/** The match corrects the watch only when it is off by more than this (ms): another speed, a pause, a reload. */
export const DRIFT = 600;

/** paint(left, frac): left the full seconds still to go (never 0: the match ends the phase), frac 1..0. again(): asks for a new drawing when the time is up. now, set, clear: for the tests. */
export function sitClock(paint, again = () => {}, { now = () => performance.now(), set = setTimeout, clear = clearTimeout } = {}) {
  let id = null, end = 0, total = 1, timer = 0;
  const beat = () => {
    clear(timer); const rest = end - now(), left = Math.max(1, Math.ceil(rest / 1000 - 1e-3));
    paint(left, Math.max(0, Math.min(1, rest / total)));
    timer = set(() => { if (end - now() <= 1) again(); if (id !== null) beat(); }, rest > 1 ? Math.max(1, rest - (left - 1) * 1000) : 50);
  };
  return {
    /** Every drawing of the panel: the phase, how long it still lasts by the match, how long it is altogether (ms), and whether the match is paused. */
    see(phase, rest, whole, paused = false) {
      if (paused) { clear(timer); if (phase !== id) { id = phase; total = whole; end = now() + rest; paint(Math.max(1, Math.ceil(rest / 1000)), Math.max(0, Math.min(1, rest / whole))); } return; } // it stands; going on, the match sets it again
      if (phase !== id || Math.abs(now() + rest - end) > DRIFT) { id = phase; end = now() + rest; }
      total = whole; beat();
    },
    stop() { clear(timer); id = null; },
  };
}
