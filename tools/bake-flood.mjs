// bake-flood.mjs - computes the dam break of "Tauziehen" once and writes it down; the game only plays it back (public/tug-field.js).
// Shallow water equations on a grid (finite volumes, HLL flux, hydrostatic reconstruction for the bed, dry ground, bed friction), so the
// front, the reflections off the walls and the foam come out of the physics. Run: node tools/bake-flood.mjs [--preview <png>]
// Writes public/tug-flood.png (a film of the water: red = depth, green = foam, blue = wet ground) and public/tug-flood-data.js (grid, drifting wood).
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

// Field units (34 = 1 m). u: along the flow, away from the house; 0 = the middle of the gate. v: across the lane, 0 = its back edge.
const DX = 20, U0 = -280, V0 = -120, NX = 96, NY = 77, G = 9.81 * 34;
const FPS = 10, FRAMES = 72, COLS = 8, H_MAX = 220;
const N = NX * NY, at = (i, j) => j * NX + i;
const uOf = (i) => U0 + (i + 0.5) * DX, vOf = (j) => V0 + (j + 0.5) * DX;

let seed = 7; const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const step01 = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

// ---- the ground: falls gently away from the house, the stone lined spillway across the lane lies lower, rubble breaks the front ----
const bed = new Float64Array(N), solid = new Uint8Array(N);
const rubble = Array.from({ length: 46 }, () => ({ u: 190 + rnd() * 1300, v: rnd() * 1400, r: 30 + rnd() * 45, h: 5 + rnd() * 12 }))
  .concat([{ u: -20, v: 80, r: 46, h: 30 }, { u: 70, v: 190, r: 40, h: 22 }]); // what is left of the gate splits the jet
for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
  const u = uOf(i), v = vOf(j), n = at(i, j);
  let z = Math.max(0, 1640 - u) * 0.026;
  if (u < 140) z -= 20 * (1 - step01(95, 140, u));
  for (const b of rubble) { const d = Math.hypot(u - b.u, v - b.v) / b.r; if (d < 1) z += b.h * (1 - d * d); }
  bed[n] = z;
  solid[n] = u < -170 || (v < 0 && Math.abs(u) > 130) ? 1 : 0; // the bank on the house side and the back edge but for the gate; over the front edge it runs off into the sand
}

let h = new Float64Array(N), hu = new Float64Array(N), hv = new Float64Array(N);
const foam = new Float64Array(N), wet = new Float64Array(N), DRY = 0.4;
const vel = (n, a) => (h[n] > DRY ? a[n] / Math.max(h[n], 2) : 0);

/** HLL flux across a face; l and r: depth, speed across the face, speed along it. */
function flux(hl, ul, tl, hr, ur, tr, out) {
  if (hl <= DRY && hr <= DRY) { out[0] = out[1] = out[2] = 0; return out; }
  const cl = Math.sqrt(G * hl), cr = Math.sqrt(G * hr);
  const sl = hl <= DRY ? ur - 2 * cr : hr <= DRY ? ul - cl : Math.min(ul - cl, ur - cr);
  const sr = hr <= DRY ? ul + 2 * cl : hl <= DRY ? ur + cr : Math.max(ul + cl, ur + cr);
  const fl0 = hl * ul, fl1 = hl * ul * ul + 0.5 * G * hl * hl, fr0 = hr * ur, fr1 = hr * ur * ur + 0.5 * G * hr * hr;
  if (sl >= 0) { out[0] = fl0; out[1] = fl1; out[2] = fl0 * tl; return out; }
  if (sr <= 0) { out[0] = fr0; out[1] = fr1; out[2] = fr0 * tr; return out; }
  const d = sr - sl;
  out[0] = (sr * fl0 - sl * fr0 + sl * sr * (hr - hl)) / d;
  out[1] = (sr * fl1 - sl * fr1 + sl * sr * (fr0 - fl0)) / d;
  out[2] = out[0] * (out[0] >= 0 ? tl : tr);
  return out;
}

