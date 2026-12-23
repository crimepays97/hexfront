// plane-height.js - planes fly twice as high as before; helicopters do not (Bene 23.12.2026, for every plane, today's and future ones).
// Looks only. A plane is every aircraft that is not a helicopter (HELIS in heli-sway.js): render3d.js notes each one every frame, and whatever
// is drawn at a plane (rounds, rockets, bombs, bars, clicks) asks here. Helicopters are never noted, so they keep the heights they had.
import { Q } from './sim.js';

/** Height of the body's centre line over the model's own origin, field units (the models are built at 26, drawn 2.88 times their size). */
export const CENTRE = 26 * Q * 2.88;

/** How far a plane is lifted over the ground (model origin), from the lift of the helicopters: twice the height of the centre line in all. */
export const planeLift = (lift, centre) => 2 * lift + centre;

const seen = new Map(); // unit id -> { x, y, z }: where it is over the field and how high its body is drawn
export const notePlane = (id, x, y, z) => seen.set(id, { x, y, z });
export const forgetPlane = (id) => seen.delete(id);
export const clearPlanes = () => seen.clear();
/** Height of the body of the plane with this id, or undefined if it is none. */
export const planeZ = (id) => seen.get(id)?.z;
/** Height of the plane over (or next to) this field point, or undefined. */
export function planeNear(x, y, reach = 90) {
  let best, d = reach;
  for (const p of seen.values()) { const k = Math.hypot(p.x - x, p.y - y); if (k < d) { d = k; best = p.z; } }
  return best;
}
