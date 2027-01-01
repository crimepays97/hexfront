// model-vip-cars.js - the cars of the VIPs (vip.js), one per faction (Bene 01.01.2027): Terra Magnum's President in a white open four-door in the manner of an American
// state convertible of 1961, with flags on its wings; the Oil baron of Krasny Vektor in an armoured SUV; the Comandante of Nunca Voltar in the long Swedish-looking hatchback
// of the map Vostokgorod (ost/cars.js `hatch`: its outline is taken from there and refined). La Familia keeps model-suv.js. No badges, no real names.
// The bodies are smooth skins over cross-sections, with cut-out wheel arches and doors that are pieces of the same skin. 10 model units = 1 m.
// Units: field units as in model-suv.js: x forward, y sideways, z height.
import * as THREE from 'three';
import { pivotGroup } from './model-tank.js';
import { solid } from './model-parts.js';
import * as K from './model-kit.js';
import { LOGO } from './faction-logos.js';
import { buildSoldier, poseSoldier } from './model-soldier.js';
import { PERF } from './perf.js';

const both = [-1, 1], TRIM = '#0a0a0b', GLASS = '#1a252c', RUB = '#141415', LED = '#f6f2df', AMBER = '#c9761f', RED = '#9c1f18', PLATE = '#d9d6c8', STEEL = '#3a3d41', GOLD = '#c9a24a';
const lerp = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const at = (t, x) => { if (x <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (x <= t[i][0]) return lerp(t[i - 1][1], t[i][1], (x - t[i - 1][0]) / (t[i][0] - t[i - 1][0] || 1)); return t[t.length - 1][1]; };
const range = (a, b, step) => { const n = Math.max(1, Math.ceil((b - a) / step)); return Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n)); };

/** A smooth skin over rows of points [x, y, z]; it looks away from ref(p) as a whole (inn: towards it), edges sharper than about 35 degrees stay sharp. pick(i, k): colour of a patch, null = a hole. */
function skin(p, S, rows, pick, { ref = (q) => [clamp(q[0], -18, 18), 0, 6], inn = false } = {}) {
  const n = rows.length - 1, m = rows[0].length - 1, V = rows.map((r) => r.map((q) => new THREE.Vector3(...q))), F = [], a = new THREE.Vector3(), b = new THREE.Vector3(), by = new Map(); let vote = 0;
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) {
    const q = [V[i][k], V[i][k + 1], V[i + 1][k + 1], V[i + 1][k]], N = new THREE.Vector3().crossVectors(a.subVectors(q[2], q[0]), b.subVectors(q[3], q[1])), area = N.length();
    if (area > 1e-9) N.divideScalar(area);
    const c = q[0].clone().add(q[1]).add(q[2]).add(q[3]).multiplyScalar(0.25), away = N.dot(c.clone().sub(new THREE.Vector3(...ref(c.toArray())))) * (inn ? -1 : 1);
    vote += away * area; F.push({ q, N, area, ix: [[i, k], [i, k + 1], [i + 1, k + 1], [i + 1, k]] });
  }
  const turn = vote < 0; if (turn) for (const f of F) f.N.negate(); // one answer for the whole skin: a groove in it faces the right way too
  const face = (i, k) => (i < 0 || k < 0 || i >= n || k >= m ? null : F[i * m + k]);
  F.forEach((f, j) => {
    const col = pick(Math.floor(j / m), j % m); if (!col || f.area < 1e-9) return;
    const Nn = f.ix.map(([i, k]) => { const s = new THREE.Vector3(); for (const o of [face(i - 1, k - 1), face(i - 1, k), face(i, k - 1), face(i, k)]) if (o && o.N.dot(f.N) > 0.82) s.addScaledVector(o.N, o.area); return s.lengthSq() > 1e-12 ? s.normalize() : f.N; });
    const o = by.get(col) ?? by.set(col, { P: [], N: [] }).get(col);
    for (const e of turn ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) { const v = f.q[e], w = Nn[e]; o.P.push(v.x * S, v.z * S, v.y * S); o.N.push(w.x, w.z, w.y); } // (x, z, y) mirrors the winding
  });
  for (const [col, o] of by) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(o.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(o.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((o.P.length / 3) * 2), 2)); p.c.raw(g, col); }
}
const line = (p, pts, r, col, n = 6) => { for (let i = 0; i + 1 < pts.length; i++) p.c.rod(pts[i], pts[i + 1], r, r, col, n); };

