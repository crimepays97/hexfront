// model-bomber.js - the heavy bomber, after the Boeing B-17 Flying Fortress (rebuilt 22.12.2026 for Bene from a photograph): a round fuselage with a glazed
// nose, stepped flight deck, ribbed top turret, ball turret, waist windows and the tail gunner under the rudder; the long fillet that grows out of the back
// into the big rounded fin; tapered wings with round tips, black de-icer strips and walkway lines, four radial engines in round cowlings with cooling
// flaps, exhaust pipe and turbocharger; a real bomb bay behind two curved doors. Worn olive drab over grey, fabric rudders bleached by the sun, the team
// only in the details (Ben 21.12.2026). Same size and flying height as before. Units are field units (x forward, y sideways, z height).
// The airframe is built in four rigid sections (front fuselage, tail, left wing, right wing) so that the wreck can break the machine apart
// (buildWreck in models3d.js): every section is a holder turning about its own pivot.
import * as THREE from 'three';
import { solid, sand, PAL } from './model-parts.js';
import { both, dice, face, strokes, wordLen } from './model-detail.js';

const Z = 26; // flying height of the centre line (the same as the helicopter, so the climb over houses in render3d.js fits)
const PR = 4.9; // propeller radius
const ENG = [{ y: 9.8, fx: 10.6 }, { y: 20.2, fx: 8.8 }]; // engine positions along one wing: y, x of the cowl front
const BAY_X = 8, BAY_W = 1.75, BAY_Z = -2.225; // half length of the bomb bay, half width (= width of one door), height of the hinges
const SPLIT = -16; // the break between the front fuselage and the tail
const OD = sand('#475033', 0.06), OD_L = sand('#56603e', 0.12), OD_D = sand('#363e28', 0.04), BLEACH = sand('#67704c', 0.2), UNDER = sand('#6f7372', 0.22), UNDER_D = sand('#5b5f5e', 0.18), FABRIC = sand('#8c8b7c', 0.3), FABRIC_D = sand('#74736a', 0.28);
const SEAM = '#4a472e', BOOT = '#1d1d1c', DARK = '#2a2b27', BLACK = '#141516', STEEL = '#5a5f61', ALU = '#a6a8a2', IRON = '#6b6a62', SOOT = '#26221d', RUST = '#7a5238', GLASS = '#2f5668', GLASS_L = '#6d929c', CREAM = '#cfc8b0', YELLOW = '#c79a35', INSIDE = '#4d5236';

// ---------- a surface like a wing: stations along the span [y, leading edge, trailing edge, height, thickness], eleven points round each profile ----------
const KF = [0, 0.04, 0.14, 0.32, 0.6, 1], KZ = [0, 0.28, 0.42, 0.5, 0.38, 0.04];
function foil(p, sta, s) {
  const at = (y, f, up = 1, h = 0) => { // a point on the skin: f = share of the chord from the leading edge, up = 1 above, -1 below, h = off the skin
    let i = 0; while (i < sta.length - 2 && y > sta[i + 1][0]) i++;
    const a = sta[i], b = sta[i + 1], t = (y - a[0]) / (b[0] - a[0]), v = a.map((q, j) => q + (b[j] - q) * t);
    let k = 0; while (k < KF.length - 2 && f > KF[k + 1]) k++;
    const z = KZ[k] + ((KZ[k + 1] - KZ[k]) * (f - KF[k])) / (KF[k + 1] - KF[k]);
    return [v[1] + (v[2] - v[1]) * f, s * y, v[3] + up * (v[4] * z + h)];
  };
  const W = {
    at,
    body(top, under) { for (let i = 0; i < sta.length - 1; i++) for (const [up, col] of [[1, top], [-1, under]]) p.hull([sta[i], sta[i + 1]].flatMap((q) => KF.map((f, k) => [q[1] + (q[2] - q[1]) * f, s * q[0], q[3] + up * q[4] * KZ[k]])), col); },
    /** a patch on the skin with corners [y, f], cut at the stations and at the edges of the profile so that it lies close */
    skin(y0, y1, f0, f1, col, h = 0.05, up = 1) {
      const ys = [y0, ...sta.map((q) => q[0]).filter((y) => y > y0 + 0.01 && y < y1 - 0.01), y1], fs = [f0, ...KF.filter((f) => f > f0 + 0.004 && f < f1 - 0.004), f1];
      for (let i = 0; i + 1 < ys.length; i++) for (let k = 0; k + 1 < fs.length; k++) p.hull([ys[i], ys[i + 1]].flatMap((y) => [fs[k], fs[k + 1]].flatMap((f) => [at(y, f, up, h), at(y, f, up, -0.12)])), col);
    },
    /** the rubber strip round the leading edge */
    boot(y0, y1, f, col) { const ys = [y0, ...sta.map((q) => q[0]).filter((y) => y > y0 + 0.01 && y < y1 - 0.01), y1]; for (let i = 0; i + 1 < ys.length; i++) p.hull([ys[i], ys[i + 1]].flatMap((y) => { const o = at(y, 0); return [[o[0] + 0.07, o[1], o[2]], at(y, 0.04, 1, 0.07), at(y, 0.04, -1, 0.07), at(y, f, 1, 0.06), at(y, f, -1, 0.06)]; }), col); },
    /** a diamond on the upper side (never a disc: with a light rim and a red team it would be a real nation's mark) */
    mark(y, f, r, col, h) { const c = at(y, f), n = 4, pts = []; const put = (x, yy) => { let i = 0; while (i < sta.length - 2 && yy > sta[i + 1][0]) i++; const a = sta[i], b = sta[i + 1], t = (yy - a[0]) / (b[0] - a[0]), le = a[1] + (b[1] - a[1]) * t, te = a[2] + (b[2] - a[2]) * t, q = (x - le) / (te - le); pts.push(at(yy, q, 1, h), at(yy, q, 1, -0.1)); }; for (let i = 0; i < n; i++) { const a = (i * 2 * Math.PI) / n; put(c[0] + Math.cos(a) * r, y + Math.sin(a) * r); } for (const d of [-0.7, -0.3, 0, 0.3, 0.7]) { const q = at(y + d * r, 0.32), dx = (1 - Math.abs(d)) * r; if (Math.abs(q[0] - c[0]) < dx) put(q[0], y + d * r); } p.hull(pts, col); },
  };
  return W;
}
const WSTA = [[2.2, 9.0, -9.8, -1.95, 2.9], [4.6, 7.8, -7.0, -1.75, 2.8], [20, 4.7, -5.4, -0.75, 1.9], [34, 1.9, -4.1, 0.2, 1.0], [37.4, 0.9, -3.9, 0.45, 0.75], [39.2, -0.3, -3.4, 0.55, 0.5], [40, -1.3, -2.6, 0.6, 0.22]];
const TSTA = [[0.4, -22.0, -31.9, 1.25, 1.1], [3, -23.2, -31.9, 1.3, 1.0], [10.6, -26.0, -31.7, 1.45, 0.62], [12.8, -27.2, -31.4, 1.5, 0.46], [13.9, -28.4, -30.9, 1.5, 0.3], [14.4, -29.2, -30.3, 1.5, 0.12]];
const wingZ = (y) => { let i = 0; while (i < WSTA.length - 2 && y > WSTA[i + 1][0]) i++; const a = WSTA[i], b = WSTA[i + 1]; return a[3] + ((b[3] - a[3]) * (y - a[0])) / (b[0] - a[0]); };

