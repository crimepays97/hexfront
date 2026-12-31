// model-fit.js - what the modules of the workshop (fits.js, Bene 31.12.2026) look like on a soldier: every module that is bolted on is seen on the model.
// As model-level.js: the parts of model-tf.js are drawn as they are and the pieces of this file go over them with the same fine builder; a long or
// short barrel pulls the front half of the weapon longer or shorter. Coordinates as there: x forward, y sideways (+ = right), z up.
// Looks only: the rules never read this file. Pieces and colours chosen by the AI.
import { bar, Y, BLACK, DARK } from './model-tf.js';

const PLATE = '#474e56', PLATE_D = '#2b3036', RIM = '#8f9aa3', CANVAS = '#8b7b58', CANVAS_D = '#5d5239', BRASS = '#b9923a', TIP = '#b5351f';
const EXO = '#a4adb5', EXO_D = '#4f565d', JOINT = '#d0a53a', LENS = '#5fe3ff', GLASS = '#1a2530', WHITE = '#e8e6df', CROSS = '#c22b22';
const MOSS = ['#55603a', '#6d6a41', '#3f4a2c', '#7c7450', '#4a4f31'];
const sides = [-1, 1];

/** Which parts of the body a module is seen on ('gun' also stands for the launcher and the nozzle). */
const TOUCH = {
  long: ['gun'], short: ['gun'], ap: ['gun'], scope: ['gun'], drum: ['gun'], smart: ['gun', 'head'],
  light: ['chest'], heavy: ['chest', 'pelvis', 'thigh', 'shin', 'upper', 'head'], medkit: ['pelvis'], ghillie: ['chest', 'upper', 'head'],
  exo: ['chest', 'thigh', 'shin', 'upper', 'fore'], drone: ['chest'],
};
const partOf = (name) => name.replace(/-?1$/, '');
/** The modules of `fit` that change the part `name`, as a piece of its cache key ('' = the part stays as it is). A thrown bottle has no barrel: its weapon modules sit on the chest. */
export function fitTag(fit, name, mode) {
  if (!fit) return '';
  const part = partOf(name), ids = fit.split('.').filter((id) => { const t = TOUCH[id]; return t && (mode === 'throw' && t[0] === 'gun' && id !== 'smart' ? part === 'chest' : t.includes(part)); });
  return ids.length ? '#' + ids.join('.') : '';
}

/** How far a part reaches forward: a dry run of its draw function. */
function reach(draw) {
  let m = -1e9; const see = (p) => { if (p[0] > m) m = p[0]; };
  draw({ lite: false, dress() {}, fine(fn) { fn(); }, front: () => m, geometry() {}, hull: (p) => p.forEach(see), rings: (rs) => rs.forEach((r) => r.forEach(see)), tube: (p) => p.forEach(see), strap: (p) => p.forEach(see), leaf: (a, p, q) => [a, p, q].forEach(see), box: (x, y, z, L) => see([x + L / 2]), body: (cx) => see([cx]) });
  return m;
}
/** The same builder, but everything in front of x0 is k times as long. */
function stretch(b, x0, k) {
  const fx = (x) => (x > x0 ? x0 + (x - x0) * k : x), P = (p) => [fx(p[0]), ...p.slice(1)], o = Object.create(b);
  o.hull = (pts, c, cr) => b.hull(pts.map(P), c, cr);
  o.rings = (rs, c, cr) => b.rings(rs.map((r) => r.map(P)), c, cr);
  o.tube = (path, c, n, cr) => b.tube(path.map(P), c, n, cr);
  o.strap = (path, w, t, c, side) => b.strap(path.map(P), w, t, c, side);
  o.leaf = (a, p, q, c) => b.leaf(P(a), P(p), P(q), c);
  o.box = (x, y, z, L, W, H, c, bev) => { const a = fx(x - L / 2), e = fx(x + L / 2); b.box((a + e) / 2, y, z, e - a, W, H, c, bev); };
  o.body = (cx, cy, rows, c, sq, n) => b.body(fx(cx), cy, rows, c, sq, n);
  return o;
}
const rnd = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
/** Ragged leaves of a cloak hanging from the points `from` ([x, y, z]). */
function leaves(b, from, n, len, seed) {
  for (let i = 0; i < n; i++) {
    const [x, y, z] = from[i % from.length], a = rnd(seed + i) * 6.283, r = 0.25 + rnd(seed + i * 3) * 0.5, l = len * (0.6 + rnd(seed + i * 7) * 0.7);
    const p = [x + Math.cos(a) * r, y + Math.sin(a) * r, z - l], q = [x + Math.cos(a + 1.9) * r * 1.3, y + Math.sin(a + 1.9) * r * 1.3, z - l * 0.7];
    b.leaf([x, y, z + 0.2], p, q, MOSS[i % MOSS.length]);
  }
}