// ---------- the three bodies: outlines over x in model units ----------
const CARS = {
  aegis: { // the open state car: slab sides, a blade of bright metal along the whole upper edge
    K: 1.06, hw: 10, R: 3.75, tw: 2.3, arch: 4.35, axles: [18, -13.2], waist: 6.2, tum: 0.35, crown: 0.35, lip: 0.55, track: 8.5, rim: 'cover',
    PAINT: '#ece9df', PAINT_L: '#fbf9f2', METAL: '#cfd4d8', METAL_D: '#8f979d', SEAT: '#7d3b2c', SEAT_D: '#5b2a20',
    deck: [[-27, 8.6], [-26.4, 9.35], [-20, 9.6], [-8, 9.65], [10, 9.7], [22, 9.55], [26.2, 9.35], [27, 8.9]],
    under: [[-27, 3.9], [-24, 3.1], [-18, 2.5], [22, 2.5], [25.5, 3.1], [27, 3.8]], wid: [[-27, 0.93], [-25.5, 0.975], [-18, 1], [18, 1], [25.5, 0.975], [27, 0.93]],
    pit: [-9.4, 9.6], doors: [[10.4, 1.35, 1], [-8.5, 0.95, -1]] }, // [hinge, free edge, which way it turns]: the rear doors hang at the back
  krasny: { // a tall slab of steel plate with narrow windows
    K: 1.04, hw: 10.6, R: 5.1, tw: 3.3, arch: 6, axles: [17.6, -15.6], waist: 9, tum: 0.35, crown: 0.3, lip: 0, track: 8.9, rim: 'steel',
    PAINT: '#3a1216', PAINT_L: '#56191f', METAL: GOLD, METAL_D: '#8f7434', SEAT: '#8a7350', SEAT_D: '#6b5739',
    deck: [[-27.4, 13.3], [-26.8, 14], [12, 14.1], [13.5, 13.9], [25.6, 12.9], [27.2, 12.3], [27.6, 11.6]],
    under: [[-27.4, 6], [-25, 5], [24, 5], [27.6, 6.2]], wid: [[-27.4, 0.93], [-26.4, 1], [14, 1], [25.8, 0.98], [27.6, 0.9]],
    cab: { belt: 13.9, roof: 22.9, lean: 1.5, crown: 0.35, bow: 0.25, fs: 0.06, line: [[-27, 13.8], [-26.4, 21.6], [-25.2, 22.7], [-22, 22.9], [6.2, 22.9], [8, 22.4], [13.2, 13.9]], rear: [-27, -26.35], front: [8.2, 13], fill: [[-27, -24.2], [-13, -9.4]], panes: [[-24, -13.2]] },
    doors: [[12, 1.2, 1], [0.8, -9.4, 1]] },
  freedom: { // ost/cars.js hatch, ten units to the metre: the long nose, the upright curved windscreen, the back that runs down in one line
    K: 1.12, hw: 8.45, R: 3.2, tw: 2, arch: 3.9, axles: [13.9, -11.3], waist: 6, tum: 0.5, crown: 0.45, lip: 0, track: 7.1, rim: 'three',
    PAINT: '#5d7a84', PAINT_L: '#7996a0', METAL: '#8f9497', METAL_D: '#5f6467', SEAT: '#4a3a2c', SEAT_D: '#33281f',
    deck: [[-23.4, 8], [-23.2, 9.5], [-22.5, 10], [-19.5, 10.2], [-15, 9.6], [-12, 9.3], [8.2, 9.5], [15, 8.75], [21, 7.9], [23, 7.65], [23.3, 7.4], [23.4, 7]],
    under: [[-23.4, 4], [-19, 2.7], [-16, 2.2], [18.5, 2.2], [21.5, 2.7], [23.4, 3.6]], wid: [[-23.4, 0.86], [-22.5, 0.95], [-18, 1], [17, 1], [22, 0.96], [23.4, 0.84]],
    cab: { belt: 9.3, roof: 14.2, lean: 1.5, crown: 0.4, bow: 1.15, fs: 0.07, line: [[-20.4, 10.1], [-17, 11.35], [-13, 12.7], [-9.5, 13.65], [-6.5, 14.1], [-2, 14.3], [2, 14.25], [4.1, 13.9], [5.1, 13.1], [8.4, 9.4]], rear: [-19, -9.6], front: [4.7, 8.1], fill: [[-20.4, -17.6], [-9.6, -7.2]], panes: [[-17.4, -9.8]] },
    doors: [[8, -0.3, 1], [-0.7, -7.2, 1]] },
};
/** What the outline of a car answers: its cross-section, the width of a flank at a height, the slant of its windows. */
function shape(C) {
  const half = (x, cut = true) => {
    const w = C.hw * at(C.wid, x), zt = at(C.deck, x); let zb = at(C.under, x);
    if (cut) for (const ax of C.axles) { const d = Math.abs(x - ax); if (d < C.arch - 1e-4) zb = Math.max(zb, C.R + Math.sqrt(C.arch * C.arch - d * d)); }
    zb = Math.min(zb, zt - 1.3); const zw = Math.max(Math.min(C.waist, zt - 1.2), zb + 0.35), t = C.tum;
    return [[w - 1.3, zb], [w - 0.12, zb + 0.12], [w, zw], [w - t * 0.3, lerp(zw, zt, 0.5)], [w - t, zt - 0.6], [w - t - 0.12, zt - 0.22], [w - t - 0.55, zt], [w - t - 1.5, zt - C.lip], [(w - t) * 0.5, zt - C.lip + C.crown * 0.75], [0, zt - C.lip + C.crown]];
  };
  const flank = (x, z) => { const h = half(x, false); for (let i = 1; i < 6; i++) if (z <= h[i + 1][1]) return lerp(h[i][0], h[i + 1][0], clamp((z - h[i][1]) / (h[i + 1][1] - h[i][1] || 1), 0, 1)); return h[6][0]; };
  const cab = C.cab, side = cab && ((x, z) => C.hw * at(C.wid, x) - C.tum - 0.45 - cab.lean * clamp((z - cab.belt) / (cab.roof - cab.belt), 0, 1));
  return { half, flank, side, top: cab && ((x) => at(cab.line, x)) };
}