const F = [0, 0, 0];
let dh = new Float64Array(N), dhu = new Float64Array(N), dhv = new Float64Array(N);
/** One face between cell l and cell r; x: the face stands across u (else across v). r = -1 / l = -1: the edge of the grid. */
function face(l, r, x, dt) {
  const wallL = l < 0 || solid[l], wallR = r < 0 || solid[r];
  if (wallL && wallR) return;
  const a = wallL ? r : l, b = wallR ? l : r; // behind a wall lies the mirror of the cell in front of it
  const zl = bed[a], zr = bed[b], zf = Math.max(zl, zr);
  const hl = Math.max(0, h[a] + zl - zf), hr = Math.max(0, h[b] + zr - zf);
  let un = x ? vel(a, hu) : vel(a, hv), ut = x ? vel(a, hv) : vel(a, hu), vn = x ? vel(b, hu) : vel(b, hv), vt = x ? vel(b, hv) : vel(b, hu);
  if (wallL) un = -un;
  if (wallR) vn = -vn;
  flux(hl, un, ut, hr, vn, vt, F);
  const k = dt / DX, n = x ? dhu : dhv, t = x ? dhv : dhu;
  if (!wallL) { dh[l] -= k * F[0]; n[l] -= k * (F[1] + 0.5 * G * (h[l] * h[l] - hl * hl)); t[l] -= k * F[2]; }
  if (!wallR) { dh[r] += k * F[0]; n[r] += k * (F[1] + 0.5 * G * (h[r] * h[r] - hr * hr)); t[r] += k * F[2]; }
}

/** The water that shoots out of the broken gate: height and speed at the top row of the gate. */
function inflow(t) {
  const k = 1 - step01(1.9, 3.3, t);
  if (k <= 0) return;
  for (let i = 0; i < NX; i++) {
    const u = uOf(i); if (Math.abs(u) > 130) continue;
    for (let j = 0; j < 2; j++) { const n = at(i, j), d = 240 * k * (1 - 0.35 * (u / 130) ** 2); h[n] = d; hv[n] = d * 560; hu[n] = d * 430; }
  }
}

let t = 0;
function advance(dt) {
  inflow(t);
  dh.set(h); dhu.set(hu); dhv.set(hv);
  for (let j = 0; j < NY; j++) {
    for (let i = 0; i <= NX; i++) {
      if (i === NX) { const n = at(NX - 1, j); if (!solid[n] && h[n] > DRY && hu[n] > 0) { const q = (dt / DX) * hu[n]; dh[n] -= Math.min(q, h[n]); } continue; } // the far end is open
      face(i ? at(i - 1, j) : -1, at(i, j), true, dt);
    }
  }
  for (let i = 0; i < NX; i++) for (let j = 0; j <= NY; j++) {
    if (j === NY) { const n = at(i, NY - 1); if (!solid[n] && h[n] > DRY && hv[n] > 0) dh[n] -= Math.min((dt / DX) * hv[n], h[n]); continue; }
    face(j ? at(i, j - 1) : -1, at(i, j), false, dt);
  }
  for (let n = 0; n < N; n++) {
    let d = dh[n];
    if (d <= DRY) { h[n] = Math.max(0, d); hu[n] = hv[n] = 0; continue; }
    let a = dhu[n] / Math.max(d, 2), b = dhv[n] / Math.max(d, 2);
    const drag = 1 / (1 + dt * 0.011 * Math.hypot(a, b) / Math.max(d, 4) ** 0.8);
    a *= drag; b *= drag;
    const s = Math.hypot(a, b), cap = 1100 / Math.max(s, 1100);
    d = Math.max(0, d - dt * 0.9); // the sand drinks
    h[n] = d; hu[n] = d * a * cap; hv[n] = d * b * cap;
  }
  froth(dt);
  t += dt;
}

