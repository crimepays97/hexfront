// door-2050.js - the entrances of the scenery style "2050" (Bene, 29.12.2026: door and frame more detailed, with real depth): a niche in the masonry (wall-2050.js opening, door: true),
// in it a stepped timber frame, a leaf with sunk panels or boards, a light over and beside it with the hall behind the glass (rooms.js), handle, hinges, threshold. Looks only.
import { shade, mixc, mt } from './world-kit.js';
import { M } from './world-mats.js';
import { fp } from './world-house.js';
import { flat, tube } from './smooth-kit.js';
import { PANES } from './wall-2050.js';
import { roomAt } from './rooms.js';

const BACK = -16, WOOD = '#b98d5e', STEEL = '#cfd4d3', DARK = '#2a3235'; // BACK: the depth of the niche, wall-2050.js DEEP
/** A sharp block on a wall from u0 to u1, z0 to z1, out a to b: five faces, each side shaded as it lies to the light. */
export function bit(k, f, u0, u1, z0, z1, a, b, c, foot = 1) {
  const N = [f.nx, f.ny, 0], T = [f.tx, f.ty, 0], p = (u, z, o) => fp(f, u, z, o), face = shade(c, 1.04), low = shade(c, foot), side = shade(c, 0.8), under = shade(c, 0.55), top = shade(c, 1.14);
  flat(k, p(u0, z0, b), p(u1, z0, b), p(u1, z1, b), p(u0, z1, b), N, low, low, face, face);
  flat(k, p(u0, z0, a), p(u0, z0, b), p(u0, z1, b), p(u0, z1, a), T.map((e) => -e), side); flat(k, p(u1, z0, a), p(u1, z0, b), p(u1, z1, b), p(u1, z1, a), T, side);
  flat(k, p(u0, z1, a), p(u1, z1, a), p(u1, z1, b), p(u0, z1, b), [0, 0, 1], top); flat(k, p(u0, z0, a), p(u1, z0, a), p(u1, z0, b), p(u0, z0, b), [0, 0, -1], under);
}
/** A pane with a room behind it. */
export function pane(k, f, u0, u1, z0, z1, out, o = {}) {
  const [a, b] = PANES[o.tint ?? 0], q = (u, z) => fp(f, u, z, out, roomAt(u - u0 + 20, u1 - u0 + 40, z, { room: 3, ...o })); mt(M.glass);
  flat(k, q(u0, z0), q(u1, z0), q(u1, z1), q(u0, z1), [f.nx, f.ny, 0], shade(a, 1), shade(a, 1), shade(b, 1), shade(b, 1));
}
/** One leaf. kind 0: three sunk panels, 1: upright boards, 2: a tall slit of glass between two panels. hand: the side of the handle (1 right, -1 left). */
function leaf(k, f, u0, u1, z0, z1, c, kind, hand, far, o) {
  const w = u1 - u0, h = z1 - z0, B = BACK + 1.6, F = BACK + 4.4, deep = shade(c, 0.72), rail = 3.6; mt(M.smooth);
  if (kind === 1) { const n = far ? 3 : 5, s = w / n; bit(k, f, u0, u1, z0, z1, BACK, B + 0.6, shade(c, 0.45)); for (let i = 0; i < n; i++) bit(k, f, u0 + i * s + (i ? 0.45 : 0), u0 + (i + 1) * s - (i < n - 1 ? 0.45 : 0), z0, z1, B, F, shade(c, i % 2 ? 0.95 : 1.04), 0.86); }
  else {
    const cuts = kind === 2 ? [0, 0.3, 1] : [0, 0.34, 0.67, 1], P = (t) => z0 + rail + t * (h - rail);
    bit(k, f, u0, u1, z0, z1, BACK, B, deep, 0.8); bit(k, f, u0, u0 + rail, z0, z1, B, F, c, 0.86); bit(k, f, u1 - rail, u1, z0, z1, B, F, c, 0.86); bit(k, f, u0 + rail, u1 - rail, z0, z0 + rail + 2, B, F, c, 0.86);
    for (let i = 1; i < cuts.length; i++) {
      const lo = (i === 1 ? z0 + rail + 2 : P(cuts[i - 1])), hi = P(cuts[i]) - rail; bit(k, f, u0 + rail, u1 - rail, hi, P(cuts[i]), B, F, c);
      if (kind === 2 && i === 2) { pane(k, f, u0 + rail, u1 - rail, lo, hi, B + 0.5, o); mt(M.smooth); if (!far) bit(k, f, (u0 + u1) / 2 - 0.5, (u0 + u1) / 2 + 0.5, lo, hi, B + 0.5, F - 0.8, c); }
      else if (!far) bit(k, f, u0 + rail + 2, u1 - rail - 2, lo + 2, hi - 2, B, F - 1.2, shade(c, 0.94)); // the raised field in the middle of a sunk panel
    }
  }
  const e = hand > 0 ? u1 - 2.4 : u0 + 2.4, g = z0 + h * 0.34, t = z0 + h * 0.72; // the long steel handle on two short arms
  if (far) { bit(k, f, e - 0.7, e + 0.7, g, t, F + 1.4, F + 2.8, STEEL); return; }
  tube(k, fp(f, e, g, F + 2.4), fp(f, e, t, F + 2.4), 0.75, STEEL, 6); for (const z of [g + 3, t - 3]) tube(k, fp(f, e, z, F), fp(f, e, z, F + 2.4), 0.5, STEEL, 4);
  bit(k, f, e - 1.1, e + 1.1, g - 7, g - 3, F, F + 0.7, STEEL); bit(k, f, u0 + 0.6, u1 - 0.6, z0 + 0.6, z0 + 4.6, F, F + 0.5, '#aeb5b4'); // lock, kick plate
  const v = hand > 0 ? u0 : u1; for (const z of [z0 + 9, z0 + h / 2, z1 - 9]) tube(k, fp(f, v, z - 2.4, F), fp(f, v, z + 2.4, F), 0.9, '#8d9594', 5);
}
/** The whole entrance in the niche from u - hw to u + hw, z0 to z1. o: { c colour of the leaf, kind, two (two leaves), wood, room, lit, tint, far }. */
export function entrance(k, f, u, hw, z0, z1, o) {
  const { far, c, wood = WOOD, kind = 0 } = o, J = 4, a = u - hw, b = u + hw, top = z1 - 15, FR = BACK + 7.5, dk = shade(wood, 0.86), hall = { room: o.room ?? 3, lit: o.lit, tint: o.tint };
  mt(M.smooth); bit(k, f, a, b, z0 - 0.5, z0 + 1.6, BACK, -1, '#a9aba4'); // the threshold, a worn stone
  mt(M.woodNew); bit(k, f, a, a + J, z0 + 1.6, z1, BACK, FR, wood, 0.8); bit(k, f, b - J, b, z0 + 1.6, z1, BACK, FR, wood, 0.8); bit(k, f, a + J, b - J, z1 - J, z1, BACK, FR, wood); bit(k, f, a + J, b - J, top, top + 3, BACK, FR - 1, wood);
  if (!far) { const s = FR - 2.4; for (const [l, r] of [[a + J, a + J + 1.3], [b - J - 1.3, b - J]]) bit(k, f, l, r, z0 + 1.6, top, BACK, s, dk, 0.8); bit(k, f, a + J, b - J, top - 1.3, top, BACK, s, dk); } // the second step of the frame
  // round the niche, on the wall itself: a flat casing, so that the entrance is seen from afar
  const E = 3.4; bit(k, f, a - E, a, z0 - 1, z1 + E, 0, 1.8, wood, 0.8); bit(k, f, b, b + E, z0 - 1, z1 + E, 0, 1.8, wood, 0.8); bit(k, f, a, b, z1, z1 + E, 0, 1.8, wood); if (!far) bit(k, f, a - E - 0.8, b + E + 0.8, z1 + E, z1 + E + 1.4, 0, 3, dk);
  pane(k, f, a + J, b - J, top + 3, z1 - J, BACK + 1.5, hall);
  const l = a + J + (far ? 0 : 1.3), r = b - J - (far ? 0 : 1.3), z = z0 + 1.8, t = top - (far ? 0 : 1.3);
  if (o.two) { const m = (l + r) / 2; mt(M.smooth); bit(k, f, m - 1, m + 1, z, t, BACK, BACK + 1.7, DARK); leaf(k, f, l, m - 0.4, z, t, c, kind, 1, far, hall); leaf(k, f, m + 0.4, r, z, t, c, kind, -1, far, hall); return; }
  const m = r - 9.5; leaf(k, f, l, m - 2.6, z, t, c, kind, 1, far, hall); mt(M.woodNew); bit(k, f, m - 2.6, m, z, top, BACK, FR - 1, wood, 0.8); // the post between the leaf and the narrow light beside it
  pane(k, f, m, r, z, t, BACK + 1.5, hall); if (!far) { mt(M.smooth); for (const e of [0.33, 0.66]) bit(k, f, m, r, z + (t - z) * e - 0.6, z + (t - z) * e + 0.6, BACK + 1.5, BACK + 3.2, DARK); }
}
/** Beside the door: a lamp that shines down the wall, a bell with the number of the house. s: the side with room. */
export function doorside(k, f, u, z, c) {
  mt(M.smooth); bit(k, f, u - 1.8, u + 1.8, z + 22, z + 30, 0, 3.4, DARK); mt(M.none); flat(k, fp(f, u - 1.4, z + 21.9, 0.6), fp(f, u + 1.4, z + 21.9, 0.6), fp(f, u + 1.4, z + 21.9, 3), fp(f, u - 1.4, z + 21.9, 3), [0, 0, -1], [0.97, 0.94, 0.62]);
  mt(M.smooth); bit(k, f, u - 2, u + 2, z, z + 7, 0, 1, STEEL); bit(k, f, u - 0.8, u + 0.8, z + 1.2, z + 2.8, 1, 1.6, mixc(c, '#ffffff', 0.2)); bit(k, f, u - 1.2, u + 1.2, z + 4, z + 6, 1, 1.2, DARK);
}
