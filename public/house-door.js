// house-door.js - where the front door of a house is, in the picture. The drawings of the houses note it while they are built (noteDoor), the town keeps it per house (setDoor) and
// racket-fx.js opens it. Looks only: no rule knows a door. Without three.js, so it can be tested.
const DOORS = new WeakMap(); // house of the match (b.city[i]) -> its door
/** Called by a drawing: the door on the wall `f` (world-house.js mkFace), middle u, half width hw, from z0 to z1, its leaf `out` in front of the wall, colour c. Only the first door of a house counts. */
export function noteDoor(k, f, u, hw, z0, z1, out, c) {
  if (k.door) return;
  const m = f.half + out, x = f.cx + f.nx * m + f.tx * u, y = f.cy + f.ny * m + f.ty * u, h = (z) => (k.rise ? k.rise([x, y, z])[2] : z);
  k.door = { x, y, nx: f.nx, ny: f.ny, hw, z0: h(z0), z1: h(z1), c };
}
/** The door of a house that was drawn towards +y and then turned by `deg` (map-models.js). */
export function turnDoor(d, deg) {
  if (!d || !deg) return d ?? null;
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), r = (x, y) => [x * c - y * s, x * s + y * c], [x, y] = r(d.x, d.y), [nx, ny] = r(d.nx, d.ny);
  return { ...d, x, y, nx, ny };
}
export const setDoor = (house, d) => { if (d) DOORS.set(house, d); else DOORS.delete(house); };
export const doorOf = (house) => DOORS.get(house) ?? null;
