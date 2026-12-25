// model-wall.js - the field works (units 'bag' and 'hes'): one block of sandbags or HESCO per grid cell. A block reaches from the middle of its cell towards every
// neighbour (wallLinks in wall.js), so rows, corners, T-pieces and slanted runs close without a gap and run up to the pit of a gun. Looks only.
// Units are model units (one cell = 100 field units = 30.2), x along the field, y across, z height. Every shape is computed once per set of arms (solid).
import { solid, PAL, ROLL } from './model-parts.js';
import { DIRS } from './wall.js';

const CELL = 100 / ROLL, HALF = CELL / 2, ROW = 2.75;
const hsh = (a, b = 0, c = 0) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); };
const armsOf = (mask) => DIRS.map(([x, y], i) => ({ i, on: (mask >> i) & 1, a: Math.atan2(y, x), len: HALF * Math.hypot(x, y) })).filter((q) => q.on);
const TONES = [PAL.BAG, PAL.BAG_D, PAL.BAG_L, PAL.BAG];

/** One sandbag, never quite like the next one. */
function bag(p, x, y, z, ang, L, W, k) {
  p.bag(x + (hsh(k, 1) - 0.5) * 0.45, y + (hsh(k, 2) - 0.5) * 0.45, z, ang + (hsh(k, 3) - 0.5) * 0.16, TONES[Math.floor(hsh(k, 4) * 4)], L * (0.97 + 0.08 * hsh(k, 5)), W, 3.15);
}
/** Two courses across the wall, two along it: the lower ones carry, the upper ones make the parapet. The joints of every course lie over the bags below. */
function bagArm(p, { i, a, len }, f, seed) {
  const n3 = Math.round(len / 5.79), n2 = Math.round(len / 8.68), s3 = len / n3, s2 = len / n2, open = f.open >> i & 1, gun = f.guns >> i & 1, seam = !open && (gun || i < 4 || (f.other >> i & 1));
  p.at(0, 0, a, 0, () => {
    let k = seed * 100 + i * 31;
    for (let j = 0; j < n3; j++) bag(p, (j + 0.5) * s3, 0, 0, Math.PI / 2, 11.6, s3 + 0.5, k++);
    for (let j = 1; j < n3 + (seam ? 1 : 0); j++) bag(p, j * s3, 0, ROW, Math.PI / 2, 10.2, s3 + 0.5, k++);
    for (let j = 0; j < n2; j++) bag(p, (j + 0.5) * s2 - (open && j === n2 - 1 ? 0.8 : 0), 0, ROW * 2, 0, s2 + 0.7, 7.4, k++);
    for (let j = 1; j < n2 + (seam ? 1 : 0); j++) bag(p, j * s2 - (open && j === n2 - 1 ? 0.6 : 0), 0, ROW * 3, 0, s2 + 0.5, 6.4, k++);
    if (open) { bag(p, len + 1.6, 2.6, 0, 0.5, 8, 5, k++); bag(p, len - 1.2, -6.6, 0, 0.2, 7.6, 4.8, k++); } // the end runs out on the ground
    if (gun) for (let r = 0; r < 3; r++) for (let j = 0; j < 3 - r; j++) bag(p, len + 3.6 + j * 5, 0, ROW * r, Math.PI / 2, 11 - r, 5.9, k++); // steps down into the pit of the gun
  });
}
/** A wire basket lined with felt and filled with earth: the middle one of a block, and one or more per arm. */
function basket(p, x, len, seed) {
  const W = 11.8, H = 11.4, L = len - 0.3, col = hsh(seed, 7) < 0.5 ? '#b3a07a' : '#a99670', wire = '#6d6b60';
  p.bev(x, 0, L, W, 0, H, col, 0.35);
  p.slab([x - L / 2 + 0.5, x + L / 2 - 0.5, -W / 2 + 0.5, W / 2 - 0.5, H - 0.1], [x - L * 0.28, x + L * 0.28, -W * 0.26, W * 0.26, H + 0.9 + 0.5 * hsh(seed, 8)], PAL.EARTH);
  p.disc(x + L * 0.2 * (hsh(seed, 9) - 0.5), 1.5, H + 0.6, 0.8, 0.9, PAL.EARTH_D, 5, 0.4);
  const n = Math.max(3, Math.round(L / 2.9));
  for (const s of [-1, 1]) {
    for (let j = 0; j <= n; j++) p.box(x - L / 2 + (L * j) / n, s * (W / 2 + 0.05), 0.24, 0.24, 0, H + (j === 0 || j === n ? 0.7 : 0.1), wire);
    for (let j = 1; j <= 4; j++) p.box(x, s * (W / 2 + 0.05), L, 0.2, (H * j) / 4 - 0.15, 0.24, wire);
  }
  for (const s of [-1, 1]) { p.box(x + s * (L / 2 - 0.1), 0, 0.26, W, H - 0.1, 0.28, wire); for (let j = 1; j < 4; j++) p.box(x + s * (L / 2 + 0.02), -W / 2 + (W * j) / 4, 0.2, 0.24, 0, H, wire); }
}
function hesArm(p, { i, a, len }, f, seed) {
  const from = CELL / 6, n = Math.max(1, Math.round((len - from) / (CELL / 3))), l = (len - from) / n, gun = f.guns >> i & 1, open = f.open >> i & 1;
  p.at(0, 0, a, 0, () => {
    for (let j = 0; j < n; j++) basket(p, from + (j + 0.5) * l, l, seed * 10 + i * 3 + j);
    let k = seed * 100 + i * 31;
    if (gun) for (let r = 0; r < 4; r++) for (let j = 0; j < 3 - Math.min(2, r); j++) bag(p, len + 2.9 + j * 5.4 + (r === 3 ? -0.6 : 0), 0, ROW * r, Math.PI / 2, 11.4 - r * 0.8, 6.1, k++); // sandbags close the gap to the pit of the gun
    if (open) { bag(p, len + 3, 1.4, 0, 1.3, 8.6, 5.2, k++); bag(p, len + 2.6, -3.6, 0, 1.7, 8.2, 5, k++); }
  });
}