// ---------- the fuselage: round rings [x, height of the centre, half width, half height], sixteen sides ----------
const FUS = [[28.4, -0.05, 0.4, 0.4], [28.0, -0.05, 1.0, 1.0], [27.0, 0, 1.6, 1.62], [25.3, 0.05, 2.1, 2.15], [22, 0.2, 2.55, 2.65], [17, 0.3, 2.9, 3.05], [12.5, 0.3, 3.0, 3.2], [BAY_X, 0.3, 3.0, 3.2], [-BAY_X, 0.3, 3.0, 3.2], [SPLIT, 0.42, 2.45, 2.65], [-24, 0.75, 1.7, 1.9], [-31, 1.0, 1.05, 1.2], [-34.4, 1.0, 0.7, 0.85]];
const RAD = Math.PI / 180, STEP = 22.5;
function tube16(p) {
  const pt = (x, a, h = 0) => { // on the skin at x, angle a in degrees (0 = right, 90 = top)
    let i = 0; while (i < FUS.length - 2 && x < FUS[i + 1][0]) i++;
    const A = FUS[i], B = FUS[i + 1], t = (x - A[0]) / (B[0] - A[0]), [, zc, rw, rh] = A.map((q, j) => q + (B[j] - q) * t);
    const k = Math.floor(a / STEP), f = a / STEP - k, q = (d, r) => Math.cos(d * STEP * RAD) * r, w = (d, r) => Math.sin(d * STEP * RAD) * r; // on the flat between two corners
    return [x, q(k, rw + h) * (1 - f) + q(k + 1, rw + h) * f, zc + w(k, rh + h) * (1 - f) + w(k + 1, rh + h) * f];
  };
  const T = {
    pt,
    /** rings i to i + 1, corners k0 to k1 */
    part(i, k0, k1, col, more = []) { const pts = []; for (const r of [FUS[i], FUS[i + 1]]) { for (let k = k0; k <= k1; k++) pts.push([r[0], Math.cos(k * STEP * RAD) * r[2], r[1] + Math.sin(k * STEP * RAD) * r[3]]); for (const m of more) pts.push([r[0], ...m]); } p.hull(pts, col); },
    /** four corners [x, a] on the skin */
    quad(q, col, h = 0.05) { p.hull(q.flatMap(([x, a]) => [pt(x, a, h), pt(x, a, -0.12)]), col); },
    /** a panel from x0 to x1 and a0 to a1, cut at the rings and at the corners */
    pan(x0, x1, a0, a1, col, h = 0.05) {
      if (x0 > x1) [x0, x1] = [x1, x0]; if (a0 > a1) [a0, a1] = [a1, a0];
      const xs = [x0, ...FUS.map((r) => r[0]).filter((x) => x > x0 + 0.01 && x < x1 - 0.01).reverse(), x1], as = [a0]; for (let a = Math.ceil((a0 + 0.5) / STEP) * STEP; a < a1 - 0.5; a += STEP) as.push(a); as.push(a1);
      for (let i = 0; i + 1 < xs.length; i++) for (let k = 0; k + 1 < as.length; k++) T.quad([[xs[i], as[k]], [xs[i + 1], as[k]], [xs[i], as[k + 1]], [xs[i + 1], as[k + 1]]], col, h);
    },
    /** a diamond on the side (r = half its width), s = which side */
    mark(x, a, r, s, col, h) { const R = 2.75, n = 8, A = (v) => (s > 0 ? v : 180 - v); for (let i = 0; i < n; i++) { const v0 = -1 + (2 * i) / n, v1 = v0 + 2 / n, w0 = (1 - Math.abs(v0)) * r, w1 = (1 - Math.abs(v1)) * r, q = r / R / RAD; T.quad([[x - w0, A(a + v0 * q)], [x + w0, A(a + v0 * q)], [x - w1, A(a + v1 * q)], [x + w1, A(a + v1 * q)]], col, h); } },
    text(word, x, a, d, s, col) { const q = d / 2.95 / RAD; strokes(word, (i, j, row) => { const x0 = x + s * i * d, x1 = x + s * j * d, a0 = a + row * q, a1 = a0 + q * 1.02; T.pan(x0, x1, s > 0 ? a0 : 180 - a0, s > 0 ? a1 : 180 - a1, col, 0.05); }); },
  };
  return T;
}
/** a round body of rings along x [x, radius] about (y, z) */
const lathe = (p, y, z, st, col, n = 14) => { for (let i = 0; i + 1 < st.length; i++) p.tube([st[i][0], y, st[i][2] ?? z], [st[i + 1][0], y, st[i + 1][2] ?? z], st[i][1], st[i + 1][1], Array.isArray(col) ? col[i] : col, n); };
/** a faceted ball, k0..k1 = from which to which height (-1..1) */
const ball = (p, x, y, z, r, col, k0 = -1, k1 = 1, n = 12) => { const pts = []; for (let i = 0; i <= 5; i++) { const v = k0 + ((k1 - k0) * i) / 5, q = Math.sqrt(Math.max(0, 1 - v * v)) * r; for (let j = 0; j < n; j++) { const a = ((j + 0.5) * 2 * Math.PI) / n; pts.push([x + Math.cos(a) * q, y + Math.sin(a) * q, z + v * r]); if (q < 0.01) break; } } p.hull(pts, col); };