function drawShell(p, S, C, sh) {
  const H = shape(C), xs = new Set(), x0 = C.deck[0][0], x1 = C.deck[C.deck.length - 1][0], add = (x) => { if (x >= x0 && x <= x1) xs.add(Math.round(x * 100) / 100); }, { PAINT, PAINT_L } = C, cab = C.cab;
  for (const t of [C.deck, C.under, C.wid]) for (const q of t) add(q[0]);
  for (const x of range(x0, x1, 2.4)) add(x);
  for (const ax of C.axles) { for (let i = 0; i <= 14; i++) add(ax - C.arch * Math.cos((i / 14) * Math.PI)); add(ax - C.arch - 0.02); add(ax + C.arch + 0.02); }
  for (const [a, b] of C.doors) { add(a); add(b); } const pit = C.pit ?? [Math.min(...C.doors.map((d) => Math.min(d[0], d[1]))) - 1, C.doors[0][0] + 0.6]; pit.forEach(add);
  const X = [...xs].sort((a, b) => a - b), rows = X.map((x) => { const h = H.half(x); return [...h.map(([y, z]) => [x, -y, z]), ...h.slice(0, -1).reverse().map(([y, z]) => [x, y, z])]; }), m = 18;
  const inside = (i, [a, b]) => { const x = (X[i] + X[i + 1]) / 2; return x > Math.min(a, b) && x < Math.max(a, b); };
  skin(p, S, rows, (i, k) => { const e = Math.min(k, m - 1 - k); if (e >= 1 && e <= 5 && C.doors.some((d) => inside(i, d))) return null; if (e >= 6 && inside(i, pit)) return null; return e >= 7 && inside(i, [-90, 90]) ? (e === 8 ? PAINT_L : PAINT) : PAINT; });
  for (const [r, s] of [[rows[0], -1], [rows[rows.length - 1], 1]]) { const c = [r[0][0], 0, (r[0][2] + r[9][2]) / 2]; skin(p, S, [r, r.map(() => c)], () => PAINT, { ref: (q) => [q[0] - s * 5, q[1], q[2]] }); } // the two ends
  // the floor, the dark wells behind the wheels with their lips, axles
  p.box(0, 0, x1 - x0 - 5, C.hw * 1.42, at(C.under, 0) - 0.1, 0.7, TRIM);
  for (const s of both) for (const ax of C.axles) {
    const A = range(0, Math.PI, Math.PI / 14), rim = (r, y) => A.map((a) => [ax + Math.cos(a) * r, s * y, C.R + Math.sin(a) * r]), w = C.hw * at(C.wid, ax);
    skin(p, S, [rim(C.arch, w - 0.15), rim(C.arch, w - 4.2)], () => TRIM, { ref: () => [ax, s * w, C.R], inn: true });
    skin(p, S, [rim(C.arch, w - 4.2), rim(0.1, w - 4.2)], () => TRIM, { ref: () => [ax, 0, C.R] });
    line(p, rim(C.arch + 0.12, w + 0.02), 0.2, C.rim === 'cover' ? C.METAL : C.rim === 'steel' ? TRIM : PAINT_L, 6);
  }
  for (const ax of C.axles) p.tube([ax, -C.track, C.R], [ax, C.track, C.R], 0.6, 0.6, STEEL, 6);
  // the cockpit: floor, tunnel, dashboard with the wheel, two front seats and the bench
  const [pa, pb] = pit, z0 = at(C.under, 0) + 0.7, dz = at(C.deck, pb) - 0.5, yw = C.hw - 1.5, f = C.doors[0][0], seat = f - 9.2, bench = C.doors[1][0] * (C.doors[1][2] < 0 ? 1 : 0) || C.doors[1][1]; // where the bench stands: at the back edge of the rear door
  p.box((pa + pb) / 2, 0, pb - pa, yw * 2, z0, 0.3, C.SEAT_D); p.bev((pa + pb) / 2, 0, pb - pa - 2, 1.9, z0, 1.6, C.SEAT_D, 0.4);
  p.bev(pb - 0.9, 0, 2, yw * 2 - 0.4, dz - 2.2, 2.3, TRIM, 0.5); p.tube([pb - 2.2, -yw * 0.52, dz - 1.2], [pb - 3.9, -yw * 0.52, dz + 0.1], 0.2, 0.2, TRIM, 6);
  { const o = [pb - 3.9, -yw * 0.52, dz + 0.1], ring = range(0, Math.PI * 2, 0.5).map((a) => [o[0] + Math.sin(a) * 1.05, o[1] + Math.cos(a) * 1.75, o[2] + Math.sin(a) * 1.4]); line(p, ring, 0.16, C === CARS.aegis ? C.PAINT : TRIM, 5); }
  const hi = C.pit ? 10.4 : C.cab.belt + 3.2;
  for (const y of [-yw * 0.52, yw * 0.52]) { p.bev(seat + 1.8, y, 4.6, yw * 0.86, z0 + 1, 1.9, C.SEAT, 0.6); p.hull([0, 1].flatMap((t) => both.flatMap((o) => both.map((q) => [seat - 0.6 - t * 1.2 + q * 0.6, y + o * yw * 0.41, lerp(z0 + 2, hi, t)]))), C.SEAT); }
  p.bev(bench + 2.6, 0, 4.8, yw * 2 - 0.6, z0 + 1, 2, C.SEAT, 0.6); p.hull([0, 1].flatMap((t) => both.flatMap((o) => both.map((q) => [bench + 0.5 - t * 1.1 + q * 0.7, o * (yw - 0.3), lerp(z0 + 2, Math.min(hi, at(C.deck, bench) + 1.3), t)]))), C.SEAT);
  for (let y = -yw + 1.4; y < yw - 1; y += 1.5) p.tube([bench + 1.15, y, z0 + 3], [bench + 0.15, y, hi - 1], 0.09, 0.09, C.SEAT_D, 4); // piping
  if (!cab) return;
  // ---- the greenhouse: one skin over the line of the roof, dark under the screens, the glass lying on it ----
  const LX = [...new Set([...cab.line.map((q) => q[0]), ...range(cab.line[0][0], cab.line[cab.line.length - 1][0], 1.6), ...cab.rear, ...cab.front].map((x) => Math.round(x * 100) / 100))].sort((a, b) => a - b);
  const row = (x, lift, fs, drop) => {
    const z = H.top(x), h = clamp((z - cab.belt) / (cab.roof - cab.belt), 0, 1), front = x > 0 ? 1 : -1, y = H.side(x, z) - fs * C.hw, T = [-1, -0.85, -0.6, -0.3, 0, 0.3, 0.6, 0.85, 1], tilt = 1 - h;
    const q = T.map((t) => [x + front * (cab.bow * (1 - t * t) * (1 - h * 0.7) + lift * (0.25 + tilt)), t * y, z + cab.crown * h * (1 - t * t) + lift]);
    return drop ? [[x, -y - 0.14, z - drop], ...q, [x, y + 0.14, z - drop]] : q;
  };
  const scr = (x) => (x > cab.front[0] && x < cab.front[1] + 2) || (x < cab.rear[1]);
  for (const inn of [false, true]) skin(p, S, LX.map((x) => row(x, inn ? -0.08 : 0, 0, Math.min(0.9, Math.max(0.05, H.top(x) - cab.belt)))), (i) => (scr((LX[i] + LX[i + 1]) / 2) ? (inn ? GLASS : TRIM) : inn ? C.SEAT_D : PAINT), { ref: () => [-4, 0, cab.belt - 2], inn }); // outside, and the lining inside
  for (const [a, b] of [cab.front, cab.rear]) skin(p, S, range(a, b, 1).map((x) => row(x, 0.1, cab.fs, 0)), () => GLASS, { ref: () => [-4, 0, cab.belt - 2] });
  for (const s of both) {
    for (const [a, b] of cab.fill) wall(p, S, C, H, s, a, b, 0.05, 0.02, PAINT, true);
    wall(p, S, C, H, s, C.doors[1][0] - 0.5, C.doors[0][1] + 0.5, 0.3, -0.45, TRIM, true); // the post between the doors
    for (const [a, b] of cab.panes) { wall(p, S, C, H, s, a, b, 0.85, -0.12, GLASS); frame(p, C, H, s, a, b, C.METAL_D); }
    const A = cab.line.filter((q) => q[0] >= cab.front[0] - 1.5); line(p, A.map(([x, z]) => [x, s * (H.side(x, z) + 0.02), z - 0.1]), 0.34, PAINT, 7); // front pillar
    const B = cab.line.filter((q) => q[1] > cab.roof - 2.4); line(p, B.map(([x, z]) => [x, s * (H.side(x, z) + 0.16), z - 0.75]), 0.13, TRIM, 5); // gutter
  }
  for (const y of [-0.62, -0.02]) { const q = (x, t) => { const r = row(x, 0.2, 0.05, 0), w = r[8][1]; const i = clamp((t + 1) * 4, 0, 8), j = Math.floor(i), k = Math.min(8, j + 1), v = i - j; return [0, 1, 2].map((d) => lerp(r[j][d], r[k][d], v) + (d === 1 && !w ? 0 : 0)); }; p.tube(q(cab.front[1], y), q(lerp(cab.front[1], cab.front[0], 0.55), y + 0.5), 0.11, 0.09, TRIM, 5); } // wipers
  const tx = (cab.front[0] + Math.max(cab.rear[1], -20)) / 2 - (C === CARS.krasny ? 9 : 2), tz = H.top(tx) + cab.crown; p.bev(tx, 0, C === CARS.krasny ? 9 : 5.6, C.hw * 0.72, tz - 0.12, 0.28, sh.C, 0.1); // the team colour on the roof
}
/** A piece of the side above the belt between two x, up to the line of the roof less `less`. */
function wall(p, S, C, H, s, a, b, less, lift, col, two = false) {
  const X = range(a, b, 1.1), rows = X.map((x) => { const z1 = Math.max(C.cab.belt + 0.02, H.top(x) - less); return [0, 0.33, 0.66, 1].map((t) => { const z = lerp(C.cab.belt - 0.1, z1, t); return [x, s * (H.side(x, z) + lift), z]; }); });
  skin(p, S, rows, () => col, { ref: (q) => [q[0], 0, q[2]] }); if (two) skin(p, S, rows, () => col, { ref: (q) => [q[0], 0, q[2]], inn: true });
}
function frame(p, C, H, s, a, b, col, less = 0.8) {
  const lo = C.cab.belt + 0.05, up = (x) => Math.max(lo, H.top(x) - less), q = (x, z) => [x, s * (H.side(x, z) + 0.03), z], lo0 = Math.min(a, b), hi0 = Math.max(a, b);
  line(p, [q(lo0, lo), ...range(lo0, hi0, 1.6).map((x) => q(x, up(x))), q(hi0, lo), q(lo0, lo)], 0.17, col, 5);
}
/** A door between its hinge a and its free edge b: a piece of the flank with the window above it. */
function drawDoor(p, S, C, s, a, b, paint) {
  const H = shape(C), lo = Math.min(a, b) + 0.1, hi = Math.max(a, b) - 0.1, X = range(lo, hi, 1.6), out = X.map((x) => H.half(x).slice(1, 7).map(([y, z]) => [x, s * (y + 0.03), z])), inn = out.map((r) => r.map(([x, y, z], i) => [x, y - s * (i > 4 ? 0.25 : 1), z]));
  const ref = (q) => [q[0], 0, 7];
  skin(p, S, out, () => paint, { ref }); skin(p, S, inn, (i, k) => (k === 2 || k === 3 ? C.SEAT : C.SEAT_D), { ref, inn: true });
  for (const [o, n, d] of [[out[0], inn[0], 1], [out[X.length - 1], inn[X.length - 1], -1]]) { skin(p, S, [o, n], () => TRIM, { ref: (q) => [q[0] + d * 3, q[1], q[2]] }); line(p, o, 0.07, TRIM, 4); }
  skin(p, S, [out.map((r) => r[5]), inn.map((r) => r[5])], () => paint, { ref: (q) => [q[0], q[1], 0] }); skin(p, S, [out.map((r) => r[0]), inn.map((r) => r[0])], () => TRIM, { ref: (q) => [q[0], q[1], 20] });
  const hx = b + Math.sign(a - b) * 1.9, hz = at(C.deck, hx) - 1.5; p.bev(hx, s * (H.flank(hx, hz) + 0.12), 1.9, 0.4, hz, 0.42, C === CARS.freedom ? TRIM : C.METAL, 0.12); // handle at the free edge
  if (C.cab) { const w0 = C.cab.line.some((q) => q[0] > hi) ? hi : hi; wall(p, S, C, H, s, lo + 0.2, w0 - 0.2, 0.9, -0.12, GLASS, true); frame(p, C, H, s, lo + 0.15, w0 - 0.15, TRIM, 0.85); }
  if (a > 5) mirror(p, C, H, s, a);
}
function mirror(p, C, H, s, a) {
  const x = a - (C.cab ? 1.5 : 1.1), z = at(C.deck, x), y = H.flank(x, z - 0.3) - 0.2, big = C === CARS.krasny;
  if (C === CARS.aegis) { if (s > 0) return; p.tube([x, s * y, z], [x - 0.2, s * (y + 0.7), z + 1.2], 0.16, 0.13, C.METAL, 6); p.tube([x - 0.45, s * (y + 0.8), z + 1.4], [x + 0.15, s * (y + 0.8), z + 1.4], 0.85, 0.55, C.METAL, 12); p.tube([x - 0.5, s * (y + 0.8), z + 1.4], [x - 0.46, s * (y + 0.8), z + 1.4], 0.72, 0.72, '#9db4bd', 12); return; }
  p.tube([x, s * (y - 0.3), z + 0.4], [x, s * (y + 1), z + 0.9], 0.22, 0.2, TRIM, 6); p.bev(x, s * (y + (big ? 2 : 1.5)), 1.1, big ? 2.1 : 1.6, z + 0.3, big ? 2.6 : 1.3, TRIM, 0.3); p.box(x - 0.58, s * (y + (big ? 2 : 1.5)), 0.08, big ? 1.7 : 1.3, z + 0.5, big ? 2.2 : 0.95, '#9db4bd');
}

