// model-fort-kit.js - shared pieces of the faction emplacements (model-fort-krasny/cartel/freedom.js): the seated gunner, logs,
// field stones, tyres, wheels, cinder blocks, drums, pennants. Terra Firma keeps its own models (model-mg/pak/artillery.js).
// Looks only. Units are field units: x forward, y sideways, z height.
import * as THREE from 'three';
import { PAL, noShadow } from './model-parts.js';
import { buildSoldier, poseSoldier } from './model-soldier.js';

export const GZ = 0.5; // the ground surface of an emplacement

const rnd = (n) => { const v = Math.sin(n * 91.7 + 13.1) * 43758.5453; return v - Math.floor(v); }; // the same "chance" every time

/** A man sitting at (x, y) with his hands at the two grips [x, y, z] (field units of tg); seatTop = height of what he sits on. */
export function seatGunner({ tg, mat, S, sh, crew, x, y = 0, seatTop = GZ + 2.6, grips }) {
  const man = new THREE.Group(), lean = new THREE.Group(), drop = 6.8, mz = seatTop - drop;
  man.position.set(x * S, mz * S, y * S);
  man.userData.crew = true; // a wreck has no crew (buildWreck)
  man.add(lean); tg.add(man);
  const d = buildSoldier({ g: lean, mat, S, sh, armed: false, weapon: crew, grip: grips.map(([gx, gy, gz]) => [gx - x, gy - y, gz - mz]) });
  noShadow(lean);
  poseSoldier(d, 0, 0, 0, 0, 0.3, 0.5, false);
  for (const l of d.legs) { l.hip.rotation.z = 1.4; l.knee.rotation.z = -0.55; l.foot.rotation.z = -0.85; l.hip.rotation.y = -0.28 * l.side; }
  return { d, lean };
}

/** A man at (x, y, z) turned by ang, hands at grip (relative to himself, as in model-artillery.js). */
export function standMan({ tg, mat, S, sh, crew, x, y, z = 0.6, ang = 0, grip }) {
  const G = new THREE.Group(), lean = new THREE.Group();
  G.position.set(x * S, z * S, y * S); G.rotation.y = -ang; G.add(lean); tg.add(G);
  const d = buildSoldier({ g: lean, mat, S, sh, armed: false, weapon: crew, grip });
  noShadow(lean); lean.userData.crew = true;
  poseSoldier(d, 0, 0, 0, 0, 0.3, 0.5, false);
  return { d, lean };
}

/** Trodden ground of a pit: an outer and an inner disc with a few flat patches (straw, oil, gravel). */
export function ground(b, R, outer, inner, patch, n = 9) {
  b.disc(0, 0, 0, GZ, R, outer, 14, R * 0.93);
  b.disc(0, 0, GZ, 0.1, R * 0.74, inner, 12);
  for (let i = 0; i < n; i++) {
    const a = rnd(i) * 6.28, r = (0.25 + rnd(i + 40) * 0.55) * R;
    b.disc(Math.cos(a) * r, Math.sin(a) * r, GZ + 0.1 + (i % 3) * 0.02, 0.06, 0.6 + rnd(i + 80) * 1.4, patch, 6);
  }
}

/** A round timber from p0 to p1 with the lighter cut faces at both ends. */
export function log(b, p0, p1, r, col, cut) {
  const d = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]], L = Math.hypot(...d) || 1, u = d.map((v) => v / L);
  b.tube(p0, p1, r, r * 0.94, col, 7);
  for (const [p, s] of [[p0, -1], [p1, 1]]) b.tube(p, [p[0] + u[0] * s * 0.14, p[1] + u[1] * s * 0.14, p[2] + u[2] * s * 0.14], r * 0.7, r * 0.7, cut, 7);
}

/** An irregular field stone resting on z. */
export function stone(b, x, y, z, s, seed, col) {
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = (i % 5) * 1.2566 + (i < 5 ? 0 : 0.6), top = i >= 5, r = s * (top ? 0.62 : 0.95) * (0.75 + rnd(seed * 17 + i) * 0.5);
    pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r, z + (top ? s * (0.75 + rnd(seed * 31 + i) * 0.35) : rnd(seed + i) * 0.2)]);
  }
  pts.push([x + (rnd(seed) - 0.5) * s * 0.4, y + (rnd(seed + 1) - 0.5) * s * 0.4, z + s * 1.15]);
  b.hull(pts, col);
}

/** A tyre lying flat (axle up) with its centre at (x, y), from z up by h. */
export function flatTyre(b, x, y, z, R, col = '#22221f', h = R * 0.55) {
  const n = 10, t = h / 2, ri = R - t;
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * Math.PI) / n, c = ((i + 1) * 2 * Math.PI) / n;
    b.tube([x + Math.cos(a) * ri, y + Math.sin(a) * ri, z + t], [x + Math.cos(c) * ri, y + Math.sin(c) * ri, z + t], t, t, col, 6);
  }
}

/** A road wheel standing upright, axle along y: tyre, rim disc, hub and wheel nuts. */
export function roadWheel(b, x, y, z, R, rim, tyre = '#1f201d', w = R * 0.55) {
  const n = 12, t = R * 0.2, ri = R - t, s = Math.sign(y) || 1;
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * Math.PI) / n, c = ((i + 1) * 2 * Math.PI) / n;
    b.tube([x + Math.cos(a) * ri, y, z + Math.sin(a) * ri], [x + Math.cos(c) * ri, y, z + Math.sin(c) * ri], t, t, tyre, 6);
    b.tube([x + Math.cos(a) * ri, y - w * 0.3, z + Math.sin(a) * ri], [x + Math.cos(c) * ri, y - w * 0.3, z + Math.sin(c) * ri], t * 0.7, t * 0.7, tyre, 5);
  }
  b.tube([x, y - w * 0.3, z], [x, y + s * 0.15, z], ri, ri, rim, 12);
  b.tube([x, y + s * 0.15, z], [x, y + s * 0.7, z], R * 0.22, R * 0.16, PAL.STEEL, 8);
  for (let i = 0; i < 5; i++) { const a = i * 1.2566; b.tube([x + Math.cos(a) * R * 0.4, y + s * 0.15, z + Math.sin(a) * R * 0.4], [x + Math.cos(a) * R * 0.4, y + s * 0.4, z + Math.sin(a) * R * 0.4], R * 0.06, R * 0.06, PAL.GUN, 6); }
}