// ---------------------------------------------------------------- the pieces ----
function gunPieces(b, ids, mode) {
  const tube = mode === 'tube', y = tube ? 2.4 : Y, top = tube ? 10.45 : 8.05;
  if (ids.has('scope')) { // a long scope on two mounts
    for (const x of [3.0, 6.4]) b.box(x, y, top - 0.1, 0.5, 0.7, 0.8, BLACK, 0.08);
    bar(b, 1.6, 8.0, top + 1.1, 0.5, BLACK, y, 12); b.tube([[7.6, y, top + 1.1, 0.5], [8.4, y, top + 1.1, 0.78], [9.6, y, top + 1.1, 0.78]], BLACK, 12, 40); b.tube([[0.6, y, top + 1.1, 0.66], [1.6, y, top + 1.1, 0.5]], BLACK, 12, 40);
    bar(b, 9.6, 9.67, top + 1.1, 0.64, '#58c9e8', y, 12);
  }
  if (ids.has('smart')) { // a boxy sight with a glowing window and a cable
    const x = ids.has('scope') ? 11.2 : 5.4;
    b.box(x, y, top, 2.0, 1.0, 1.15, DARK, 0.14); b.box(x + 1.02, y, top + 0.22, 0.06, 0.7, 0.7, LENS, 0.02); b.box(x - 0.4, y, top + 1.15, 0.9, 0.5, 0.22, EXO_D, 0.05);
    b.fine(() => b.tube([[x - 1.0, y, top + 0.6, 0.07], [x - 1.9, y + 0.2, top + 0.2, 0.07], [x - 2.6, y, top - 0.5, 0.07]], BLACK, 5));
  }
  if (tube) return;
  if (ids.has('drum')) { b.tube([[2.2, Y - 0.62, 4.2, 1.3], [2.2, Y + 0.62, 4.2, 1.3]], DARK, 14, 40); b.tube([[2.2, Y - 0.7, 4.2, 0.45], [2.2, Y + 0.7, 4.2, 0.45]], EXO_D, 10, 40); }
  if (ids.has('ap')) { // brass rounds with red tips at the side of the magazine well
    b.box(1.3, Y + 0.62, 5.0, 2.6, 0.24, 1.0, CANVAS_D, 0.06);
    for (let i = 0; i < 4; i++) { b.tube([[0.4 + i * 0.62, Y + 0.82, 4.95, 0.2], [0.4 + i * 0.62, Y + 0.82, 5.85, 0.2]], BRASS, 8, 40); b.tube([[0.4 + i * 0.62, Y + 0.82, 5.85, 0.2], [0.4 + i * 0.62, Y + 0.82, 6.25, 0.05]], TIP, 8, 40); }
  }
}
function chestPieces(b, ids, mode, sh) {
  if (ids.has('heavy')) { // a thick slab over the breast and the back, a collar round the throat
    b.hull([[1.5, 10.6], [1.95, 11.3], [2.0, 13.2], [1.5, 14.35]].flatMap(([w, z]) => sides.flatMap((s) => [[1.1, s * w, z], [2.62, s * (w - 0.2), z], [2.86, s * w * 0.5, z]])), PLATE, 22);
    b.hull([[1.6, 10.6], [2.0, 11.3], [2.05, 13.3], [1.5, 14.4]].flatMap(([w, z]) => sides.flatMap((s) => [[-1.0, s * w, z], [-2.45, s * (w - 0.2), z], [-2.66, s * w * 0.5, z]])), PLATE, 22);
    b.body(0.15, 0, [[14.3, 3.5, 3.5], [15.0, 3.2, 3.25, 0.05], [15.45, 3.0, 3.1, 0.1]], PLATE_D, 0.9, 14);
    b.box(2.86, 0, 12.2, 0.12, 1.5, 0.5, RIM, 0.04); b.fine(() => { for (const s of sides) for (const z of [11.0, 13.6]) b.box(2.7, s * 1.25, z, 0.14, 0.26, 0.26, RIM, 0.04); });
    for (const s of sides) b.box(0.05, s * 2.5, 10.9, 2.3, 0.5, 2.6, PLATE_D, 0.16);
  }
  if (ids.has('light')) { // no plates: two crossed canvas straps and a small pouch
    b.strap([[1.75, 1.6, 14.3], [2.2, 0.4, 12.6], [1.9, -1.7, 10.9]], 0.5, 0.16, CANVAS);
    b.strap([[-1.6, 1.6, 14.3], [-2.0, 0.4, 12.6], [-1.75, -1.7, 10.9]], 0.5, 0.16, CANVAS);
    b.box(2.2, -1.05, 10.9, 0.6, 1.2, 1.1, CANVAS_D, 0.14);
  }
  if (ids.has('exo')) { // a spine of metal with a power pack and two shoulder joints
    b.tube([[-2.5, 0, 10.4, 0.3], [-2.75, 0, 12.4, 0.34], [-2.5, 0, 14.6, 0.3]], EXO, 8, 40);
    b.box(-3.0, 0, 11.5, 1.0, 2.0, 2.0, EXO_D, 0.2); b.box(-3.52, 0, 12.6, 0.06, 0.9, 0.3, LENS, 0.02);
    for (const s of sides) { b.tube([[-2.4, 0, 14.4, 0.2], [-1.2, s * 1.6, 15.0, 0.2], [0, s * 2.6, 14.9, 0.22]], EXO, 6, 40); b.tube([[0, s * 2.55, 14.9, 0.52], [0, s * 3.05, 14.9, 0.52]], JOINT, 10, 40); }
  }
  if (ids.has('ghillie')) leaves(b, [[-1.6, -1.7, 14.6], [-1.9, 0, 14.4], [-1.6, 1.7, 14.6], [1.4, -1.8, 14.3], [1.4, 1.8, 14.3], [-2.1, -0.9, 12.6], [-2.1, 0.9, 12.6], [1.9, 0, 13.4], [0, -2.3, 13.2], [0, 2.3, 13.2]], b.lite ? 20 : 60, 2.6, 11);
  if (ids.has('drone')) { // a small quadcopter over the right shoulder
    const x = -1.2, y = 4.4, z = 20.4;
    b.box(x, y, z, 1.7, 1.2, 0.55, DARK, 0.16); b.box(x + 0.9, y, z + 0.1, 0.08, 0.5, 0.36, LENS, 0.02);
    for (const i of sides) for (const j of sides) { b.tube([[x, y, z + 0.3, 0.1], [x + i * 1.5, y + j * 1.5, z + 0.45, 0.1]], EXO_D, 5); b.tube([[x + i * 1.5, y + j * 1.5, z + 0.5, 1.05], [x + i * 1.5, y + j * 1.5, z + 0.56, 1.05]], '#30343a', 10, 40); }
  }
  if (mode === 'throw') { // the bottle thrower: a sling over the shoulder, or a row of bottles ready on the chest
    if (ids.has('long')) { b.strap([[1.8, -1.5, 14.3], [2.3, 0.2, 12.4], [1.9, 1.7, 10.8]], 0.36, 0.14, '#4a3524'); b.box(2.25, 1.35, 10.9, 0.5, 0.9, 1.3, '#4a3524', 0.12); }
    if (ids.has('short')) for (let i = -1; i <= 1; i++) { b.tube([[2.35, i * 0.95, 11.3, 0.36], [2.35, i * 0.95, 12.5, 0.36], [2.35, i * 0.95, 13.0, 0.16]], '#5a7a3c', 8, 40); b.box(2.35, i * 0.95, 13.0, 0.16, 0.16, 0.5, WHITE, 0.03); }
  }
}
function pelvisPieces(b, ids) {
  if (ids.has('heavy')) b.hull([[1.3, -1.0, 9.5], [1.3, 1.0, 9.5], [1.75, -0.95, 9.5], [1.75, 0.95, 9.5], [1.65, -0.4, 7.5], [1.65, 0.4, 7.5], [1.3, -0.4, 7.5], [1.3, 0.4, 7.5]], PLATE, 25);
  if (ids.has('medkit')) { b.box(-0.2, 2.75, 8.0, 1.8, 0.9, 1.9, WHITE, 0.16); b.box(-0.2, 3.22, 8.8, 1.1, 0.05, 0.34, CROSS, 0.01); b.box(-0.2, 3.22, 8.42, 0.34, 0.05, 1.1, CROSS, 0.01); }
}
function thighPieces(b, ids, side) {
  const y = side * 1.08;
  if (ids.has('heavy')) b.hull([[8.2, 0.85, 1.75], [7.2, 1.0, 1.95], [6.0, 0.9, 1.85], [5.4, 0.6, 1.65]].flatMap(([z, w, x]) => [[x - 0.6, y - w, z], [x - 0.6, y + w, z], [x, y - w * 0.5, z], [x, y + w * 0.5, z]]), PLATE, 25);
  if (ids.has('exo')) { const o = y + side * 1.25; b.tube([[0, o, 8.6, 0.2], [0.1, o, 5.3, 0.2]], EXO, 6, 40); b.tube([[0, o - 0.26, 8.6, 0.42], [0, o + 0.26, 8.6, 0.42]], JOINT, 10, 40); b.fine(() => b.strap([[1.0, y + 0.9, 6.9], [0, y + side * 1.2, 6.9], [-1.1, y, 6.9]], 0.3, 0.1, EXO_D, [0, 0, 1])); }
}
function shinPieces(b, ids, side) {
  const y = side * 1.08;
  if (ids.has('heavy')) b.hull([[3.7, 0.8, 1.45], [3.0, 0.85, 1.5], [1.6, 0.62, 1.4]].flatMap(([z, w, x]) => [[x - 0.6, y - w, z], [x - 0.6, y + w, z], [x, y - w * 0.4, z], [x, y + w * 0.4, z]]), PLATE, 25);
  if (ids.has('exo')) { const o = y + side * 0.95; b.tube([[0.1, o, 5.0, 0.2], [0, o, 1.4, 0.2]], EXO, 6, 40); b.tube([[0.1, o - 0.26, 5.0, 0.42], [0.1, o + 0.26, 5.0, 0.42]], JOINT, 10, 40); }
}
function upperPieces(b, ids, side, sh) {
  const y0 = side * 2.45, oy = (d) => y0 + side * d;
  if (ids.has('heavy')) { // a broad pauldron in two plates, the side's colour on its edge
    for (const [z0, z1, o0, o1, hx, c] of [[12.5, 13.6, 1.36, 1.44, 1.2, PLATE_D], [13.4, 15.3, 1.66, 0.8, 1.32, PLATE]]) b.hull([[z0, o0, hx], [(z0 + z1) / 2, (o0 + o1) / 2 + 0.12, hx + 0.05], [z1, o1, hx * 0.86]].flatMap(([z, o, x]) => [[x, oy(o * 0.72), z], [-x, oy(o * 0.72), z], [x * 0.55, oy(o), z], [-x * 0.55, oy(o), z], [x, oy(-0.2), z + 0.1], [-x, oy(-0.2), z + 0.1]]), c, 28);
    b.strap([[1.3, oy(1.1), 13.5], [0.65, oy(1.7), 13.5], [-0.65, oy(1.7), 13.5], [-1.3, oy(1.1), 13.5]], 0.26, 0.14, sh.C, [0, 0, 1]);
  }
  if (ids.has('exo')) b.tube([[0, oy(1.3), 14.7, 0.18], [0, oy(1.25), 11.6, 0.18]], EXO, 6, 40);
  if (ids.has('ghillie')) leaves(b, [[0, oy(0.9), 15.1], [0.8, oy(0.8), 14.6], [-0.8, oy(0.8), 14.6], [0, oy(1.2), 13.6]], b.lite ? 6 : 16, 2.2, 31 + side);
}
function forePieces(b, ids, side) {
  const y = side * 2.45, oy = (d) => y + side * d;
  if (ids.has('exo')) { b.tube([[0, oy(1.05), 11.2, 0.18], [0, oy(0.95), 8.2, 0.18]], EXO, 6, 40); b.tube([[0, oy(0.8), 11.3, 0.4], [0, oy(1.3), 11.3, 0.4]], JOINT, 10, 40); }
}
function headPieces(b, ids) {
  if (ids.has('heavy')) { // a visor of armoured glass and a guard for the nape
    b.hull([[1.55, -1.25, 16.9], [1.55, 1.25, 16.9], [2.25, -0.95, 16.7], [2.25, 0.95, 16.7], [2.2, -0.9, 15.3], [2.2, 0.9, 15.3], [1.55, -1.3, 15.2], [1.55, 1.3, 15.2]], GLASS, 30);
    b.box(2.02, 0, 16.86, 0.6, 2.5, 0.2, PLATE, 0.06);
    b.hull([[-1.2, -1.5, 16.2], [-1.2, 1.5, 16.2], [-1.9, -1.2, 16.0], [-1.9, 1.2, 16.0], [-1.7, -1.3, 14.9], [-1.7, 1.3, 14.9], [-1.1, -1.5, 15.0], [-1.1, 1.5, 15.0]], PLATE, 30);
  }
  if (ids.has('smart')) { b.box(1.95, 0.62, 16.2, 0.5, 0.6, 0.5, DARK, 0.08); b.box(2.22, 0.62, 16.26, 0.05, 0.4, 0.36, LENS, 0.02); b.fine(() => b.tube([[1.7, 0.95, 16.4, 0.07], [0.6, 1.45, 16.7, 0.07], [-0.6, 1.4, 16.3, 0.07]], BLACK, 5)); }
  if (ids.has('ghillie')) leaves(b, [[0.2, 0, 18.3], [1.1, -0.9, 17.7], [1.1, 0.9, 17.7], [-1.0, -1.0, 17.8], [-1.0, 1.0, 17.8], [-1.5, 0, 17.2], [0, -1.5, 17.3], [0, 1.5, 17.3]], b.lite ? 10 : 30, 1.9, 53);
}