// ---------- what makes each car its own ----------
/** A bumper: a round bar along points, mirrored. */
const bar = (p, pts, r, col) => { for (const s of both) { const q = pts.map(([x, y, z]) => [x, s * y, z]); line(p, q, r, col, 16); for (const v of q.slice(1)) p.c.ball(...v, r, r, r, col, 14); } };
const TRIMS = {
  aegis(p, S, C, sh) {
    const H = shape(C), { METAL: M, METAL_D: D } = C, X = range(-26.6, 26.6, 2.6);
    for (const s of both) {
      for (const [a, b] of [[-26.6, -8.7], [10.6, 26.6]]) line(p, range(a, b, 2.4).map((x) => [x, s * (H.half(x, false)[5][0] - 0.1), at(C.deck, x) - 0.06]), 0.26, M, 8); // the blade along the upper edge
      p.tube([-8.6, s * 9.9, 2.75], [13.3, s * 9.9, 2.75], 0.34, 0.34, M, 7); p.tube([-26, s * 9.75, 3.9], [-17.8, s * 9.9, 2.95], 0.22, 0.26, M, 6); // the sill
      for (const [x, z] of [[23.9, 7.9]]) for (let i = 0; i < 3; i++) p.box(x - i * 1.1, s * 9.86, 0.7, 0.12, z, 0.3, M);
      // two lamps side by side in the end of the grille
      for (const y of [6.1, 8.05]) { p.tube([26.9, s * y, 7.35], [27.5, s * y, 7.35], 0.98, 0.94, M, 16); p.tube([27.45, s * y, 7.35], [27.62, s * y, 7.35], 0.76, 0.7, LED, 14); }
      p.hull([[-27, s * 7.4, 5.9], [-27, s * 9, 5.9], [-27.5, s * 7.5, 6], [-27.45, s * 8.8, 6], [-27, s * 7.4, 8.3], [-27, s * 9, 8.4], [-27.4, s * 7.5, 8.2], [-27.3, s * 8.8, 8.3]], RED); p.tube([-27.5, s * 8.2, 7.1], [-27.65, s * 8.2, 7.1], 0.42, 0.36, LED, 10);
      // the edge of the cockpit, the chrome posts of the small front windows
      line(p, range(-9.4, 9.6, 2).map((x) => [x, s * (H.half(x)[7][0] - 0.1), at(C.deck, x) - 0.15]), 0.2, C.SEAT_D, 5);
    }
    // the grille: a dark field with fine bars, a broad bar across the middle; the bumper turns up at its ends
    p.box(27, 0, 0.5, 17.6, 6.15, 2.45, TRIM); for (let i = 0; i < 6; i++) p.tube([27.35, -5, 6.4 + i * 0.4], [27.35, 5, 6.4 + i * 0.4], 0.09, 0.09, i === 3 ? M : D, 5); for (let y = -4.6; y <= 4.7; y += 0.92) p.box(27.3, y, 0.12, 0.1, 6.3, 2.1, D);
    line(p, [[27.35, -9, 8.65], [27.35, 9, 8.65]], 0.2, M); line(p, [[27.35, -9, 6.05], [27.35, 9, 6.05]], 0.2, M);
    bar(p, [[28.1, 0, 4.7], [28.1, 7.6, 4.7], [27.6, 9.3, 4.9], [25.4, 10.1, 5.1]], 0.72, M); bar(p, [[27.9, 7.9, 5], [27.7, 9.3, 5.9]], 0.55, M); p.box(28.2, 0, 0.9, 7.6, 3.5, 0.7, M);
    bar(p, [[-27.9, 0, 4.9], [-27.9, 7.8, 4.9], [-27.4, 9.3, 5], [-25, 10.05, 5.1]], 0.7, M); p.box(-27.15, 0, 0.3, 14.4, 6.2, 1.9, D); for (let i = 0; i < 4; i++) p.tube([-27.35, -7, 6.45 + i * 0.45], [-27.35, 7, 6.45 + i * 0.45], 0.08, 0.08, M, 5);
    p.box(28.75, 0, 0.12, 4.8, 4, 1.3, PLATE); p.box(-28.65, 0, 0.12, 4.8, 4.2, 1.3, PLATE);
    for (const y of [-6, 6]) p.tube([-25, y, 2.9], [-28.1, y, 2.9], 0.45, 0.45, D, 9);
    p.tube([25.6, 0, 9.35], [25.9, 0, 10.5], 0.16, 0.1, M, 6); p.hull([[25.9, -0.1, 10.3], [25.9, 0.1, 10.3], [25.5, 0, 11.3], [26.3, 0, 11.3], [25.9, 0, 11.9]], M); // a star-like figure on the bonnet
    line(p, [[10.4, 0, 9.6], [25.2, 0, 9.35]], 0.12, M, 5); // spear on the bonnet
    // the windscreen: low, curved, in a bright frame, with the two small side windows; the mirror in its middle
    const W = (t, h) => [11.3 - h * 3.4 + (1 - t * t) * 1.5 * (1 - h * 0.25), t * (8.7 - h * 0.75), 9.5 + h * 4.6], T = [-1, -0.8, -0.5, -0.2, 0.2, 0.5, 0.8, 1];
    for (const inn of [false, true]) skin(p, S, [0, 0.5, 1].map((h) => T.map((t) => W(t, h))), () => '#51666f', { ref: () => [0, 0, 8], inn });
    line(p, T.map((t) => W(t, 1)), 0.27, M, 7); line(p, T.map((t) => W(t, 0)), 0.24, M, 7); for (const s of both) { p.tube(W(s, 0), W(s, 1), 0.3, 0.26, M, 7); p.tube([7.2, s * 8.55, 9.6], [7.5, s * 7.95, 13.9], 0.17, 0.17, M, 6); const q = [W(s, 0), W(s, 1), [7.5, s * 7.95, 13.9], [7.2, s * 8.55, 9.6]]; for (const inn of [false, true]) skin(p, S, [[q[0], q[1]], [q[3], q[2]]], () => '#51666f', { ref: () => [8, 0, 11], inn }); p.tube(q[1], q[2], 0.17, 0.17, M, 6); }
    p.tube([8.4, 0, 14.1], [8, 0, 13.3], 0.1, 0.1, M, 5); p.bev(7.9, 0, 0.35, 2.2, 12.7, 0.75, M, 0.1);
    // the folded roof under its cover, in the team colour
    p.hull([[-9.4, 8.3, 9.3], [-9.4, -8.3, 9.3], [-9.7, 7.9, 10.5], [-9.7, -7.9, 10.5], [-14, 8, 9.3], [-14, -8, 9.3], [-13.4, 7.4, 10.2], [-13.4, -7.4, 10.2]], sh.C); line(p, [[-9.45, -8.2, 10], [-9.45, 8.2, 10]], 0.14, M, 5);
    line(p, [[-14.2, -7.9, 9.42], [-25.6, -7.7, 9.2], [-25.6, 7.7, 9.2], [-14.2, 7.9, 9.42]], 0.06, '#9a978d', 4); // gap of the boot lid
    for (const s of both) { const [x, y] = POLE; p.tube([x, s * y, 9.4], [x, s * y, 18.6], 0.17, 0.12, M, 6); p.tube([x, s * y, 18.5], [x, s * y, 19.1], 0.3, 0.08, GOLD, 8); } // the flag poles on the wings
  },
  krasny(p, S, C, sh) {
    const H = shape(C), { METAL: M, METAL_D: D, PAINT_L: L } = C;
    for (const s of both) {
      // armour plates bolted on the doors' sills and wings, gun ports are in the doors; steps; roof rail with lamps
      p.bev(1.3, s * 11.5, 22, 2.2, 4.2, 0.8, TRIM, 0.2); for (const x of [-8, 1.3, 10.6]) p.tube([x, s * 11.4, 4.4], [x, s * 7, 5], 0.35, 0.35, TRIM, 6); p.tube([-9.6, s * 12.55, 4.7], [12.2, s * 12.55, 4.7], 0.24, 0.24, M, 7);
      line(p, [[-27, s * 10.35, 12.1], [-9.8, s * 10.6, 12.1]], 0.16, M); line(p, [[12.4, s * 10.6, 12.1], [26, s * 10.3, 11.6]], 0.16, M);
      for (const ax of C.axles) for (const a of range(0.25, Math.PI - 0.25, 0.42)) p.tube([ax + Math.cos(a) * 7, s * 10.5, C.R + Math.sin(a) * 6.55], [ax + Math.cos(a) * 7, s * 10.85, C.R + Math.sin(a) * 6.55], 0.2, 0.16, D, 6); // bolts round the arches
      p.tube([-24, s * 7.6, 23.9], [6, s * 7.6, 23.9], 0.3, 0.3, M, 7); for (const x of [-22, -12, -2, 5]) p.tube([x, s * 7.6, 22.8], [x, s * 7.6, 23.9], 0.26, 0.22, M, 6);
      // lamps: two square ones behind a guard, tail lamps
      p.bev(27.5, s * 7.9, 0.7, 3.4, 8.2, 3, TRIM, 0.3); p.box(27.9, s * 7.9, 0.2, 2.8, 8.5, 1.5, LED); p.box(27.9, s * 7.9, 0.2, 2.8, 10.2, 0.5, AMBER); for (const z of [8.9, 9.7]) p.tube([28.25, s * 6.3, z], [28.25, s * 9.5, z], 0.12, 0.12, D, 5);
      p.bev(-27.5, s * 9, 0.5, 1.4, 8.4, 4.6, RED, 0.15); p.box(-27.75, s * 9, 0.15, 1, 10.4, 0.7, AMBER);
      p.tube([-25, s * 7, 4.6], [-29.4, s * 7, 4.6], 0.5, 0.5, D, 8);
      wall(p, S, C, H, s, -23.6, -13.6, 1.2, -0.05, '#5a1a20'); // curtains drawn in the rear windows
    }
    // nose: an upright grille of gold bars, a winch bumper of thick plate, a light bar
    p.bev(27.5, 0, 0.9, 11.6, 7.2, 4.9, TRIM, 0.3); for (let y = -5; y <= 5.01; y += 1) p.bev(28, y, 0.5, 0.42, 7.5, 4.3, M, 0.1); line(p, [[28.1, -5.8, 7.2], [28.1, 5.8, 7.2], [28.1, 5.8, 12], [28.1, -5.8, 12], [28.1, -5.8, 7.2]], 0.24, M);
    p.hull([[27, 10.6, 4], [27, -10.6, 4], [30, 7.6, 4.3], [30, -7.6, 4.3], [27, 10.6, 7], [27, -10.6, 7], [29.8, 7.6, 6.8], [29.8, -7.6, 6.8]], '#1b1b1d'); p.tube([30, -2.4, 5.6], [30, 2.4, 5.6], 0.9, 0.9, STEEL, 12); for (const s of both) { p.tube([29.9, s * 5.4, 5.6], [30.5, s * 5.4, 5.6], 0.75, 0.7, D, 10); p.tube([30.45, s * 5.4, 5.6], [30.6, s * 5.4, 5.6], 0.55, 0.5, LED, 10); }
    p.bev(-28, 0, 2, 20, 4.4, 2.2, '#1b1b1d', 0.4); p.box(30.02, 0, 0.1, 4.6, 4.3, 0.9, PLATE);
    p.at(-27.6, 0, Math.PI, 13.2, () => { p.tube([0, 0, 0], [3, 0, 0], 5, 5, RUB, 20); p.tube([2.9, 0, 0], [3.4, 0, 0], 3.1, 2.9, C.PAINT, 16); p.tube([3.35, 0, 0], [3.6, 0, 0], 1, 0.8, M, 12); }); // the spare wheel on the tailgate
    p.bev(20, 0, 9, 9, 13.15, 0.7, L, 0.3); for (const y of [-2.4, 0, 2.4]) p.box(20.4, y, 5, 1, 13.85, 0.15, TRIM);
    p.tube([5.2, 5, 23], [5.2, 5, 25], 1.3, 1.05, '#2f6fd0', 12); p.bev(4.8, -2, 1.5, 7.6, 23, 1.1, TRIM, 0.3); for (let i = 0; i < 4; i++) p.tube([5.5, -4.6 + i * 1.8, 23.55], [5.75, -4.6 + i * 1.8, 23.55], 0.6, 0.55, LED, 9);
    for (const s of both) K.antenna(p, -24.6, s * 5.4, 22.8, 12, -0.2);
    p.tube([26, 0, 12.9], [26, 0, 13.7], 0.45, 0.3, M, 8); p.hull([[26, -1, 13.7], [26, 1, 13.7], [24.9, 0, 15.5], [26.7, 0, 14.2], [25.4, 0, 13.6]], M); // a gold figure on the bonnet
  },
  freedom(p, S, C, sh) {
    const H = shape(C), { METAL: M, METAL_D: D } = C, B = '#1b1c1d';
    // the thick dark bumpers that run round to the wheels, sills and rubbing strips
    for (const [e, x0, zz] of [[1, 23.4, 4.5], [-1, -23.4, 4.7]]) { for (const s of both) { const y = C.hw; p.hull([[x0 - e * 0.6, 0, zz - 1.1], [x0 + e * 1.5, 0, zz - 0.9], [x0 + e * 1.5, 0, zz + 1], [x0 - e * 0.6, 0, zz + 1.2], [x0 - e * 0.6, s * y * 0.8, zz - 1.1], [x0 + e * 1.25, s * y * 0.8, zz - 0.9], [x0 + e * 1.25, s * y * 0.8, zz + 1], [x0 - e * 0.6, s * y * 0.8, zz + 1.2]], B); p.hull([[x0 - e * 0.6, s * y * 0.79, zz - 1.1], [x0 + e * 1.25, s * y * 0.79, zz - 0.9], [x0 + e * 1.25, s * y * 0.79, zz + 1], [x0 - e * 0.6, s * y * 0.79, zz + 1.2], [x0 - e * 5.2, s * (y + 0.25), zz - 1], [x0 - e * 5.2, s * (y + 0.25), zz + 1.1], [x0 - e * 0.5, s * (y + 0.1), zz - 0.9], [x0 - e * 0.5, s * (y + 0.1), zz + 1], [x0 - e * 5.2, s * (y - 0.4), zz - 1], [x0 - e * 5.2, s * (y - 0.4), zz + 1.1]], B); } p.tube([x0 + e * 1.45, -6.4, zz + 0.5], [x0 + e * 1.45, 6.4, zz + 0.5], 0.14, 0.14, D, 5); }
    for (const s of both) {
      p.bev(1.3, s * (C.hw - 0.2), 17, 0.5, 2.2, 1, B, 0.15);
      for (const [a, b] of [[-7.4, -7.3], [9.9, 9.95]]) p.box((a + b) / 2, s * C.hw, 0.1, 0.08, 4, 5, TRIM);
      // lamps with the orange corner, broad tail lamps
      p.hull([[22.7, s * 3.4, 5.9], [22.7, s * 7.3, 5.9], [23.75, s * 3.4, 5.95], [23.45, s * 6.9, 5.95], [22.6, s * 3.4, 7.3], [22.6, s * 7.2, 7.2], [23.55, s * 3.4, 7.25], [23.3, s * 6.8, 7.15]], LED); line(p, [[23.8, s * 3.3, 5.85], [23.5, s * 6.9, 5.85]], 0.12, M); line(p, [[23.6, s * 3.3, 7.35], [23.3, s * 6.9, 7.25]], 0.12, M);
      p.hull([[23.3, s * 6.95, 5.9], [22.5, s * 7.35, 5.9], [20.8, s * 8.2, 5.9], [23.2, s * 6.95, 7.1], [22.4, s * 7.3, 7.1], [20.8, s * 8.1, 7], [21, s * 7.4, 6.4]], AMBER);
      p.hull([[-23.2, s * 3, 6.2], [-23.2, s * 7.3, 6.2], [-23.7, s * 3, 6.25], [-23.5, s * 7, 6.25], [-23.2, s * 3, 8], [-23.1, s * 7.3, 8], [-23.6, s * 3, 7.95], [-23.4, s * 7, 7.95]], RED); p.box(-23.62, s * 4, 0.1, 1.2, 6.4, 1.3, LED); p.hull([[-23.2, s * 7.1, 6.2], [-21.6, s * 8.15, 6.2], [-23.1, s * 7.1, 7.9], [-21.6, s * 8.1, 7.9], [-22, s * 7.2, 7]], AMBER);
      // fog lamps on the bumper, mud, rust at the arches
      p.tube([24.4, s * 3.6, 6], [25.3, s * 3.6, 6], 0.35, 1.05, TRIM, 12); p.tube([25.25, s * 3.6, 6], [25.45, s * 3.6, 6], 0.92, 0.85, '#e7d27a', 12);
      K.chips(p, (u, v, d) => [u, s * (H.flank(u, v) + 0.05 + d), v], -22.5, -15.6, 3.6, 7.2, 0, 15, ['#7b6444', '#8f7650', '#66522f'], 11 + s, 1.5); K.chips(p, (u, v, d) => [u, s * (H.flank(u, v) + 0.05 + d), v], 18, 22.4, 3.6, 6.6, 0, 10, ['#7b6444', '#8f7650', '#7a4a28'], 5 + s, 1.3);
      // the roof rack
      p.tube([-8.6, s * 5.7, 16], [3, s * 5.7, 16], 0.22, 0.22, TRIM, 6); p.tube([-8.6, s * 5.7, 17], [3, s * 5.7, 17], 0.18, 0.18, TRIM, 6); for (const x of [-8.4, -2.8, 2.8]) p.tube([x, s * 6.4, 13.8], [x, s * 5.7, 17], 0.22, 0.18, TRIM, 6);
    }
    for (let x = -8.6; x <= 3.1; x += 2.32) p.tube([x, -5.7, 16], [x, 5.7, 16], 0.17, 0.17, TRIM, 5);
    K.jerrycan(p, 1, 3.6, 16.1, 1.57, '#596040', 0.7); K.jerrycan(p, 1, 1.2, 16.1, 1.57, '#7a3a22', 0.7); p.bev(0.6, -2.9, 4, 4.2, 16.1, 2.4, '#7a5f3a', 0.25); for (const y of [-4.2, -1.6]) p.box(0.6, y, 4.15, 0.4, 16.05, 2.5, '#4c3a24');
    p.tube([-7.3, -5.2, 17.4], [-7.3, 5.2, 17.4], 1.25, 1.25, '#8a8058', 12); for (const y of [-2.8, 2.8]) p.tube([-7.3, y - 0.2, 17.4], [-7.3, y + 0.2, 17.4], 1.36, 1.36, '#3d2e1e', 12);
    p.bev(-4, 0, 2.6, 8.4, 16.1, 0.35, sh.C, 0.1); // a cloth in the team colour between the load
    // the grille: a dark mouth, a bright winged middle; bonnet lines, plates, the aerial, the small lip on the tail
    p.box(23.35, 0, 0.3, 6.5, 5.9, 1.4, TRIM); for (let i = 0; i < 3; i++) p.tube([23.6, -3.1, 6.2 + i * 0.42], [23.6, 3.1, 6.2 + i * 0.42], 0.07, 0.07, D, 4); p.hull([[23.5, -1, 5.85], [23.5, 1, 5.85], [23.75, -0.8, 5.9], [23.75, 0.8, 5.9], [23.3, -1.5, 7.4], [23.3, 1.5, 7.4], [23.6, -1.3, 7.3], [23.6, 1.3, 7.3]], M); p.box(23.72, 0, 0.1, 1.2, 6.1, 0.95, TRIM);
    for (const s of both) line(p, range(9.4, 22.6, 2.2).map((x) => [x, s * (C.hw * at(C.wid, x) * 0.62 - (x - 9.4) * 0.05), at(C.deck, x) + 0.28]), 0.07, C.PAINT_L, 4);
    line(p, [[9.6, -7.5, 9.55], [9.9, 0, 9.95], [9.6, 7.5, 9.55]], 0.09, TRIM, 4);
    p.box(24.95, 0, 0.1, 4.6, 3.9, 1.1, PLATE); p.box(-23.7, 0, 0.1, 4.4, 6.5, 1.2, PLATE);
    p.hull([[-21.8, 7.2, 10], [-21.8, -7.2, 10], [-23.3, 6.6, 10.2], [-23.3, -6.6, 10.2], [-23.9, 6.6, 10.9], [-23.9, -6.6, 10.9], [-22.4, 7, 10.3], [-22.4, -7, 10.3]], B);
    p.tube([-20, 4.6, 2.6], [-25, 4.6, 2.8], 0.45, 0.45, '#6b4a30', 9); K.antenna(p, -18.4, 6.4, 10.2, 12, -0.3);
  },
};
const POLE = [22.6, 8.7]; // the flags of the open car: where their poles stand on the wings