/** A wooden spoked wheel standing upright, axle along y: felloes with an iron tyre, twelve spokes, hub. */
export function spokedWheel(b, x, y, z, R, wood = '#7a5c36', iron = '#2f3436') {
  const n = 14, s = Math.sign(y) || 1;
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * Math.PI) / n, c = ((i + 1) * 2 * Math.PI) / n;
    b.tube([x + Math.cos(a) * R, y, z + Math.sin(a) * R], [x + Math.cos(c) * R, y, z + Math.sin(c) * R], R * 0.07, R * 0.07, iron, 6);
    b.tube([x + Math.cos(a) * R * 0.88, y, z + Math.sin(a) * R * 0.88], [x + Math.cos(c) * R * 0.88, y, z + Math.sin(c) * R * 0.88], R * 0.09, R * 0.09, wood, 6);
  }
  for (let i = 0; i < 12; i++) { const a = (i * 2 * Math.PI) / 12; b.tube([x, y, z], [x + Math.cos(a) * R * 0.86, y, z + Math.sin(a) * R * 0.86], R * 0.055, R * 0.045, wood, 5); }
  b.tube([x, y - 0.6, z], [x, y + 0.6, z], R * 0.2, R * 0.2, wood, 8);
  b.tube([x, y + s * 0.6, z], [x, y + s * 1.0, z], R * 0.11, R * 0.09, iron, 8);
}

/** A concrete block with its two holes, lying along ang. */
export function cinder(b, x, y, z, ang, col = '#9a958a', hole = '#4a4740') {
  b.at(x, y, ang, z, (q) => { q.bev(0, 0, 5.2, 2.8, 0, 2.5, col, 0.14); for (const o of [-1.2, 1.2]) q.box(o, 0, 1.7, 1.5, 2.48, 0.06, hole); });
}

/** An upright drum with two rolled rings and a lid. */
export function drum(b, x, y, z, col, r = 2.6, h = 6.4) {
  b.disc(x, y, z, h, r, col, 12);
  for (const f of [0.3, 0.68]) b.disc(x, y, z + h * f, 0.4, r * 1.07, col, 12);
  b.disc(x, y, z + h, 0.2, r * 0.9, PAL.STEEL, 12); b.disc(x + r * 0.45, y, z + h + 0.2, 0.2, 0.45, PAL.GUN, 6);
}

/** A pole with a pennant in the team colour. */
export function pennant(b, x, y, h, col, pole = PAL.WOOD_D, len = 6) {
  b.tube([x, y, GZ], [x, y, h], 0.3, 0.22, pole, 6);
  b.hull([[x, y, h - 0.3], [x, y, h - 4.2], [x, y + len, h - 2.2], [x + 0.3, y, h - 0.3], [x + 0.3, y, h - 4.2], [x + 0.3, y + len, h - 2.2]], col);
}

/** Spent cases strewn around (x, y). */
export function brass(b, x, y, n, col = PAL.BRASS, r = 0.33) {
  for (let i = 0; i < n; i++) {
    const px = x + (rnd(i + 7) - 0.5) * 4.4, py = y + (rnd(i + 19) - 0.5) * 3.6, a = rnd(i + 3) * 6.28, h = i % 4 === 0 ? r : 0;
    b.tube([px, py, GZ + r + h], [px + Math.cos(a) * r * 2.8, py + Math.sin(a) * r * 2.8, GZ + r + h], r, r, col, 6);
  }
}

/** An ammunition belt along path (field points), cartridges in links. */
export function ammoBelt(bp, path, n = 9, link = PAL.STEEL) {
  const at = (f) => {
    const s = f * (path.length - 1), i = Math.min(path.length - 2, Math.floor(s)), k = s - i, a = path[i], c = path[i + 1];
    return [a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k, a[2] + (c[2] - a[2]) * k];
  };
  for (let i = 0; i < n; i++) {
    const [x, y, z] = at(i / (n - 1));
    bp.tube([x - 0.55, y, z], [x + 0.55, y, z], 0.32, 0.32, PAL.BRASS, 6);
    bp.tube([x + 0.55, y, z], [x + 0.95, y, z], 0.32, 0.16, PAL.GUN, 6);
    bp.box(x - 0.1, y, 0.4, 0.45, z - 0.5, 0.3, link);
  }
}

/** The pose of a machine-gun nest: the gunner shakes with the shot, the belt jumps towards the feed. All from u.rc. */
export const mgPose = (lean, belt, S) => (u = {}) => {
  const k = u.rc || 0;
  lean.rotation.z = 0.05 * k; lean.rotation.x = -0.03 * k; lean.position.y = 0.25 * k * S;
  if (belt) { belt.position.set(-0.9 * k * S, 0.35 * k * S, 0); belt.rotation.z = 0.025 * k; }
};

/** The higher research levels of a howitzer make the whole emplacement bigger (as in model-artillery.js; not on a roof). */
export function grow(g, lv, scales) {
  const w = new THREE.Group();
  for (const c of [...g.children]) w.add(c);
  w.scale.setScalar(scales[Math.min(lv, 3)]); g.add(w);
}