function drawFront(F, sh) {
  const rnd = dice(17), T = tube16(F), i8 = FUS.findIndex((r) => r[0] === BAY_X), iS = FUS.findIndex((r) => r[0] === SPLIT);
  for (let i = 0; i < iS; i++) {
    if (i < 3) { T.part(i, 0, 15, GLASS); continue; }
    T.part(i, -1, 9, OD);
    if (i !== i8) { T.part(i, 9, 15, UNDER); continue; }
    for (const s of both) T.part(i, s > 0 ? 14 : 9, s > 0 ? 15 : 10, UNDER, [[s * BAY_W, BAY_Z], [s * BAY_W, FUS[i][1] - Math.sin(STEP * RAD) * FUS[i][3]]]); // the bay is open below: only its walls
  }
  // glazed nose: ribs, rings, light on the upper panes, the bow gun in its ball
  for (let k = 0; k < 8; k++) for (let i = 0; i < 3; i++) { const a = k * 45 + 22.5; F.tube(T.pt(FUS[i][0], a, 0.02), T.pt(FUS[i + 1][0], a, 0.02), 0.09, 0.09, OD_D, 4); }
  for (const x of [27, 25.4]) for (let k = 0; k < 16; k++) F.tube(T.pt(x, k * STEP, 0.03), T.pt(x, k * STEP + STEP, 0.03), x < 26 ? 0.18 : 0.1, x < 26 ? 0.18 : 0.1, OD_D, 4);
  for (const [a0, a1] of [[47, 65], [70, 88], [115, 131]]) { T.quad([[26.9, a0], [25.6, a0], [26.9, a1], [25.6, a1]], GLASS_L, 0.03); T.quad([[27.9, a0], [27.1, a0], [27.9, a1], [27.1, a1]], GLASS_L, 0.03); }
  ball(F, 28.2, 0, -0.05, 0.45, DARK, -1, 1, 8); F.tube([28.3, 0, -0.05], [30, 0, 0.1], 0.17, 0.14, BLACK, 6); F.tube([29.6, 0, 0.06], [30, 0, 0.1], 0.22, 0.22, STEEL, 6);
  // seams round the hull, panels bleached by the sun or painted over, scratches at the edges
  for (const x of [24, 22, 19.4, 17, 12.5, 8.2, 3, -3.4, -8.2, -12, -15.6]) for (let k = -1; k < 9; k++) T.quad([[x - 0.05, k * STEP], [x + 0.05, k * STEP], [x - 0.05, (k + 1) * STEP], [x + 0.05, (k + 1) * STEP]], SEAM, 0.025);
  for (const a of [22.5, 157.5]) T.pan(24, -15.6, a - 0.7, a + 0.7, SEAM, 0.025);
  for (const [x0, x1, a0, a1, c] of [[3, 8.2, 45, 88, OD_L], [-3.4, 3, 92, 135, BLEACH], [-12, -8.2, 45, 90, BLEACH], [-8.2, -3.4, 24, 66, OD_L], [17, 19.4, 60, 120, OD_L], [-15.6, -12, 92, 156, OD_L], [12.5, 17, 118, 156, OD_D], [8.2, 12.5, -20, 20, OD_L], [-3.4, 3, 0, 21, OD_D], [-12, -8.2, 158, 200, OD_D]]) T.pan(x0 + 0.1, x1 - 0.1, a0, a1, c, 0.02);
  for (let i = 0; i < 26; i++) { const x = -14 + rnd() * 35, a = -10 + rnd() * 200, w = 0.3 + rnd() * 0.9, q = 2 + rnd() * 6; T.quad([[x, a], [x + w, a + q * 0.3], [x + w * 0.2, a + q], [x + w * 0.9, a + q * 0.9]], [BLEACH, OD_D, ALU, BLEACH][i % 4], 0.045); }
  for (const s of both) {
    const A = (v) => (s > 0 ? v : 180 - v), win = (x, w, a0, a1, lit) => { T.pan(x - w / 2 - 0.16, x + w / 2 + 0.16, A(a0 - 3), A(a1 + 3), OD_D, 0.06); T.pan(x - w / 2, x + w / 2, A(a0), A(a1), GLASS, 0.1); if (lit) T.quad([[x - w * 0.4, A(a0 + 4)], [x - w * 0.05, A(a0 + 4)], [x - w * 0.1, A(a1 - 3)], [x + w * 0.25, A(a1 - 3)]], GLASS_L, 0.12); };
    win(23.4, 1.1, 8, 28, 1); win(20.4, 1.3, 6, 27, 1); win(18.4, 1.2, 6, 27); // bombardier and navigator
    T.pan(21.1, 22.2, A(-6), A(10), OD_D, 0.08); F.tube(T.pt(22, A(16), 0), T.pt(24.4, A(14), 0.9), 0.14, 0.12, BLACK, 6); // cheek gun
    win(-14, 1.9, 2, 34); F.tube([-13.9, s * 2.4, 1.0], [-15.8, s * 4.5, 0.7], 0.15, 0.12, BLACK, 6); F.box(-13.8, s * 2.5, 0.5, 0.8, 0.6, 0.7, IRON); // waist gun, swung aft
    T.mark(-10.3, 14, 2.15, s, CREAM, 0.06); T.mark(-10.3, 14, 1.7, s, sh.C, 0.1); // the side it fights for
    T.text('NORDSTAR', s > 0 ? 10.2 : 10.2 + wordLen('NORDSTAR') * 0.17, 13, 0.17, s, CREAM);
    for (let i = 0; i < 9; i++) T.pan(16.1 - i * 0.45, 15.9 - i * 0.45, A(1), A(6.5), YELLOW, 0.05); // one stripe for every raid
    T.pan(17.2, 17.5, A(30), A(36), YELLOW, 0.05); T.pan(-6.4, -6.1, A(6), A(12), YELLOW, 0.05); // fuel and oxygen caps
    T.pan(-7.6, -4.4, A(4), A(20), OD_L, 0.03); for (const x of [-7.6, -4.4]) T.pan(x - 0.06, x + 0.06, A(4), A(20), SEAM, 0.05);
    F.tube([19.8, s * 0.95, -2.3], [20.1, s * 0.95, -3.0], 0.1, 0.08, OD_D, 5); F.tube([19.8, s * 0.95, -3.0], [22, s * 0.95, -3.0], 0.09, 0.06, ALU, 5); // pitot tubes
    // ---- flight deck: windscreen, corner pane, two side windows, roof panes ----
    const base = [[14.5, s * 1.25, 3.2], [13.3, s * 2.25, 2.55], [6.6, s * 2.65, 2.4]], top = [[12.0, s * 1.1, 5.0], [11.4, s * 1.5, 4.85], [6.8, s * 1.7, 4.8]];
    const V = face(F, base[0], base[1], top[0], [9, 0, 2]); V.poly([[0.1, 0.55], [V.w - 0.12, 0.5], [V.w - 0.75, V.h - 0.5], [0.28, V.h - 0.18]], 0, 0.08, GLASS);
    const D = face(F, base[1], base[2], top[1], [9, 0, 2]); for (const [a0, a1, a2, a3] of [[0.45, 2.7, 1.95, 2.7], [2.95, 5.1, 2.95, 4.9]]) { D.poly([[a0, 0.75], [a1, 0.75], [a3, D.h - 0.25], [a2, D.h - 0.25]], 0, 0.08, GLASS); D.poly([[a0 + 0.5, 0.9], [a0 + 1, 0.9], [a2 + 0.8, D.h - 0.4], [a2 + 0.4, D.h - 0.4]], 0.07, 0.1, GLASS_L); }
    D.plate(5.5, 6.4, 0.3, 1.5, 0, 0.1, OD_L);
  }
  F.hull(both.flatMap((s) => [[14.5, s * 1.25, 3.2], [13.3, s * 2.25, 2.55], [6.6, s * 2.65, 2.4], [12.0, s * 1.1, 5.0], [11.4, s * 1.5, 4.85], [6.8, s * 1.7, 4.8], [4.6, s * 1.5, 3.3]]), OD);
  { const V = face(F, [14.5, -1.25, 3.2], [14.5, 1.25, 3.2], [12.0, -1.1, 5.0], [9, 0, 2]); for (const [a, b] of [[0.12, 1.18], [1.32, 2.38]]) V.plate(a, b, 0.3, V.h - 0.2, 0, 0.08, GLASS, 0.05); V.poly([[0.3, 0.5], [0.55, 0.5], [0.95, V.h - 0.4], [0.65, V.h - 0.4]], 0.07, 0.1, GLASS_L); V.poly([[1.5, 0.5], [1.75, 0.5], [2.15, V.h - 0.4], [1.85, V.h - 0.4]], 0.07, 0.1, GLASS_L); }
  for (const y of [-0.75, 0.75]) { F.box(10.2, y, 1.6, 0.95, 4.9, 0.08, OD_D); F.box(10.2, y, 1.4, 0.75, 4.93, 0.08, GLASS); } F.box(8, 0, 0.12, 3.2, 4.78, 0.08, SEAM);
  F.disc(17.4, 0, 3.25, 0.25, 0.75, OD_D, 10); ball(F, 17.4, 0, 3.42, 0.6, GLASS, 0, 1, 10); // astrodome
  // ---- top turret: ring, glass drum with ribs, twin guns ----
  F.disc(2.4, 0, 3.3, 0.5, 1.95, OD_D, 16); F.disc(2.4, 0, 3.75, 0.2, 1.75, STEEL, 16); F.disc(2.4, 0, 3.9, 0.85, 1.6, GLASS, 12, 1.5); F.disc(2.4, 0, 4.75, 0.55, 1.5, GLASS, 12, 1.05); F.disc(2.4, 0, 5.3, 0.22, 1.05, OD_L, 12, 0.6);
  for (let k = 0; k < 12; k++) { const a = (k * Math.PI) / 6, c = Math.cos(a), q = Math.sin(a), P = (r, z) => [2.4 + c * r, q * r, z]; F.tube(P(1.62, 3.9), P(1.53, 4.75), 0.08, 0.08, OD_D, 4); F.tube(P(1.53, 4.75), P(1.08, 5.32), 0.08, 0.08, OD_D, 4); } F.disc(2.4, 0, 4.68, 0.14, 1.58, OD_D, 12);
  for (const s of both) { F.bev(3.7, s * 0.62, 1.2, 0.5, 4.2, 0.6, DARK, 0.1); F.tube([4.2, s * 0.62, 4.5], [7.6, s * 0.62, 4.95], 0.16, 0.13, BLACK, 6); F.tube([4.3, s * 0.62, 4.52], [5.6, s * 0.62, 4.69], 0.24, 0.22, STEEL, 7); }
  // ---- radio room window on the back, mast, hatch, loop antenna under the nose ----
  F.hull(both.flatMap((s) => [[-3.8, s * 1.15, 3.2], [-7.4, s * 1.1, 3.15], [-4.5, s * 0.7, 3.85], [-7.0, s * 0.7, 3.8]]), GLASS); for (const x of [-4.5, -5.7, -7.0]) for (const s of both) F.tube([x, s * 1.12, 3.22], [x, s * 0.72, 3.86], 0.08, 0.08, OD_D, 4); F.tube([-4.4, 0, 3.86], [-7.1, 0, 3.82], 0.1, 0.1, OD_D, 4);
  F.tube([-0.4, 0, 3.4], [-0.9, 0, 5.4], 0.13, 0.07, DARK, 5); F.box(-10, 0, 1.6, 1.3, 3.15, 0.12, OD_L);
  F.tube([16, 0, -2.6], [16, 0, -3.5], 0.18, 0.18, DARK, 6); F.hull([[17.2, 0, -3.7], [14.6, 0, -3.7], [16.4, 0.42, -3.7], [16.4, -0.42, -3.7], [16.2, 0, -3.25], [16.2, 0, -4.15]], OD_D);
  // ---- ball turret ----
  F.disc(-12.2, 0, -2.75, 0.5, 1.95, UNDER_D, 14); ball(F, -12.2, 0, -3.75, 1.65, UNDER, -1, 1, 14); for (const s of both) { F.tube([-12.2, s * 0.5, -3.75], [-12.2, s * 1.78, -3.75], 0.85, 0.7, UNDER_D, 10); F.tube([-13, s * 0.62, -4.3], [-15.6, s * 0.62, -5.3], 0.15, 0.13, BLACK, 6); } F.tube([-13.0, 0, -4.35], [-13.75, 0, -4.7], 0.62, 0.55, GLASS, 10); F.tube([-13, 0, -4.35], [-13.6, 0, -4.63], 0.72, 0.66, DARK, 10);
  // ---- inside the bomb bay: ceiling, racks, bombs in two layers ----
  F.box(0, 0, BAY_X * 2, BAY_W * 2, -0.97, 0.08, INSIDE); F.box(0, 0, BAY_X * 2, 0.3, -2.5, 1.55, STEEL); for (const x of [-6.6, -2.2, 2.2, 6.6]) for (const s of both) F.box(x, s * 1.66, 0.3, 0.12, -2.1, 1.15, INSIDE);
  for (const x of [-6.8, -1.6, 3.6]) for (const y of [-0.95, 0.95]) for (const z of [-1.42, -2.16]) { lathe(F, y, z, [[x, 0.14], [x + 1.0, 0.24], [x + 3.2, 0.24], [x + 4.2, 0.05]], [PAL.OLIVE_D, PAL.OLIVE_D, PAL.OLIVE_D], 10); F.tube([x + 2.9, y, z], [x + 3.0, y, z], 0.255, 0.255, YELLOW, 10); F.box(x + 0.1, y, 0.6, 0.52, z - 0.03, 0.06, STEEL); F.box(x + 0.1, y, 0.6, 0.06, z - 0.26, 0.52, STEEL); }
}

