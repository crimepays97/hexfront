// world-plants.js - what grows in the desert world: date palms (young, grown, old, dead), groves with undergrowth, dry grass, bushes, agaves,
// prickly pears, thorn trees and rocks. Drawn with the collector of world-kit.js; every plant takes its numbers from the r() it is given
// (seeded by the caller from position and index), so both browsers see the same world.
// Wind: every corner carries how far it may move (aWind.x, world units) and the phase of its plant (aWind.y); windMaterial() bends them in
// the vertex shader, so the swaying costs nothing on the CPU. The trunk bends a little, the fronds more towards their tips.
import * as THREE from 'three';
import { mixc, shade, pick, mt, rng, makeWorldKit } from './world-kit.js';
import { M } from './world-mats.js';
import { PERF } from './perf.js';
import { leafPicture, LEAF_V, LEAF_F } from './leafage.js';
import { ROOMS, ROOM_LIGHT, ROOM_HV, ROOM_V, ROOM_HF, ROOM_F } from './rooms.js';

export const WIND = { t: { value: 0 }, dir: { value: new THREE.Vector2(0.94, 0.34) }, gust: { value: 1 } };
const WIND_A = Math.atan2(0.34, 0.94); // the prevailing direction
/** The one wind of the whole picture (docs/packages/modell-ueberarbeitung.md, part "Welt"): call once a frame. Time, slow gusts (strength 0.1 .. 1.5,
 *  periods of 20 s to two minutes) and a direction that veers a little. Palms, grass, washing, awnings, the base flags, the house flags and the
 *  smoke all read WIND. Picture only: the time is the clock of the browser, never the state of the match. Performance mode: no wind at all. */