/** Foam: born where the water piles up, breaks or tumbles; carried along by the current; dies slowly. */
function froth(dt) {
  const next = new Float64Array(N);
  for (let j = 1; j < NY - 1; j++) for (let i = 1; i < NX - 1; i++) {
    const n = at(i, j); if (h[n] <= DRY || solid[n]) continue;
    const u = vel(n, hu), v = vel(n, hv);
    const x = Math.max(1, Math.min(NX - 2.001, i - (u * dt) / DX)), y = Math.max(1, Math.min(NY - 2.001, j - (v * dt) / DX));
    const a = Math.floor(x), b = Math.floor(y), p = x - a, q = y - b;
    let f = (foam[at(a, b)] * (1 - p) + foam[at(a + 1, b)] * p) * (1 - q) + (foam[at(a, b + 1)] * (1 - p) + foam[at(a + 1, b + 1)] * p) * q;
    const squeeze = -(vel(n + 1, hu) - vel(n - 1, hu) + vel(n + NX, hv) - vel(n - NX, hv)) / (2 * DX);
    const steep = Math.hypot(h[n + 1] - h[n - 1], h[n + NX] - h[n - NX]) / (2 * DX);
    const front = [n - 1, n + 1, n - NX, n + NX].some((m) => !solid[m] && h[m] <= DRY) ? 1 : 0;
    const speed = Math.hypot(u, v);
    f += dt * (0.16 * Math.max(0, squeeze - 1.4) + 1.1 * Math.max(0, steep - 0.3) * (speed / 300) + 7.5 * front * Math.min(1, speed / 240));
    next[n] = Math.min(1, f * Math.exp(-dt * 1.45));
    wet[n] = 1;
  }
  foam.set(next);
}

// ---- the wood of the gate drifts along ----
const wood = Array.from({ length: 14 }, (_, i) => ({ u: -90 + rnd() * 180, v: 10 + rnd() * 60, from: 0.05 + i * 0.11, yaw: rnd() * 6.3, spin: (rnd() - 0.5) * 2, z: 0, out: false, path: [] }));
function drift(dt) {
  for (const w of wood) {
    if (t < w.from) continue;
    const i = Math.max(1, Math.min(NX - 2, Math.floor((w.u - U0) / DX))), j = Math.max(1, Math.min(NY - 2, Math.floor((w.v - V0) / DX))), n = at(i, j);
    if (h[n] > 6) {
      const u = vel(n, hu), v = vel(n, hv);
      w.u += u * dt * 0.92; w.v = Math.max(20, Math.min(1380, w.v + v * dt * 0.92));
      w.yaw += dt * (w.spin + (vel(n + NX, hu) - vel(n - NX, hu) - vel(n + 1, hv) + vel(n - 1, hv)) / (4 * DX)) * Math.min(1, Math.hypot(u, v) / 120);
    }
    w.z = h[n];
  }
}

// ---- run and write ----
const AW = NX * COLS, AH = NY * Math.ceil(FRAMES / COLS), film = new Uint8Array(AW * AH * 3);
let frontMax = 0; const fronts = [];
for (let f = 0; f < FRAMES; f++) {
  const until = f / FPS;
  while (t < until - 1e-9) {
    let fast = 1;
    for (let n = 0; n < N; n++) if (h[n] > DRY) fast = Math.max(fast, Math.abs(vel(n, hu)) + Math.abs(vel(n, hv)) + 2 * Math.sqrt(G * h[n]));
    const dt = Math.min(until - t, (0.42 * DX) / Math.max(fast, 900));
    advance(dt); drift(dt);
  }
  const fade = 1 - step01(FRAMES / FPS - 1.6, FRAMES / FPS - 0.1, until); // the last of it sinks into the sand
  const ox = (f % COLS) * NX, oy = Math.floor(f / COLS) * NY;
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const n = at(i, j), p = 3 * ((oy + j) * AW + ox + i), d = solid[n] ? 0 : h[n] * fade;
    film[p] = Math.round(Math.sqrt(Math.min(1, d / H_MAX)) * 127) * 2; // square root: thin water keeps its steps
    film[p + 1] = d > DRY ? Math.round(foam[n] * fade * 63) * 4 : 0;
    film[p + 2] = wet[n] ? 255 : 0;
    if (d > 8) frontMax = Math.max(frontMax, uOf(i));
  }
  fronts.push(Math.round(frontMax));
  for (const w of wood) w.path.push(t < w.from || w.z < 3 && w.path.length < 3 ? 0 : [Math.round(w.u), Math.round(w.v), Math.round(w.z * fade), Math.round(w.yaw * 100) / 100]);
}

