// wall-2050.js - the walls of the scenery style "2050" (houses-2050.js, public-2050.js): plain, sharp-edged masonry with openings cut into it, the thin panes set far back in them, without frames (Bauhaus; Bene, 29.12.2026).
// An opening may run to the end of its wall: with a second one on the next wall the glass goes round the corner.
import { shade, mixc, mt } from './world-kit.js';
import { M } from './world-mats.js';
import { fp } from './world-house.js';
import { flat, loft, tube } from './smooth-kit.js';
import { roomAt } from './rooms.js';

const DEEP = 16, // half a metre: the wall must be seen to be much thicker than the pane, also from far away (Bene, 29.12.2026)
  BAR = '#2a3235', col = (c) => shade(c, 1);
/** The two colours the sky leaves on a pane, foot and top; behind it lies a room (rooms.js). lit: 0 daylight in it, 1 a lamp, 2 plants under growing light. */
export const PANES = [['#22343d', '#8db3bc'], ['#213840', '#7ca7a8'], ['#2b3a42', '#9fbac0']], PLAIN = '#1d282d';

/** The wall that comes after f on the way round (its left end meets the right end of f). */
export const nextWall = (list, f) => list.find((g) => g.nx === f.tx && g.ny === f.ty);
/** Four walls round a rectangle with their openings. open: per wall [{ u0, u1, z0, z1, left, right, lit, tint, r }], left/right: the glass goes round that end.
 *  c: colour of the wall; foot: how dark the wall is at the ground (1 = not at all); room: what lies behind all its panes (rooms.js), without it by dice. */
export function walls(k, F, open, c, { far = false, foot = 0.7, seam = '#d8d4c8', room } = {}) {
  c = shade(c, 1.16); // the light of the town turns white walls grey: painted a little brighter than white they stay white
  const z0 = F[0].z0, z1 = F[0].z1;
  const knots = [[z0, foot], [z0 + 27, 1 - (1 - foot) * 0.25], [z0 + 60, 1], [z1, 0.98]].filter((e, i, l) => !i || i === l.length - 1 || e[0] < z1 - 4), at = (z) => { let i = 1; while (i < knots.length - 1 && z > knots[i][0]) i++; const [a, p] = knots[i - 1], [b, q] = knots[i]; return shade(c, p + (q - p) * Math.min(1, Math.max(0, (z - a) / (b - a)))); };
  mt(M.smooth);
  F.forEach((f, i) => {
    const N = [f.nx, f.ny, 0], L = f.len / 2, list = open[i], cuts = [...new Set([...knots.map((e) => e[0]), ...list.flatMap((o) => [o.z0, o.z1])])].sort((a, b) => a - b); mt(M.smooth);
    for (let j = 0; j < cuts.length - 1; j++) {
      const a = cuts[j], b = cuts[j + 1], ca = at(a), cb = at(b), holes = list.filter((o) => o.z0 <= a && o.z1 >= b).sort((p, q) => p.u0 - q.u0); let u = -L;
      const piece = (v) => { if (v > u + 0.05) flat(k, fp(f, u, a), fp(f, v, a), fp(f, v, b), fp(f, u, b), N, ca, ca, cb, cb); };
      for (const o of holes) { piece(o.u0); u = Math.max(u, o.u1); } piece(L);
    }
    for (const o of list) opening(k, f, { room, ...o }, c, seam, far);
  });
}
function opening(k, f, o, c, seam, far) {
  const N = [f.nx, f.ny, 0], T = [f.tx, f.ty, 0], { u0, u1, z0, z1 } = o, D = -DEEP, a = o.left ? u0 + DEEP : u0, b = o.right ? u1 - DEEP : u1, side = shade(c, 0.8), deep = shade(c, 0.58), foot = shade(seam, 0.97), under = shade(c, 0.55);
  mt(M.smooth); flat(k, fp(f, u0, z0), fp(f, u1, z0), fp(f, b, z0, D), fp(f, a, z0, D), [0, 0, 1], foot); flat(k, fp(f, u0, z1), fp(f, u1, z1), fp(f, b, z1, D), fp(f, a, z1, D), [0, 0, -1], under);
  if (!o.left) flat(k, fp(f, u0, z0), fp(f, u0, z0, D), fp(f, u0, z1, D), fp(f, u0, z1), T, side, side, deep, deep); if (!o.right) flat(k, fp(f, u1, z0), fp(f, u1, z0, D), fp(f, u1, z1, D), fp(f, u1, z1), T.map((e) => -e), side, side, deep, deep);
  if (o.door) return; // the niche of an entrance: door-2050.js fills it
  const [p0, p1] = PANES[o.tint ?? 0], h = z1 - z0, tone = (z) => mixc(p0, p1, (z - z0) / h), quad = (l, r, lo, hi, out, x, y = x) => flat(k, fp(f, l, lo, out), fp(f, r, lo, out), fp(f, r, hi, out), fp(f, l, hi, out), N, x, x, y, y);
  const room = { left: o.left, right: o.right, lit: o.lit, room: o.room ?? Math.floor((o.r ?? 0.5) * 9973) % 20 }, see = (l, r, lo, hi, x, y) => { const q = (u, z) => fp(f, u, z, D, roomAt(u - a, b - a, z, room)); flat(k, q(l, lo), q(r, lo), q(r, hi), q(l, hi), N, x, x, y, y); };
  mt(M.glass); const zs = z1 - Math.min(12, h * 0.25); see(a, b, z0, zs, tone(z0), tone(zs)); see(a, b, zs, z1, tone(zs), col(PLAIN)); // the shadow of the lintel on the pane
  const n = Math.max(1, Math.round((b - a) / 36)), r = o.r ?? 0.5, step = (b - a) / n; // slim dark bars between the panes; curtains and half-drawn blinds behind some of them
  if (!o.lit && !far) for (let i = 0; i < n; i++) { const t = (r * 97 + i * 0.37) % 1, l = a + i * step; if (t < 0.3) { mt(M.glass); const q = l + step * (0.25 + t), s = l + (t < 0.15 ? 0 : step - (q - l)), m = Math.max(2, Math.round((q - l) / 4)); for (let j = 0; j < m; j++) quad(s + ((q - l) * j) / m, s + ((q - l) * (j + 1)) / m, z0 + 0.5, z1, D + 0.3, col(j % 2 ? '#93a5a5' : '#a9b9b7'), col(j % 2 ? '#b9c7c4' : '#cbd6d2')); } else if (t > 0.86) { mt(M.smooth); quad(l, l + step, z1 - h * 0.3, z1, D + 0.5, col('#465053'), col('#30383b')); } }
  mt(M.smooth); for (let i = 1; i < n; i++) quad(a + i * step - 0.8, a + i * step + 0.8, z0, z1, D + 0.8, col(BAR));
  if (o.right && !far) tube(k, fp(f, b, z0, D), fp(f, b, z1, D), 1.1, BAR, 4);
}
/** A thin stone edge on top of a parapet, round a rectangle. */
export function coping(k, x, y, z, w, d, c = '#cfc9ba') { mt(M.smooth); loft(k, x, y, w + 2.4, d + 2.4, 0.01, 1, 0, [[z, 1.2, -1, shade(c, 0.6)], [z, 0, -0.5, shade(c, 0.75)], [z + 2, 0, 0.2, c], [z + 2, 5.6, 1, shade(c, 1.06)], [z - 1, 5.6, 0, shade(c, 0.7)]], null); }