function drawWheel(p, C, s) {
  const { R, tw, METAL: M, METAL_D: D } = C, n = 24, w = tw / 2, r = R * (C.rim === 'steel' ? 0.56 : 0.66), o = s * w;
  p.tube([0, -w, 0], [0, -w * 0.6, 0], R * 0.9, R, RUB, n); p.tube([0, -w * 0.6, 0], [0, w * 0.6, 0], R, R, RUB, n); p.tube([0, w * 0.6, 0], [0, w, 0], R, R * 0.9, RUB, n);
  if (C.rim === 'cover') { // a full bright cover: rings, a dark groove, fine ribs, a white line on the tyre
    p.tube([0, o * 0.99, 0], [0, o * 1.03, 0], R * 0.86, R * 0.85, '#e8e5db', n); p.tube([0, o * 1.02, 0], [0, o * 1.05, 0], R * 0.77, R * 0.76, RUB, n); p.tube([0, o * 1.02, 0], [0, o * 1.16, 0], r, r * 0.95, M, n); p.tube([0, o * 1.14, 0], [0, o * 1.18, 0], r * 0.8, r * 0.78, D, n);
    for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.283; p.tube([Math.cos(a) * r * 0.45, o * 1.2, Math.sin(a) * r * 0.45], [Math.cos(a) * r * 0.76, o * 1.18, Math.sin(a) * r * 0.76], 0.1, 0.13, M, 5); }
    p.tube([0, o * 1.12, 0], [0, o * 1.42, 0], r * 0.42, r * 0.3, M, 16); p.tube([0, o * 1.42, 0], [0, o * 1.46, 0], r * 0.2, r * 0.16, D, 10);
  } else if (C.rim === 'three') { // three broad spokes, each with a slot
    p.tube([0, o * 1.0, 0], [0, o * 1.05, 0], r, r * 0.98, M, n); p.tube([0, o * 1.02, 0], [0, o * 1.07, 0], r * 0.86, r * 0.85, TRIM, n);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * 6.283 + 0.5, q = (rr, b, y) => [Math.cos(a + b) * rr, o * y, Math.sin(a + b) * rr]; p.hull([q(r * 0.2, 1, 1.06), q(r * 0.2, -1, 1.06), q(r * 0.94, 0.5, 1.06), q(r * 0.94, -0.5, 1.06), q(r * 0.2, 1, 1.22), q(r * 0.2, -1, 1.22), q(r * 0.92, 0.42, 1.12), q(r * 0.92, -0.42, 1.12)], M); p.hull([q(r * 0.5, 0.16, 1.1), q(r * 0.5, -0.16, 1.1), q(r * 0.84, 0.22, 1.1), q(r * 0.84, -0.22, 1.1), q(r * 0.5, 0.16, 1.22), q(r * 0.5, -0.16, 1.22), q(r * 0.84, 0.2, 1.17), q(r * 0.84, -0.2, 1.17)], TRIM); }
    p.tube([0, o * 1.05, 0], [0, o * 1.32, 0], r * 0.3, r * 0.24, D, 14);
  } else { // run-flat: a deep tread, a dark armoured disc with a ring of gold bolts
    for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283; for (const d of both) p.at(0, 0, 0, 0, () => p.hull([-0.055, 0.055].flatMap((b) => [[R - 0.1, 0.15], [R + 0.22, 0.15], [R - 0.1, w * 0.95], [R + 0.18, w * 0.9]].map(([rr, y]) => [Math.cos(a + b + (d > 0 ? 0.12 : 0)) * rr, d * y, Math.sin(a + b + (d > 0 ? 0.12 : 0)) * rr])), '#1b1b1c')); }
    p.tube([0, o, 0], [0, o * 1.05, 0], r * 1.08, r * 1.05, D, n); p.tube([0, o, 0], [0, o * 1.12, 0], r, r * 0.9, '#222326', n); K.boltRing(p, 0, o * 1.12, 0, r * 0.68, 8, s, M, 0.24); p.tube([0, o * 1.1, 0], [0, o * 1.4, 0], r * 0.42, r * 0.32, M, 14);
  }
}

