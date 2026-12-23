// heli-sway.js - a helicopter never hangs still (Bene 23.12.2026): hovering, flying and fighting it drifts, yaws and tilts a little.
// Looks only: the simulation keeps its own position, so range, targets and hits are untouched. All a function of the time and the unit's two
// random numbers, so it needs no memory and every unit moves by itself.
export const HELIS = new Set(['dro', 'dhe', 'vos', 'hal']);

const TAU = Math.PI * 2;
// two slow waves that do not line up again soon, between -1 and 1; a and b are their periods in seconds, p shifts them
const wave = (t, a, b, p) => 0.65 * Math.sin((t * TAU) / a + p * TAU) + 0.35 * Math.sin((t * TAU) / b + p * 17.3);

/** t in seconds, s1 and s2 between 0 and 1, speed in field units per second.
 * Returns the offset in field units along the heading (fwd), sideways (side) and in height (up), and yaw, roll and pitch in radians. */
export function heliSway(t, s1, s2, speed) {
  const k = Math.min(1, speed / 90); // 0 hovering, 1 in full flight
  const side = wave(t, 5.3, 3.1, s1), fwd = wave(t, 6.7, 4.3, s2);
  const slide = (wave(t + 0.05, 5.3, 3.1, s1) - wave(t - 0.05, 5.3, 3.1, s1)) * 10; // how fast it slides sideways: the nose follows it in flight
  return {
    side: side * (13 + 11 * k),
    fwd: fwd * 9 * (1 - 0.5 * k),
    up: wave(t, 3.7, 2.3, s1 + s2) * 4,
    yaw: wave(t, 7.9, 4.9, s2 + 0.37) * (0.11 - 0.06 * k) + slide * 0.075 * k,
    roll: -side * (0.055 + 0.045 * k), // it leans towards where it is being pulled back to
    pitch: fwd * 0.035, // rotation about the sideways axis: positive lifts the nose, so it dips when it pushes forward again
  };
}