// fin: leading edge [height, x] from the back of the fuselage up to the round tip, rudder hinge and trailing edge
const FIN = [[2.2, -8.5], [3.0, -13.2], [3.9, -16.8], [5.3, -19.7], [7.4, -21.9], [10.2, -23.5], [13.2, -24.8], [15.7, -26.0], [17.4, -27.3], [18.5, -28.7], [19.1, -30.2]], HINGE = -30.6;
const RUD = [[2.3, -34.0], [5, -34.4], [9, -34.1], [13, -33.4], [15.7, -32.7], [17.4, -32.0], [18.5, -31.2], [19.0, -30.7]];
const finT = (z) => 0.78 - 0.026 * z;
function drawTail(T0, sh) {
  const rnd = dice(41), T = tube16(T0), iS = FUS.findIndex((r) => r[0] === SPLIT), edge = (tab, z) => { let i = 0; while (i < tab.length - 2 && z > tab[i + 1][0]) i++; const a = tab[i], b = tab[i + 1]; return a[1] + ((b[1] - a[1]) * (z - a[0])) / (b[0] - a[0]); };
  for (let i = iS; i < FUS.length - 1; i++) { T.part(i, -1, 9, OD); T.part(i, 9, 15, UNDER); }
  for (const x of [-16.4, -20, -24, -27.6, -31]) for (let k = -1; k < 9; k++) T.quad([[x - 0.05, k * STEP], [x + 0.05, k * STEP], [x - 0.05, (k + 1) * STEP], [x + 0.05, (k + 1) * STEP]], SEAM, 0.025);
  for (const [x0, x1, a0, a1, c] of [[-24, -20, 25, 66, OD_L], [-20, -16.4, 115, 155, BLEACH], [-27.6, -24, 100, 160, OD_L], [-20, -16.4, -20, 20, OD_L], [-24, -20, 160, 200, OD_D]]) T.pan(x0 + 0.1, x1 - 0.1, a0, a1, c, 0.02);
  for (let i = 0; i < 12; i++) { const x = -30 + rnd() * 13, a = -10 + rnd() * 200, w = 0.3 + rnd() * 0.8, q = 3 + rnd() * 8; T.quad([[x, a], [x + w, a + q * 0.3], [x + w * 0.2, a + q], [x + w * 0.9, a + q * 0.9]], [BLEACH, OD_D, ALU][i % 3], 0.045); }
  // ---- fin in slices, the first ones make the long fillet on the back ----
  for (let i = 0; i + 1 < FIN.length; i++) {
    const z0 = FIN[i][0], z1 = FIN[i + 1][0], cut = z0 >= 15.7;
    T0.hull([[z0, FIN[i][1]], [z1, FIN[i + 1][1]]].flatMap(([z, x]) => { const c = x - HINGE, t = finT(z); return [[x, 0, z], ...both.flatMap((s) => [[x - c * 0.06, s * t * 0.45, z], [x - c * 0.28, s * t, z], [HINGE, s * t * 0.8, z]])]; }), cut ? sh.C : i % 5 === 3 ? OD_L : OD);
    if (i > 1) T0.hull([[z0, FIN[i][1]], [z1, FIN[i + 1][1]]].flatMap(([z, x]) => { const c = x - HINGE, t = finT(z); return [[x + 0.1, 0, z], ...both.flatMap((s) => [[x - c * 0.06, s * (t * 0.45 + 0.06), z], [x - c * 0.1, s * (t * 0.58 + 0.05), z]])]; }), BOOT); // de-icer
  }
  for (let i = 0; i + 1 < RUD.length; i++) { const [z0, x0] = RUD[i], [z1, x1] = RUD[i + 1]; T0.hull([[z0, x0], [z1, x1]].flatMap(([z, x]) => [[x, 0.06, z], [x, -0.06, z], ...both.flatMap((s) => [[HINGE - 0.12, s * finT(z) * 0.72, z]])]), z0 >= 15.7 ? sh.D : FABRIC); }
  T0.box(HINGE - 0.05, 0, 0.2, 0.9, 2.3, 13.3, DARK);
  for (const z of [3.6, 5.2, 6.8, 8.4, 10, 11.6, 13.2, 14.8]) { const x = edge(RUD, z), t = finT(z) * 0.72; T0.hull(both.flatMap((s) => [[HINGE - 0.2, s * (t + 0.03), z], [HINGE - 0.2, s * (t + 0.03), z + 0.14], [x + 0.1, s * 0.1, z], [x + 0.1, s * 0.1, z + 0.14]]), FABRIC_D); } // ribs under the fabric
  T0.hull(both.flatMap((s) => [[-33.2, s * 0.24, 3.6], [-33.2, s * 0.24, 6.6], [-34.3, s * 0.09, 3.6], [-34.45, s * 0.09, 6.6]]), OD_L); // trim tab
  for (const s of both) {
    const z0 = 7.6, z1 = 15.6, G = face(T0, [HINGE, s * finT(z0) * 0.8, z0], [edge(FIN, z0) - (edge(FIN, z0) - HINGE) * 0.28, s * finT(z0), z0], [HINGE, s * finT(z1) * 0.8, z1], [-28, 0, 8]);
    const d = 0.25, w = wordLen('72013') * d; G.text('72013', s > 0 ? 0.6 : 0.6 + w, 1, d, YELLOW, s > 0 ? 1 : -1, 0, 0.05); G.wear(rnd, [BLEACH, OD_D, OD_L], 0.4, 5.4, 3, 7.4, 3, 0, 0.8);
    for (const z of [5.3, 10.2, 13.2]) { const x = edge(FIN, z); T0.hull([z, z + 0.1].flatMap((q) => [[HINGE, s * (finT(z) * 0.8 + 0.03), q], [x - (x - HINGE) * 0.28, s * (finT(z) + 0.03), q], [HINGE, s * 0.1, q], [x - (x - HINGE) * 0.28, s * 0.1, q]]), SEAM); }
    // ---- tailplane with fabric elevator ----
    const P = foil(T0, TSTA, s); P.body(OD, UNDER); P.boot(1.8, 12.8, 0.08, BOOT); P.skin(2.2, 13.2, 0.62, 0.99, FABRIC, 0.04); P.skin(2.2, 13.2, 0.62, 0.99, FABRIC_D, 0.04, -1); P.skin(2.2, 13.4, 0.59, 0.62, DARK, 0.06);
    for (const y of [4, 6, 8, 10, 11.8]) P.skin(y - 0.06, y + 0.06, 0.63, 0.98, FABRIC_D, 0.07); P.skin(2.4, 5.2, 0.86, 0.99, OD_L, 0.08); P.skin(6, 9, 0.14, 0.32, OD_L, 0.03); P.skin(3, 5, 0.34, 0.56, BLEACH, 0.03); for (const y of [3, 6, 9]) P.skin(y - 0.05, y + 0.05, 0.1, 0.58, SEAM, 0.04);
    const A = (v) => (s > 0 ? v : 180 - v); T.pan(-19.4, -18.4, A(6), A(26), OD_D, 0.06); T.pan(-19.3, -18.5, A(8), A(24), GLASS, 0.1);
    if (s > 0) { T.pan(-24.4, -21.6, A(-18), A(24), OD_L, 0.05); for (const x of [-24.4, -21.6]) T.pan(x - 0.06, x + 0.06, A(-18), A(24), SEAM, 0.07); T.pan(-22.1, -21.9, A(2), A(8), DARK, 0.12); } // the crew door
  }
  // tail wheel, half drawn in; the gunner's cone with his twin guns
  T0.tube([-25.4, -0.35, -1.35], [-25.4, 0.35, -1.35], 0.95, 0.95, BLACK, 12); T0.tube([-25.4, -0.42, -1.35], [-25.4, 0.42, -1.35], 0.45, 0.45, ALU, 8); T0.box(-25.2, 0, 3, 1.1, -1.15, 0.3, DARK);
  T0.hull(both.flatMap((s) => [[-32.6, s * 0.95, 0.2], [-32.6, s * 0.95, 1.7], [-32.8, s * 0.6, 2.3], [-35.2, s * 0.65, 0.2], [-35.3, s * 0.6, 1.3], [-34.3, s * 0.45, 2.2]]), GLASS); for (const s of both) { T0.tube([-32.7, s * 0.98, 1.7], [-35.3, s * 0.63, 1.3], 0.09, 0.09, OD_D, 4); T0.tube([-34.3, s * 0.47, 2.2], [-35.3, s * 0.63, 1.3], 0.09, 0.09, OD_D, 4); T0.tube([-33.9, s * 0.82, 0.2], [-33.7, s * 0.55, 2.25], 0.09, 0.09, OD_D, 4); }
  T0.bev(-34.6, 0, 2, 1.2, -0.3, 0.7, OD_D, 0.2); for (const s of both) { T0.tube([-35.4, s * 0.3, 0.1], [-37.8, s * 0.3, 0.1], 0.15, 0.12, BLACK, 6); T0.tube([-35.3, s * 0.3, 0.1], [-36.3, s * 0.3, 0.1], 0.22, 0.2, STEEL, 6); }
}

