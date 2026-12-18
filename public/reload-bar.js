// reload-bar.js - the white reload bar under a unit's health bar (Bene 18.12.2026). It is read from the state of the unit itself (`u.cd`: seconds until the next shot,
// counted down by the simulation), not from fire events: after a shot `u.cd` jumps to the full reload and runs down to 0, so `1 - cd / full` runs from 0 to 1.
// Only units whose reload is at least 1.5 s get one (0.5 s until Bene said 1.5 s, 18.12.2026). The fill is smoothed between two ticks with the frame clock.
export const RELOAD_MIN = 1.5;

/** `m`: the per-unit memory ({ cd, t, full }), `u`: the unit, `now`: ms. Returns the fill 0..1, or -1 when there is no bar to draw. */
export function reloadFill(m, u, now) {
  if (u.cd !== m.cd) { m.cd = u.cd; m.t = now; } // the simulation moved: remember when
  if (!(u.cd > 0)) { m.full = 0; return -1; } // ready to fire
  if (u.cd > m.full) m.full = u.cd; // the highest value since the last shot is the full reload
  if (m.full < RELOAD_MIN - 0.02) return -1;
  const left = Math.max(0, m.cd - Math.min(0.04, (now - m.t) / 1000)); // at most two ticks of smoothing, so a paused game stands still
  return Math.min(1, Math.max(0, 1 - left / m.full));
}

export const newReloadMemory = (now) => ({ cd: 0, t: now, full: 0 });