/** look: "mask.guns.open.other.shield.variant" (numbers), made by wallLook. */
export function buildWall({ g, mat, S, kind, look }) {
  const [mask, guns, open, other, shield, v] = (look || '68.0.68.0.0.0').split('.').map(Number), f = { guns, open, other }, arms = armsOf(mask);
  solid(g, mat, S, 0, `wall-${kind}-${mask}.${guns}.${open}.${other}.${shield}.${v}`, null, (p) => {
    if (kind === 'hes') {
      const first = arms[0], ang = arms.length === 2 && ((arms[1].i - first.i) & 3) ? (first.a + arms[1].a) / 2 : first.a; // at a bend the middle one turns half way
      p.at(0, 0, ang, 0, () => basket(p, 0, CELL / 3 + 0.3, v + 5));
      for (const q of arms) hesArm(p, q, f, v + 1);
    } else {
      const bend = !arms.some((q) => (mask >> ((q.i + 4) & 7)) & 1), a0 = arms[0].a;
      for (const q of arms) bagArm(p, q, f, v + 1);
      if (bend) for (let r = 0; r < 4; r++) bag(p, 0, 0, ROW * r, a0 + (r % 2 ? 0.8 : -0.75), 11.6 - r * 0.7, 9.4 - r * 0.5, v * 9 + r + 700); // a corner is rounded off
      else { bag(p, 0, 0, ROW, a0 + Math.PI / 2, 10.2, 6.2, v * 9 + 701); bag(p, 0, 0, ROW * 3, a0, 9, 6.4, v * 9 + 702); }
    }
    if (shield) for (const q of armsOf(shield)) p.at(0, 0, q.a, 0, () => { for (let r = 0, k = v * 50 + 900; r < 4; r++) for (let j = 0; j < 2; j++) bag(p, 8.4 + j * 6.2 - (r % 2) * 1.4, 0, ROW * r, r < 2 ? Math.PI / 2 : 0, r < 2 ? 9.8 : 7.4, 6.2, k++); }); // a short breastwork for the man beside a wall that runs to the rear
  });
  return {};
}