function drawWing(W, sh, s) {
  const rnd = dice(s > 0 ? 3 : 8), P = foil(W, WSTA, s);
  P.body(OD, UNDER);
  for (const [y0, y1] of [[12.6, 17.2], [23.2, 37.4]]) P.boot(y0, y1, 0.07, BOOT); // rubber strips that crack the ice
  P.skin(23.4, 36.6, 0.76, 0.995, FABRIC, 0.04); P.skin(23.4, 36.6, 0.76, 0.995, FABRIC_D, 0.04, -1); P.skin(23.3, 36.7, 0.735, 0.76, DARK, 0.06); for (const y of [25.2, 27.4, 29.6, 31.8, 34, 36]) P.skin(y - 0.06, y + 0.06, 0.77, 0.98, FABRIC_D, 0.07); P.skin(24, 27, 0.92, 0.995, OD_L, 0.08); // aileron
  P.skin(6, 22.6, 0.78, 0.79, DARK, 0.06); P.skin(6, 22.6, 0.79, 0.99, OD_L, 0.03); for (const y of [6, 14.4, 22.6, 23.3, 36.7]) P.skin(y - 0.06, y + 0.06, 0.74, 0.99, DARK, 0.07); // flaps
  for (const [y0, y1, f] of [[3.2, 34.5, 0.2], [3.2, 30, 0.52]]) P.skin(y0, y1, f, f + 0.018, BOOT, 0.05); for (const y of [12.4, 17.6, 23.1]) P.skin(y - 0.09, y + 0.09, 0.2, 0.52, BOOT, 0.05); // walkway lines, as on the photograph
  for (const y of [5.6, 8.2, 15, 26, 28.8, 31.6, 34.4]) P.skin(y - 0.05, y + 0.05, 0.08, 0.74, SEAM, 0.03);
  for (const [y0, y1, f0, f1, c] of [[12.5, 15, 0.22, 0.32, OD_L], [15, 17.5, 0.33, 0.5, BLEACH], [23.2, 26, 0.33, 0.5, OD_L], [31.6, 34.4, 0.22, 0.5, OD_L], [5.6, 8.2, 0.55, 0.73, OD_D], [15, 20, 0.55, 0.73, OD_L], [26, 28.8, 0.55, 0.73, BLEACH], [4.7, 5.6, 0.22, 0.5, BLEACH], [34.4, 37.4, 0.1, 0.4, BLEACH], [12.5, 15, 0.6, 0.73, BLEACH]]) P.skin(y0 + 0.06, y1 - 0.06, f0, f1, c, 0.02);
  for (let i = 0; i < 20; i++) { const y = 5 + rnd() * 31, f = 0.1 + rnd() * 0.6, w = 0.2 + rnd() * 0.5, q = 0.02 + rnd() * 0.05, c = [BLEACH, OD_D, ALU, BLEACH, OD_D][i % 5]; W.hull([[y, f], [y + w, f + q * 0.4], [y + w * 0.3, f + q], [y - w * 0.4, f + q * 0.7]].flatMap(([a, b]) => [P.at(a, b, 1, 0.045), P.at(a, b, 1, -0.08)]), c); }
  P.mark(29.4, 0.4, 2.35, CREAM, 0.07); P.mark(29.4, 0.4, 1.85, sh.C, 0.1);
  P.skin(37.4, 39.2, 0.12, 0.95, sh.C, 0.05); // the tip
  { const q = P.at(26.4, 0), l = P.at(38.6, 0.02); W.tube([q[0] - 0.7, q[1], q[2]], [q[0] + 0.12, q[1], q[2]], 0.42, 0.4, DARK, 10); W.tube([q[0] + 0.1, q[1], q[2]], [q[0] + 0.16, q[1], q[2]], 0.32, 0.32, '#efe6c4', 10); W.bev(l[0], l[1], 0.6, 0.6, l[2] - 0.18, 0.36, s > 0 ? '#3f7d55' : '#9a3128', 0.1); } // landing light, side light
  for (const e of ENG) {
    const y = s * e.y, z = wingZ(e.y) - 0.35, x = e.fx, inner = e === ENG[0];
    // nacelle, from the fire wall back into the wing
    lathe(W, y, z, [[x - 3.1, 2.05], [x - 5.2, 2.05], [x - 8.2, 1.7, z + 0.05], [inner ? -5.2 : -3.4, 0.55, z + 0.35]], [OD, inner ? OD_L : OD, OD], 16); lathe(W, y, z - 0.12, [[x - 3.2, 1.98], [x - 5.2, 1.98], [x - 8.4, 1.6, z - 0.2]], UNDER_D, 16);
    // cowling: polished lip, three plates with their joints, ring of cooling flaps
    for (let k = 0; k < 16; k++) for (const [st, col] of [[[[x, 1.7], [x - 0.35, 1.98], [x - 0.1, 1.52]], IRON], [[[x - 0.35, 1.98], [x - 0.85, 2.13], [x - 0.1, 1.52], [x - 0.85, 1.6]], OD_L]]) W.hull([k, k + 1].flatMap((q) => { const a = (q * Math.PI) / 8; return st.map(([xx, r]) => [xx, y + Math.cos(a) * r, z + Math.sin(a) * r]); }), col); // open in front
    lathe(W, y, z, [[x - 0.8, 2.13], [x - 2.5, 2.2]], OD, 16); W.tube([x - 0.85, y, z], [x - 0.72, y, z], 2.17, 2.16, SEAM, 16); W.tube([x - 2.5, y, z], [x - 2.12, y, z], 2.24, 2.23, sh.C, 16);
    W.tube([x - 3.15, y, z], [x - 2.45, y, z], 1.9, 1.9, SOOT, 14);
    for (let k = 0; k < 14; k++) { const a = ((k + 0.5) * 2 * Math.PI) / 14, P2 = (r, d, xx) => [xx, y + Math.cos(a + d) * r, z + Math.sin(a + d) * r]; W.hull([P2(2.18, -0.19, x - 2.5), P2(2.18, 0.19, x - 2.5), P2(2.42, -0.17, x - 3.25), P2(2.42, 0.17, x - 3.25), P2(2.08, -0.19, x - 2.5), P2(2.08, 0.19, x - 2.5), P2(2.32, -0.17, x - 3.25), P2(2.32, 0.17, x - 3.25)], k % 3 ? OD_D : OD_L); }
    // the radial engine inside: nine cylinders round the crankcase
    W.tube([x - 0.9, y, z], [x - 0.8, y, z], 1.75, 1.75, BLACK, 14); W.tube([x - 0.85, y, z], [x + 0.15, y, z], 0.72, 0.5, STEEL, 10); for (let k = 0; k < 9; k++) { const a = (k * 2 * Math.PI) / 9 + 0.2, c = Math.cos(a), q = Math.sin(a); W.tube([x - 0.55, y + c * 0.6, z + q * 0.6], [x - 0.55, y + c * 1.6, z + q * 1.6], 0.3, 0.34, k % 2 ? IRON : STEEL, 6); W.tube([x - 0.2, y + c * 0.55, z + q * 0.55], [x - 0.3, y + c * 1.5, z + q * 1.5], 0.06, 0.06, ALU, 4); }
    // exhaust pipe along the inner side, turbocharger under the nacelle, air scoop, oil streaks, chipped paint
    W.tube([x - 2.9, y - s * 2.02, z - 0.75], [x - 6.4, y - s * 1.85, z - 1.05], 0.34, 0.34, CREAM, 8); W.tube([x - 6.4, y - s * 1.85, z - 1.05], [x - 8, y - s * 0.7, z - 1.75], 0.34, 0.4, RUST, 8); W.tube([x - 2.8, y - s * 2.02, z - 0.75], [x - 3.2, y - s * 2.02, z - 0.78], 0.42, 0.42, IRON, 8);
    W.disc(x - 8.9, y, z - 2.0, 0.6, 1.15, IRON, 12); W.disc(x - 8.9, y, z - 2.15, 0.2, 0.75, SOOT, 12); W.disc(x - 8.9, y, z - 2.25, 0.15, 0.3, ALU, 8); W.bev(x - 5.6, y, 1.8, 1.5, z - 2.45, 0.7, UNDER_D, 0.25); W.box(x - 4.72, y, 0.1, 1.2, z - 2.35, 0.45, BLACK);
    for (let i = 0; i < 7; i++) { const a = 0.3 + rnd() * 2.6, l = 0.3 + rnd() * 0.7, xx = x - 3.6 - rnd() * 1.4, P2 = (r, d, q) => [q, y + Math.cos(a + d) * r, z + Math.sin(a + d) * r]; W.hull([P2(2.12, 0, xx), P2(2.12, 0.14, xx - l), P2(2.12, 0.24, xx - l * 0.3), P2(1.95, 0, xx), P2(1.95, 0.14, xx - l), P2(1.95, 0.24, xx - l * 0.3)], [ALU, BLEACH, OD_D][i % 3]); }
    for (const [d, f1] of [[-0.8, 0.66], [0.5, 0.72], [1.3, 0.6]]) P.skin(e.y + d, e.y + d + 0.45, 0.4, f1, OD_D, 0.035);
    if (inner) { W.tube([0.4, y - 0.65, z - 1.9], [0.4, y + 0.65, z - 1.9], 1.75, 1.75, BLACK, 16); for (const q of both) W.tube([0.4, y + q * 0.6, z - 1.9], [0.4, y + q * 0.72, z - 1.9], 0.95, 0.8, ALU, 12); W.box(0.4, y, 4.6, 1.9, z - 1.7, 0.4, DARK); } // the wheel shows half, as on the real one
  }
}