export function tickWind(now = performance.now()) {
  const t = now / 1000;
  WIND.t.value = t; ROOMS.value = PERF.on ? 0 : 1;
  if (PERF.on) { WIND.gust.value = 0; return; }
  WIND.gust.value = Math.max(0.1, 0.8 + 0.38 * Math.sin(t * 0.11) + 0.22 * Math.sin(t * 0.047 + 1.3) + 0.12 * Math.sin(t * 0.31 + 0.6));
  const a = WIND_A + 0.3 * Math.sin(t * 0.031) + 0.08 * Math.sin(t * 0.17 + 2);
  WIND.dir.value.set(Math.cos(a), Math.sin(a));
}
/** Vertex colours, both sides drawn (leaves are single faces), corners swaying by aWind. Set WIND.t.value to the time in seconds once a frame. */
export function windMaterial() { // and the sprays of leaves are cut out (leafage.js)
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uWT = WIND.t; sh.uniforms.uWD = WIND.dir; sh.uniforms.uWG = WIND.gust; sh.uniforms.tLeaf = { value: leafPicture() }; sh.uniforms.uRoom = ROOMS; sh.uniforms.uRoomL = ROOM_LIGHT;
    sh.vertexShader = ROOM_HV + 'attribute vec2 aWind; varying vec3 vLeaf; uniform float uWT; uniform vec2 uWD; uniform float uWG;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      ${LEAF_V} ${ROOM_V} { float ph = mod(aWind.y, 100.0), w = aWind.y > 999.0 ? 0.0 : aWind.x * uWG;
        float s = sin(uWT * 1.15 + ph) * 0.55 + sin(uWT * 2.6 + ph * 1.7) * 0.25 + sin(uWT * 0.37 + ph * 0.3) * 0.5 + 0.35;
        transformed.xz += uWD * (s * w);
        transformed.y += sin(uWT * 3.3 + ph * 2.1 + w * 60.0) * w * 0.3; }`);
    sh.fragmentShader = ROOM_HF + 'varying vec3 vLeaf; uniform sampler2D tLeaf;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>' + LEAF_F + ROOM_F).replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n if (vLeaf.z > 0.5) normal = normalize(vNormal);'); // a leaf is lit the same from both sides
  };
  m.customProgramCacheKey = () => 'wind';
  return m;
}

const GREENS = [ // per tree: [dark base, body, light tip]
  ['#3d5a24', '#587a30', '#8fa04a'], ['#44582a', '#667a38', '#9aa255'], ['#38552a', '#4f7434', '#7f9a4c'], ['#4a5a2c', '#72803a', '#aaa85c'],
];
const DRY = ['#7a6238', '#8f7444', '#a08650'], TRUNK = [['#6a5034', '#7c6040'], ['#5f4a32', '#74593c'], ['#74583a', '#886a46']];
const STRAW = ['#8a8a4a', '#a39a5c', '#b8a866', '#76783e', '#c2b070', '#948c50'];
const OLIVE = ['#6f7440', '#7d7f48', '#5f6a3a', '#878a50', '#6a6e3c'];
const ROCK = ['#a8845c', '#97764f', '#b8966a', '#8a6c4a', '#9c8464', '#b39a74'];

/** One frond: a rib that rises at `el` from `top`, heads towards `a`, and droops; leaflets hang from both sides (two per piece of the rib). */
function frond(k, top, a, el, L, wid, droop, cols, r, w0, wS, seg = 6, curl = 0) {
  const ca = Math.cos(a), sa = Math.sin(a), ce = Math.cos(el), se = Math.sin(el), sx = -sa, sy = ca;
  const pt = (t) => { const d = L * ce * t * (1 - 0.12 * t * droop) + L * 0.1 * droop * t * t * (se > 0.7 ? 1 : 0), c = curl * t * t * L; return [top[0] + ca * d + sx * c, top[1] + sa * d + sy * c, top[2] + L * (se * t - droop * t * t), w0 + wS * t * t]; };
  const width = (t) => wid * (0.3 + 0.7 * Math.sin(Math.PI * Math.min(1, t * 1.12))) * (1 - t * t * t * 0.7);
  const stem = pt(0.1), dark = cols[0], rib = mixc(cols[1], '#b0a060', 0.35);
  mt(cols === DRY ? M.straw : M.leaf);
  k.quad([top[0] + sx * 0.7, top[1] + sy * 0.7, top[2], w0], [top[0] - sx * 0.7, top[1] - sy * 0.7, top[2], w0], [stem[0] - sx * 0.5, stem[1] - sy * 0.5, stem[2], stem[3]], [stem[0] + sx * 0.5, stem[1] + sy * 0.5, stem[2], stem[3]], rib); // the bare stalk
  const n = seg * 2;
  for (let i = 0; i < n; i++) {
    const t0 = 0.1 + 0.9 * (i / n), t1 = 0.1 + 0.9 * ((i + 1) / n), tm = (t0 + t1) / 2, b0 = pt(t0), b1 = pt(t1), wd = width(tm) * (0.85 + r() * 0.3);
    const fx = (b1[0] - b0[0]) * 0.9, fy = (b1[1] - b0[1]) * 0.9, fz = (b1[2] - b0[2]) * 0.9, hang = wd * (0.32 + 0.3 * tm), mid = [(b0[0] + b1[0]) / 2, (b0[1] + b1[1]) / 2, (b0[2] + b1[2]) / 2];
    const cb = mixc(dark, cols[1], Math.min(1, tm * 1.6)), ct = shade(mixc(cols[1], cols[2], tm), 0.92 + r() * 0.18), wt = (b0[3] + b1[3]) / 2 * 1.12;
    for (const s of [-1, 1]) k.tri(b0, b1, [mid[0] + sx * wd * s + fx, mid[1] + sy * wd * s + fy, mid[2] - hang + fz, wt], null, null, [cb, shade(cb, s > 0 ? 1.08 : 0.9), s > 0 ? ct : shade(ct, 0.86)]);
  }
}

/** A palm. o.kind: 'date' (grown), 'young' (short, upright fronds), 'old' (tall, thin crown, a thick skirt of dead fronds), 'dead' (a stump with hanging remains);
 *  o.h height of the crown in kit units, o.s size of everything. About 300 to 500 triangles. */
export function palmTree(k, x, y, r, o = {}) {
  const kind = o.kind || 'date', s = o.s || 1, S = k.S;
  const h = (o.h || (kind === 'young' ? 26 + r() * 16 : kind === 'old' ? 112 + r() * 22 : 78 + r() * 40)) * s;
  k.phase = r() * 6.283;
  const la = r() * 6.283, lean = h * (kind === 'young' ? 0.04 : 0.07 + r() * 0.2), bend = (r() - 0.5) * h * 0.1;
  const off = (q) => { const l = lean * Math.pow(q, 1.7), b = bend * Math.sin(q * 3.14159); return [x + Math.cos(la) * l - Math.sin(la) * b, y + Math.sin(la) * l + Math.cos(la) * b]; };
  const R0 = (kind === 'young' ? 5 : 4.1) * s * (0.9 + r() * 0.25), R1 = R0 * (kind === 'young' ? 0.8 : 0.6), tc = pick(r, TRUNK), gr = pick(r, GREENS);
  const stump = kind === 'dead' ? 0.55 + r() * 0.3 : 1, n = Math.max(3, Math.round((h * stump) / (10.5 * s))), wT = (kind === 'young' ? 0.5 : 1.5) * s * S;
  mt(M.bark);
  k.frustum(x, y, 0, R0 * 1.75, R0 * 1.1, 3.2 * s, shade(tc[0], 0.8), 7, { cap: false, rot: r() }); // the root mound
  for (let i = 0; i < n; i++) { // the trunk in rings: every ring is wider at its top than the next one at its foot (the scars of fallen fronds)
    const q0 = (i / n) * stump, q1 = ((i + 1) / n) * stump, p0 = off(q0), p1 = off(q1), rad = R0 + (R1 - R0) * q0, f = 0.82 + 0.3 * (i / n) + (r() - 0.5) * 0.08;
    k.frustum(p0[0], p0[1], q0 * h, rad * 0.9, rad * 1.13, (q1 - q0) * h, shade(tc[i % 2], f * 0.92), 6, { dx: p1[0] - p0[0], dy: p1[1] - p0[1], c1: shade(tc[i % 2], f * 1.1), rot: i * 0.52, w0: wT * q0 * q0, w1: wT * q1 * q1 });
  }
  const tp = off(stump), top = [tp[0], tp[1], h * stump], wC = wT * stump * stump;
  if (kind === 'dead') { // broken off: a splintered end, two or three brown fronds hanging down, one lying on the ground
    k.frustum(tp[0], tp[1], top[2], R1 * 1.05, 0, 7 * s, shade(tc[0], 0.7), 5, { dx: 2 * s, w0: wC, w1: wC });
    for (let i = 0, m = 2 + Math.floor(r() * 2); i < m; i++) frond(k, [top[0], top[1], top[2] - 2 * s], r() * 6.283, -0.9 - r() * 0.4, (20 + r() * 10) * s, 5 * s, 0.25, DRY, r, wC, 1.2 * s * S, 4);
    const fa = r() * 6.283; frond(k, [x + Math.cos(fa) * 14 * s, y + Math.sin(fa) * 14 * s, 1.5 * s], fa + 0.4, 0.05, 30 * s, 6 * s, 0.03, DRY, r, 0, 0.3 * s * S, 5);
    return;
  }
  mt(M.bark);
  k.frustum(tp[0], tp[1], top[2] - 1 * s, R1 * 1.15, R1 * 1.75, 6 * s, mixc(tc[1], DRY[0], 0.5), 7, { w0: wC, w1: wC, rot: r() }); // the boot under the crown: stubs of old fronds
  const ct = [top[0], top[1], top[2] + 4 * s];
  const nf = kind === 'young' ? 9 + Math.floor(r() * 2) : kind === 'old' ? 8 + Math.floor(r() * 2) : 12 + Math.floor(r() * 3), L0 = (kind === 'young' ? 30 : 38) * s * (1 + Math.min(0.25, h / (520 * s)));
  const a0 = r() * 6.283;
  for (let i = 0; i < nf; i++) {
    const a = a0 + i * 2.39996 + (r() - 0.5) * 0.35, ring = kind === 'young' ? (i % 2 ? 0 : 1) : i % 3;
    const el = ring === 0 ? 0.95 + r() * 0.3 : ring === 1 ? 0.45 + r() * 0.3 : 0.02 + r() * 0.28, L = L0 * (ring === 0 ? 0.82 : 1) * (0.88 + r() * 0.24);
    const cols = ring === 2 && r() < 0.35 ? [gr[0], mixc(gr[1], DRY[1], 0.45), mixc(gr[2], DRY[2], 0.5)] : gr;
    frond(k, ct, a, el, L, (kind === 'young' ? 8 : 9.5) * s, ring === 0 ? 0.42 + r() * 0.2 : ring === 1 ? 0.6 + r() * 0.25 : 0.72 + r() * 0.3, cols, r, wC, (2.6 + r() * 1.2) * s * S, kind === 'young' ? 5 : 6, (r() - 0.5) * 0.25);
  }
  for (let i = 0, m = kind === 'old' ? 5 + Math.floor(r() * 3) : kind === 'young' ? 0 : 2 + Math.floor(r() * 3); i < m; i++) // the skirt of dead fronds
    frond(k, [top[0], top[1], top[2]], a0 + i * 2.1 + r(), -0.75 - r() * 0.5, L0 * (0.55 + r() * 0.25), 5.5 * s, 0.22, DRY, r, wC, 1.3 * s * S, 4);
  if (kind !== 'young') for (let i = 0, m = Math.floor(r() * 4); i < m; i++) { // bunches of dates on a stalk
    mt(M.none);
    const a = a0 + i * 2.2 + r(), d = (5 + r() * 3) * s, bx = top[0] + Math.cos(a) * d, by = top[1] + Math.sin(a) * d, bz = top[2] - (5 + r() * 4) * s;
    k.tri([top[0], top[1], top[2] + 2 * s, wC], [bx - 0.4, by, bz + 3 * s, wC], [bx + 0.4, by, bz + 3 * s, wC], '#a08650');
    k.blob(bx, by, bz, 2.5 * s, 2.5 * s, 3.8 * s, pick(r, ['#b5702c', '#c98a2e', '#8a4a22', '#d0a040']), r, 0.25, true, 0.2, wC * 1.1);
  }
}
/** A palm of a random kind and size, as they stand alone in the open (mostly grown ones). */
export function palm(k, x, y, r, s = 1) {
  const q = r();
  palmTree(k, x, y, r, q < 0.56 ? { kind: 'date', h: 62 + r() * 36, s } : q < 0.8 ? { kind: 'young', s } : q < 0.93 ? { kind: 'old', h: 100 + r() * 24, s } : { kind: 'dead', h: 60 + r() * 40, s });
}

/** A tuft of dry grass: n blades, each one leaning triangle. */
export function grassTuft(k, x, y, r, n = 6, hgt = 8) {
  k.phase = r() * 6.283;
  mt(M.leaf);
  for (let i = 0; i < n; i++) {
    const a = r() * 6.283, d = r() * 3.5, bx = x + Math.cos(a) * d, by = y + Math.sin(a) * d, h = hgt * (0.5 + r() * 0.8), l = h * (0.15 + r() * 0.45), c = pick(r, STRAW), wa = a + 1.57;
    k.tri([bx + Math.cos(wa) * 0.7, by + Math.sin(wa) * 0.7, 0], [bx - Math.cos(wa) * 0.7, by - Math.sin(wa) * 0.7, 0], [bx + Math.cos(a) * l, by + Math.sin(a) * l, h, 0.9 * k.S * (h / 8)], null, null, [shade(c, 0.7), shade(c, 0.75), shade(c, 1.12)]);
  }
}
/** Dry grass over a round patch of radius R: n tufts. */
export function grassPatch(k, x, y, R, n, r) { for (let i = 0; i < n; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * R; grassTuft(k, x + Math.cos(a) * d, y + Math.sin(a) * d, r, 3 + Math.floor(r() * 4), 5 + r() * 6); } }

/** A low desert bush (Ben 18.12.2026: as finely made as the palms, in every mode): bare twigs that fan out from one root and bend over, each
 *  set with small pointed leaves on both sides and one or two side shoots; a few dry leaves among the green, lighter towards the top.
 *  About 330 triangles, 90 in the performance mode. It takes from r() exactly the numbers the old bush of lumps took (that one is still
 *  drawn, into nothing), so everything the caller draws after it (the palms of a grove ...) stands where it stood. */
export function bush(k, x, y, r, s = 1) {
  let seed = 7; const rr = () => { const v = r(); seed = (Math.imul(seed, 31) + Math.floor(v * 65536)) >>> 0; return v; };
  bushLumps(makeWorldKit(k.S), x, y, rr, s);
  const q = rng(seed), slim = PERF.on, c = pick(q, OLIVE), c2 = pick(q, OLIVE), W = 0.5 * s * k.S, H = 13 * s, bark = pick(q, ['#6a5a3c', '#75603e', '#5e5038']);
  k.phase = q() * 6.283;
  const leaf = (p, a, el, len, wid, col) => { // one leaf: its foot across the twig, its point out and up
    const dx = Math.cos(a) * Math.cos(el), dy = Math.sin(a) * Math.cos(el), dz = Math.sin(el), ax = -Math.sin(a) * wid, ay = Math.cos(a) * wid, wv = W * (0.6 + 1.8 * p[2] / H);
    k.tri([p[0] - ax, p[1] - ay, p[2] - wid * 0.3, wv], [p[0] + ax, p[1] + ay, p[2] + wid * 0.3, wv], [p[0] + dx * len, p[1] + dy * len, p[2] + dz * len, wv * 1.25], null, null, [shade(col, 0.68), shade(col, 0.8), shade(col, 1.12)]);
  };
  const tone = (z) => { const dry = q() < 0.1; return shade(dry ? pick(q, DRY) : mixc(c, c2, q()), 0.78 + 0.36 * Math.min(1, z / H) + q() * 0.12); };
  const shoot = (x0, y0, z0, a, el, L, n, th) => { // a twig from a point: bends over towards its tip, leaves on alternate sides
    const ca = Math.cos(a), sa = Math.sin(a), pt = (t) => [x0 + ca * L * Math.cos(el) * t, y0 + sa * L * Math.cos(el) * t, z0 + L * (Math.sin(el) * t - 0.16 * t * t)];
    const m = pt(0.55), e = pt(1), wm = W * (0.6 + 1.8 * m[2] / H), we = W * (0.6 + 1.8 * e[2] / H);
    mt(M.bark); k.tri([x0 - sa * th, y0 + ca * th, z0, W * 1.8 * z0 / H], [x0 + sa * th, y0 - ca * th, z0, W * 1.8 * z0 / H], [m[0], m[1], m[2], wm], bark); k.tri([m[0] - sa * th * 0.6, m[1] + ca * th * 0.6, m[2], wm], [m[0] + sa * th * 0.6, m[1] - ca * th * 0.6, m[2], wm], [e[0], e[1], e[2], we], shade(bark, 1.12));
    mt(M.leaf);
    for (let j = 0; j < n; j++) { const t = 0.28 + 0.72 * (j + q() * 0.7) / n, p = pt(Math.min(1, t)); leaf(p, a + (j % 2 ? 1 : -1) * (0.55 + q() * 0.75), 0.15 + q() * 0.75, (2.5 + q() * 1.8) * s * (1.05 - 0.3 * t), (0.8 + q() * 0.45) * s, tone(p[2])); }
    leaf(e, a + (q() - 0.5) * 0.6, 0.5 + q() * 0.5, (2.4 + q() * 1.2) * s, 0.5 * s, tone(e[2] + 2 * s)); // the tip
    return pt;
  };
  for (let i = 0, n = slim ? 5 : 10 + Math.floor(q() * 3); i < n; i++) {
    const a = (i / n) * 6.283 + q() * 0.8, el = i % 3 === 0 ? 0.95 + q() * 0.4 : 0.35 + q() * 0.6, L = (8 + q() * 6) * s;
    const pt = shoot(x + Math.cos(a) * 0.8 * s, y + Math.sin(a) * 0.8 * s, 0, a, el, L, slim ? 6 : 13, 0.45 * s);
    if (!slim) for (let j = 0, m = 1 + (q() < 0.6 ? 1 : 0); j < m; j++) { const p = pt(0.35 + q() * 0.35); shoot(p[0], p[1], p[2], a + (j ? -1 : 1) * (0.6 + q() * 0.6), el * 0.7 + 0.25, L * (0.4 + q() * 0.2), 5, 0.25 * s); }
  }
  mt(M.leaf);
  for (let i = 0, n = slim ? 4 : 18; i < n; i++) { const a = q() * 6.283, d = q() * 4.5 * s, z = (3.5 + q() * 5.5) * s; leaf([x + Math.cos(a) * d, y + Math.sin(a) * d, z], a + (q() - 0.5), 0.5 + q() * 0.8, (2.8 + q() * 1.8) * s, 0.95 * s, tone(z + 2 * s)); } // the heart of the bush, so one does not look through it from above
}
/** The bush as it was until 18.12.2026 (lumps of leaves). Kept only for the random numbers it takes, see bush(). */
function bushLumps(k, x, y, r, s = 1) {
  k.phase = r() * 6.283;
  mt(M.leaf);
  const n = 5 + Math.floor(r() * 4), c = pick(r, OLIVE), w = 0.5 * s * k.S; // a thorn bush: many small tufts on bare twigs, lighter on top, gaps between them
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.283 + r() * 0.9, d = i ? (3.5 + r() * 5.5) * s : 0, rr = (2.6 + r() * 2.4) * s, z = (i ? 2.5 + r() * 5 : 6.5) * s, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; k.tri([x - 0.6, y, 0], [x + 0.6, y, 0], [px, py, z, w * 2], '#6a5a3c'); k.blob(px, py, z - rr * 0.35, rr * 1.2, rr * (0.9 + r() * 0.3), rr * 0.75, shade(c, 0.82 + (z / (7 * s)) * 0.32 + r() * 0.1), r, 0.5, false, 0.3, w); }
  for (let i = 0; i < 4; i++) { const a = r() * 6.283, l = (7 + r() * 6) * s; k.tri([x - 0.5, y, 0], [x + 0.5, y, 0], [x + Math.cos(a) * l, y + Math.sin(a) * l, (5 + r() * 6) * s, w * 2], '#6a5a3c'); }
}
/** A bare thorn bush (what the wind rolls about when it is dead): thin twigs in a half ball. */
export function dryShrub(k, x, y, r, s = 1) {
  k.phase = r() * 6.283;
  mt(M.straw);
  for (let i = 0, n = 9 + Math.floor(r() * 6); i < n; i++) {
    const a = r() * 6.283, el = 0.25 + r() * 1.1, l = (6 + r() * 7) * s, tx = x + Math.cos(a) * Math.cos(el) * l, ty = y + Math.sin(a) * Math.cos(el) * l, tz = Math.sin(el) * l, c = pick(r, ['#8a744c', '#9c8658', '#75603e']);
    k.tri([x - 0.45, y - 0.3, 0], [x + 0.45, y + 0.3, 0], [tx, ty, tz, 0.7 * s * k.S], c);
    if (r() < 0.6) k.tri([(x + tx) / 2, (y + ty) / 2, tz / 2], [tx, ty, tz * 0.96, 0.7 * s * k.S], [tx + (r() - 0.5) * 6 * s, ty + (r() - 0.5) * 6 * s, tz + (r() - 0.2) * 4 * s, 0.9 * s * k.S], c);
  }
}
/** An agave: a rosette of stiff pointed leaves, each folded along its middle. */
export function agave(k, x, y, r, s = 1) {
  k.phase = r() * 6.283;
  mt(M.leaf);
  const c = pick(r, ['#6f8a6a', '#7f9a78', '#62805e', '#86986a']), n = 8 + Math.floor(r() * 5), a0 = r() * 6.283;
  for (let i = 0; i < n; i++) {
    const a = a0 + i * 2.39996, el = 0.35 + (i / n) * 0.95, l = (9 + r() * 5) * s * (1.15 - (i / n) * 0.4), ca = Math.cos(a), sa = Math.sin(a), wd = 1.9 * s;
    const tip = [x + ca * Math.cos(el) * l, y + sa * Math.cos(el) * l, Math.sin(el) * l + 1], mid = [x + ca * Math.cos(el) * l * 0.45, y + sa * Math.cos(el) * l * 0.45, Math.sin(el) * l * 0.45 + 0.4], f = 0.85 + r() * 0.3;
    k.tri([x, y, 0.5], [mid[0] - sa * wd, mid[1] + ca * wd, mid[2] + 0.8], tip, null, null, [shade(c, 0.7 * f), shade(c, 1.0 * f), mixc(c, '#c8c080', 0.5)]);
    k.tri([x, y, 0.5], [mid[0] + sa * wd, mid[1] - ca * wd, mid[2] + 0.8], tip, null, null, [shade(c, 0.6 * f), shade(c, 0.85 * f), mixc(c, '#c8c080', 0.4)]);
  }
}
/** A prickly pear: flat pads growing out of each other, a few red fruits on the rims. */
export function opuntia(k, x, y, r, s = 1) {
  const c = pick(r, ['#6a8a4a', '#5f7f48', '#78925a']), a = r() * 3.14, ca = Math.cos(a), sa = Math.sin(a);
  let px = x, py = y, pz = 0;
  mt(M.leaf);
  for (let i = 0, n = 3 + Math.floor(r() * 4); i < n; i++) {
    const rr = (4.6 - i * 0.35) * s * (0.85 + r() * 0.3), ta = a + (r() - 0.5) * 1.4;
    k.blob(px, py, pz + rr * 1.15, rr * Math.abs(Math.cos(ta)) + 1.1 * s, rr * Math.abs(Math.sin(ta)) + 1.1 * s, rr * 1.2, shade(c, 0.9 + r() * 0.2), r, 0.2, true, 0.2);
    if (r() < 0.55) k.blob(px + (r() - 0.5) * rr, py + (r() - 0.5) * rr, pz + rr * 2.3, 1.1 * s, 1.1 * s, 1.4 * s, pick(r, ['#b8452f', '#c9603a', '#d9a53a']), null, 0, true);
    const side = (r() - 0.5) * 2; px += ca * side * rr * 0.9; py += sa * side * rr * 0.9; pz += rr * (i % 2 ? 0.5 : 1.7); if (pz > 16 * s) { pz = 0; px = x + (r() - 0.5) * 12 * s; py = y + (r() - 0.5) * 12 * s; }
  }
}
/** A thorn tree (acacia): a leaning forked trunk, flat layers of small leaves. */
export function tree(k, x, y, r, s = 1) {
  k.phase = r() * 6.283;
  const h = (30 + r() * 16) * s, la = r() * 6.283, lx = Math.cos(la) * h * 0.18, ly = Math.sin(la) * h * 0.18, bark = pick(r, ['#5a4630', '#66503a', '#4f3e2a']), leaf = pick(r, ['#5f6f38', '#6f7a44', '#556a3a']), w = 0.8 * s * k.S;
  mt(M.bark);
  k.frustum(x, y, 0, 3.6 * s, 2.3 * s, h * 0.55, bark, 6, { dx: lx, dy: ly, cap: false, c1: shade(bark, 1.15), w1: w * 0.3 });
  const fx = x + lx, fy = y + ly, fz = h * 0.55;
  for (let i = 0, n = 3 + Math.floor(r() * 2); i < n; i++) {
    const a = la + i * (6.283 / n) + r() * 0.6, d = (9 + r() * 9) * s, bh = h * (0.32 + r() * 0.2), ex = fx + Math.cos(a) * d, ey = fy + Math.sin(a) * d;
    mt(M.bark);
    k.frustum(fx, fy, fz - 2, 1.9 * s, 0.9 * s, bh + 2, shade(bark, 0.9 + r() * 0.2), 5, { dx: ex - fx, dy: ey - fy, cap: false, w0: w * 0.3, w1: w });
    mt(M.leaf);
    for (let j = 0, m = 1 + Math.floor(r() * 2); j < m; j++) { const rr = (11 + r() * 8) * s; k.blob(ex + (r() - 0.5) * 9 * s, ey + (r() - 0.5) * 9 * s, fz + bh + j * 3.5 * s, rr, rr * (0.75 + r() * 0.3), 3.6 * s, shade(leaf, 0.85 + r() * 0.3), r, 0.5, false, 0.3, w * 1.4); }
  }
}
/** Rocks: n lumps round (x,y), the first one of size `big`, the others smaller around it; half sunk in the sand. */
export function rocks(k, x, y, n, big, r) {
  mt(M.rock);
  for (let i = 0; i < n; i++) {
    const a = r() * 6.283, d = i ? big * (0.9 + r() * 1.1) : 0, s = i ? big * (0.25 + r() * 0.5) : big, c = shade(pick(r, ROCK), 0.85 + r() * 0.3);
    k.blob(x + Math.cos(a) * d, y + Math.sin(a) * d, s * 0.18, s * (0.8 + r() * 0.5), s * (0.6 + r() * 0.4), s * (0.45 + r() * 0.35), c, r, 0.45, s < 4, 0.3);
  }
}
/** A palm grove: four to seven palms of every age, undergrowth, a rock or two. */
export function grove(k, x, y, r, s = 1) {
  const n = 4 + Math.floor(r() * 4), a0 = r() * 6.283;
  for (let i = 0; i < n; i++) {
    const a = a0 + i * 2.39996, d = i ? (26 + r() * 46) * s : 0, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d, q = r();
    palmTree(k, px, py, r, i === 0 ? { kind: 'date', h: 104 + r() * 24, s } : q < 0.5 ? { kind: 'date', h: 70 + r() * 44, s } : q < 0.78 ? { kind: 'young', s } : q < 0.92 ? { kind: 'old', s } : { kind: 'dead', h: 70 + r() * 30, s });
  }
  grassPatch(k, x, y, 74 * s, 26, r);
  for (let i = 0; i < 4; i++) bush(k, x + (r() - 0.5) * 120 * s, y + (r() - 0.5) * 120 * s, r, s);
  for (let i = 0, m = 1 + Math.floor(r() * 3); i < m; i++) agave(k, x + (r() - 0.5) * 100 * s, y + (r() - 0.5) * 100 * s, r, s);
  if (r() < 0.5) opuntia(k, x + (r() - 0.5) * 110 * s, y + (r() - 0.5) * 110 * s, r, s);
  rocks(k, x + (r() - 0.5) * 80 * s, y + (r() - 0.5) * 80 * s, 3, 7 * s, r);
}