// ---- the flag of Terra Magnum: navy with her emblem, a hem in the team colour ----
let flagMat = null;
function flagMaterial() {
  if (flagMat || typeof document === 'undefined') return flagMat;
  const c = document.createElement('canvas'); c.width = 192; c.height = 128; const g = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  g.fillStyle = '#14284a'; g.fillRect(0, 0, 192, 128); g.strokeStyle = '#e9e4d2'; g.lineWidth = 5; g.strokeRect(6, 6, 180, 116);
  const im = new Image(); im.onload = () => { g.drawImage(im, 42, 10, 108, 108); t.needsUpdate = true; };
  im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="216" height="216" viewBox="0 0 128 128" color="#f4efdc">${LOGO.aegis}</svg>`);
  return (flagMat = new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }));
}
const FLAG = { len: 6.6, h: 4.3, nx: 8 };
function flags(g, S, mat, sh) {
  const m = flagMaterial(); if (!m) return [];
  return both.map((s) => {
    const G = new THREE.Group(), geo = new THREE.PlaneGeometry(FLAG.len * S, FLAG.h * S, FLAG.nx, 1).translate((-FLAG.len / 2) * S, 0, 0); G.position.set(POLE[0] * S, 16.2 * S, s * POLE[1] * S);
    const cloth = new THREE.Mesh(geo, m); cloth.castShadow = true; G.add(cloth);
    g.add(G); return { G, geo, s, S, x0: geo.attributes.position.array.slice() };
  });
}
/** Seated men: [x, y, weapon]. The open car shows who rides in it; they are gone once it is empty. */
const RIDERS = { aegis: [[3.3, -4.4, 'ak'], [3.3, 4.4, 'ak'], [-5, 4.3, 'prs'], [-5, -4.3, 'ak']] }, HIP = 8.4, SEAT_Z = 7.1;
function riders(g, mat, S, S0, sh, list) {
  return list.map(([x, y, w], i) => {
    const L = new THREE.Group(), gr = new THREE.Group(); L.position.set(x * S, SEAT_Z * S, y * S); L.userData.crew = true; gr.position.set(0, -HIP * S0, 0); L.add(gr); g.add(L);
    const d = buildSoldier({ g: gr, mat, S: S0, sh, armed: w !== 'prs' && i !== 0, weapon: w }); d.lod = false; poseSoldier(d, 0, 0, 0, 0, 0.3 + i, 0.5 + i, false);
    for (const l of d.legs) { l.hip.rotation.z = 1.45; l.knee.rotation.z = -0.75; l.foot.rotation.z = -0.7; l.hip.rotation.y = -0.15 * l.side; }
    return L;
  });
}

export const hasCar = (look) => !!CARS[look];
export function buildVipCar({ g, mat, S: S0, sh, look }) {
  const C = CARS[look], S = S0 * 0.95 * C.K, tag = '@' + look;
  solid(g, mat, S, 0, 'bsv-body' + tag, sh, (p) => drawShell(p, S, C, sh));
  solid(g, mat, S, 0, 'bsv-trim' + tag, sh, (p) => TRIMS[look](p, S, C, sh));
  const doors = [];
  for (const s of both) C.doors.forEach(([a, b, dir], i) => {
    const y = s * (C.hw - 0.3), d = pivotGroup(g, [a, y, 0], [a, y, 0], S), paint = look === 'freedom' && s > 0 && i === 0 ? '#6a6c48' : C.PAINT; // one door of the rebels' car comes from another one
    solid(d.I, mat, S, 0, `bsv-door|${i}|${s}${tag}`, sh, (p) => {
      drawDoor(p, S, C, s, a, b, paint);
      const lo = Math.min(a, b) + 0.1, hi = Math.max(a, b) - 0.1, H = shape(C);
      if (look === 'aegis') line(p, range(lo, hi, 2.4).map((x) => [x, s * (H.half(x, false)[5][0] - 0.08), at(C.deck, x) - 0.06]), 0.26, C.METAL, 8);
      if (look === 'freedom') p.bev((lo + hi) / 2, s * (C.hw + 0.05), hi - lo, 0.35, 4.6, 0.75, '#1b1c1d', 0.1);
      if (look === 'krasny') { p.bev((lo + hi) / 2, s * 10.75, hi - lo - 1.2, 0.5, 6.6, 4.6, C.PAINT_L, 0.2); for (const x of [lo + 1.3, hi - 1.3]) for (const z of [7.3, 10.5]) p.tube([x, s * 10.9, z], [x, s * 11.2, z], 0.26, 0.2, C.METAL_D, 6); line(p, [[lo, s * 10.66, 12.1], [hi, s * 10.66, 12.1]], 0.16, C.METAL); p.tube([(lo + hi) / 2, s * 10.9, 9], [(lo + hi) / 2, s * 11.35, 9], 0.8, 0.7, TRIM, 10); }
    });
    doors.push({ G: d.G, s: s * dir, rear: i === 1 });
  });
  const wheels = [];
  for (const s of both) for (const x of C.axles) {
    const y = s * C.track, w = pivotGroup(g, [x, y, C.R], [x, y, C.R], S);
    solid(w.I, mat, S, 0, `bsv-wheel|${x}|${s}${tag}`, null, (p) => p.at(x, y, 0, C.R, () => drawWheel(p, C, s))); wheels.push(w.G);
  }
  return { suv: { doors, o: 0, lt: 0, flags: look === 'aegis' ? flags(g, S, mat, sh) : [], riders: RIDERS[look] && !PERF.on ? riders(g, mat, S, S0, sh, RIDERS[look]) : [] }, wheels };
}
/** The cloth of the flags streams back, faster when the car drives; the riders leave with the others. */
export function poseVipCar(n, u, t, mv = 0) {
  for (const r of n.riders) r.visible = !u.empty;
  for (const f of n.flags ?? []) {
    const P = f.geo.attributes.position, go = Math.min(1, mv / 60), sp = 0.003 + go * 0.008;
    for (let i = 0; i < P.count; i++) { const x = -f.x0[i * 3] / f.S, k = x / 3; P.setZ(i, Math.sin(x * 1.1 - t * sp + f.s) * 0.28 * k * f.S); P.setY(i, f.x0[i * 3 + 1] - (1 - go) * k * k * 0.35 * f.S); }
    P.needsUpdate = true; f.geo.computeVertexNormals();
  }
}