/** Builds the bomber into group g. Returns { props } (four propeller groups, turned every frame), { bay } (two door groups), { sec } (rigid sections for the wreck) and pose(u, t, m). */
export function buildBomber({ g, mat, S, sh }) {
  // a rigid section: its meshes sit in `inner`, the holder turns about the pivot (three.js position of the pivot, field x, y, z above the centre line)
  const section = (px, py, pz) => {
    const holder = new THREE.Group(), inner = new THREE.Group(), hp = new THREE.Vector3(px * S, (Z + pz) * S, py * S);
    holder.position.copy(hp); inner.position.copy(hp).multiplyScalar(-1);
    holder.add(inner); g.add(holder);
    return { holder, inner, hp };
  };
  const front = section(SPLIT, 0, 0), tail = section(SPLIT, 0, 0), wing = { 1: section(2.4, 2.4, 0), '-1': section(2.4, -2.4, 0) };
  const part = (sec, name, fn) => solid(sec.inner, mat, S, 0, name, sh, (p) => p.at(0, 0, 0, Z, () => fn(p, sh)));
  part(front, 'bmb-front', drawFront); part(tail, 'bmb-tail', drawTail); for (const s of [1, -1]) part(wing[s], 'bmb-wing' + s, (p) => drawWing(p, sh, s));

  // ---------- propellers: three broad blades on a polished dome ----------
  const props = [], bay = [], blur = new THREE.MeshBasicMaterial({ color: '#141414', transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide });
  [1, -1].forEach((s) => ENG.forEach((e) => {
    const { holder, hp } = wing[s], pg = new THREE.Group(); pg.position.set((e.fx + 0.35) * S - hp.x, (Z + wingZ(e.y) - 0.35) * S - hp.y, s * e.y * S - hp.z); holder.add(pg);
    solid(pg, mat, S, 0, 'bmb-prop', sh, (p) => {
      p.tube([-0.25, 0, 0], [0.45, 0, 0], 0.62, 0.62, STEEL, 10); p.tube([0.45, 0, 0], [1.25, 0, 0], 0.46, 0.42, ALU, 10); p.tube([1.25, 0, 0], [1.55, 0, 0], 0.42, 0.16, ALU, 10);
      for (let k = 0; k < 3; k++) {
        const a = (k * 2 * Math.PI) / 3 + 0.4, ca = Math.cos(a), sa = Math.sin(a), chord = (r) => (r < 1.4 ? 0.5 + 0.5 * (r - 0.5) : r < 3 ? 0.95 + 0.14 * (r - 1.4) : 1.17 - 0.2 * (r - 3)), twist = (r) => 0.95 - 0.13 * r;
        const P = (r, c, d) => { const q = twist(r), u = c * Math.cos(q) - d * Math.sin(q), x = c * Math.sin(q) + d * Math.cos(q); return [x + 0.1, r * sa + u * ca, r * ca - u * sa]; };
        p.tube(P(0.4, 0, 0), P(1.1, 0, 0), 0.24, 0.2, STEEL, 7);
        for (const [r0, r1, col, w1] of [[0.9, 2, BLACK, 1], [2, 3.2, BLACK, 1], [3.2, PR - 0.75, BLACK, 1], [PR - 0.75, PR, sh.C, 0.62]]) p.hull([[r0, 1], [r1, w1]].flatMap(([r, w]) => { const c = (chord(r) / 2) * w; return [P(r, c, 0), P(r, -c, 0), P(r, c * 0.35, 0.09), P(r, c * 0.35, -0.05)]; }), col);
      }
    });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 24), blur);
    disc.rotation.y = Math.PI / 2; disc.scale.setScalar(PR * S); pg.add(disc);
    props.push(pg);
  }));

  // ---------- bomb bay doors: hinged on the outer edges, swing outwards and down ----------
  for (const s of [-1, 1]) {
    const dg = new THREE.Group(); dg.position.set(-front.hp.x, (Z + BAY_Z) * S - front.hp.y, s * BAY_W * S - front.hp.z); front.holder.add(dg);
    solid(dg, mat, S, 0, 'bmb-door' + s, sh, (d) => {
      const arc = [[0, 0], [-s * 0.602, -0.431], [-s * 1.74, -0.675]], cut = (x0, x1, c0, c1, col) => { for (let i = 0; i < 2; i++) d.hull([x0, x1].flatMap((x) => [arc[i], arc[i + 1]].flatMap(([y, z]) => [[x, y, z - c0], [x, y, z + c1]])), col); };
      cut(-BAY_X + 0.05, BAY_X - 0.05, 0, 0.14, UNDER); for (const x of [-7.7, -3.9, 0, 3.9, 7.7]) cut(x - 0.12, x + 0.12, 0.03, 0.2, UNDER_D);
      d.box(0, -s * 1.7, BAY_X * 2 - 0.4, 0.1, -0.72, 0.1, DARK); d.box(0, -s * 0.05, BAY_X * 2 - 0.4, 0.14, -0.06, 0.12, STEEL); d.box(5.9, -s * 1.2, 2.4, 0.6, -0.6, 0.06, sh.C);
    }); bay.push(dg);
  }
  const doors = [{ g: bay[0], s: -1 }, { g: bay[1], s: 1 }];

  // called every frame after poseUnit: propellers turn, doors open while the bombs fall (u.rc is 1 at the drop and falls to 0)
  let open = 0, last = 0;
  const pose = (u = {}, t = 0) => {
    const dt = last ? Math.min(0.1, Math.max(0, (t - last) / 1000)) : 0; last = t;
    for (let i = 0; i < props.length; i++) props[i].rotation.x = -(t * (0.046 + 0.0012 * i) + i * 1.9);
    const want = (u.rc || 0) > 0.05 ? 1 : 0;
    open += (want - open) * (1 - Math.exp(-dt * (want ? 9 : 4)));
    if (Math.abs(want - open) < 0.004) open = want;
    for (const d of doors) d.g.rotation.x = -d.s * open * 1.15; // about the forward axis: the free edge swings outwards and down
  };
  pose();
  return { props, bay, sec: { front, tail, wing }, pose };
}