/** The draw function of one rigid part of a man with a fit: the usual part (already in the cloth of its level), the modules over it.
 *  mode: how he holds his weapon (model-soldier.js), grip: where his hand holds it (x). */
export function fitPart(fit, name, draw, sh, mode, grip = 2) {
  const tag = fitTag(fit, name, mode); if (!tag) return draw;
  const ids = new Set(tag.slice(1).split('.')), part = partOf(name), side = name.endsWith('-1') ? -1 : 1;
  return (b) => {
    if (part === 'gun') {
      const k = ids.has('long') ? 1.3 : ids.has('short') ? 0.72 : 1;
      if (k !== 1) { const m = reach(draw), x0 = grip + (m - grip) * 0.45; draw(stretch(b, x0, k)); } else draw(b);
      gunPieces(b, ids, mode); return;
    }
    draw(b);
    if (part === 'chest') chestPieces(b, ids, mode, sh);
    else if (part === 'pelvis') pelvisPieces(b, ids);
    else if (part === 'thigh') thighPieces(b, ids, side);
    else if (part === 'shin') shinPieces(b, ids, side);
    else if (part === 'upper') upperPieces(b, ids, side, sh);
    else if (part === 'fore') forePieces(b, ids, side);
    else if (part === 'head') headPieces(b, ids);
  };
}