const CRC = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (buf) => { let c = 0xffffffff; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const len = Buffer.alloc(4), sum = Buffer.alloc(4), body = Buffer.concat([Buffer.from(type), data]); len.writeUInt32BE(data.length); sum.writeUInt32BE(crc(body)); return Buffer.concat([len, body, sum]); };
function png(w, h2, rgb) {
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h2, 4); head[8] = 8; head[9] = 2;
  const rows = Buffer.alloc((3 * w + 1) * h2);
  for (let y = 0; y < h2; y++) {
    rows[y * (3 * w + 1)] = 2; // each row as the difference to the one above: the film packs far smaller
    for (let x = 0; x < 3 * w; x++) rows[y * (3 * w + 1) + 1 + x] = (rgb[y * 3 * w + x] - (y ? rgb[(y - 1) * 3 * w + x] : 0)) & 255;
  }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

const out = png(AW, AH, film);
writeFileSync(new URL('../public/tug-flood.png', import.meta.url), out);
const data = `// written by tools/bake-flood.mjs: the grid of the baked dam break and the wood that drifts in it. Do not edit by hand.
export const FLOOD = { dx: ${DX}, u0: ${U0}, v0: ${V0}, nx: ${NX}, ny: ${NY}, cols: ${COLS}, frames: ${FRAMES}, fps: ${FPS}, hMax: ${H_MAX} };
/** How far the water has come by each frame, in field units from the gate. */
export const FRONT = ${JSON.stringify(fronts)};
/** Per piece of wood and frame: [u, v, depth, turn], 0 before it is loose. */
export const WOOD = ${JSON.stringify(wood.map((w) => w.path))};
`;
writeFileSync(new URL('../public/tug-flood-data.js', import.meta.url), data);
console.log('film', AW + 'x' + AH, (out.length / 1024).toFixed(0) + ' KB, data', (data.length / 1024).toFixed(0) + ' KB, front per second', fronts.filter((_, i) => i % FPS === 0).join(' '));

const pv = process.argv.indexOf('--preview');
if (pv > 0) { // a sheet of every sixth frame: depth as blue, foam as white
  const sheet = new Uint8Array(NX * 4 * NY * 3 * 3);
  for (let k = 0; k < 12; k++) {
    const f = k * 6 + 2, sx = (f % COLS) * NX, sy = Math.floor(f / COLS) * NY, ox = (k % 4) * NX, oy = Math.floor(k / 4) * NY;
    for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
      const s = 3 * ((sy + j) * AW + sx + i), d = 3 * ((oy + j) * NX * 4 + ox + i), depth = film[s] / 254, fm = film[s + 1] / 252, wall = solid[at(i, j)];
      const c = wall ? [90, 80, 60] : depth > 0.04 ? [30 + 225 * fm, 90 + 100 * (1 - depth) + 150 * fm, 140 + 100 * fm] : [214, 184, 134];
      sheet.set(c.map((x) => Math.min(255, x)), d);
    }
  }
  writeFileSync(process.argv[pv + 1], png(NX * 4, NY * 3, sheet));
}
