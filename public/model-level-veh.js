// model-level-veh.js - vehicles and aircraft on level II and III (Bene 26.12.2026): a painted camouflage of the faction in place of the factory colour and
// armour bolted onto the model. Nothing is drawn by hand for a single model: the finished unit is scanned from the sides, from above and from the front
// (a small depth map each), and every block, plate, cage, box and mast is set onto the surface found there and hangs on the part it touches (a turret
// takes its armour along). KIT says per unit which pieces go where, in field units (x forward, y sideways, z height), like the models.
// The shapes are computed once per unit, faction and level. The colours belong to those of the infantry (model-level.js). All looks chosen by the AI.
import * as THREE from 'three';
import { skinCopy } from './unit-skin.js';

// base = the new main colour, t = the three further tones, kind = the pattern (0 torn blotches, 1 stripes, 2 pixels, 3 splinters), gear = bare armour, trim = stripes and rings
const PAINT = {
  aegis: { 2: { base: '#717c55', t: ['#465237', '#8f976e', '#2b3223'], kind: 1, gear: '#4b543b', dark: '#2a2f26', trim: '#d9d2b0', lens: '#ffe9b0' }, 3: { base: '#56616a', t: ['#343d44', '#78858f', '#20262a'], kind: 3, gear: '#3a434a', dark: '#1a1d20', trim: '#c4d0d8', lens: '#8dffb4' } },
  krasny: { 2: { base: '#939ea3', t: ['#626e75', '#b9c2c5', '#3a4349'], kind: 2, gear: '#4c555b', dark: '#25292c', trim: '#b23a26', lens: '#ffe0a8' }, 3: { base: '#524b48', t: ['#2e2927', '#736b66', '#9c2a1e'], kind: 0, gear: '#62676c', dark: '#1f2022', trim: '#d8301f', lens: '#ff4a26' } },
  cartel: { 2: { base: '#62666d', t: ['#42454b', '#7f848c', '#2a2c30'], kind: 0, gear: '#34373c', dark: '#1a1b1d', trim: '#d8d4c8', lens: '#ffe9c0' }, 3: { base: '#2d2f35', t: ['#1e2024', '#3f424a', '#141518'], kind: 3, gear: '#26282d', dark: '#121315', trim: '#dfb347', lens: '#ffcf5a' } },
  freedom: { 2: { base: '#9b8b54', t: ['#5b6236', '#b7a66d', '#35311d'], kind: 1, gear: '#5f5137', dark: '#2c261b', trim: '#e0d3a6', lens: '#ffe0a0' }, 3: { base: '#6d5f47', t: ['#3d3426', '#8d7c5e', '#93321f'], kind: 0, gear: '#77705f', dark: '#2a2620', trim: '#d39a3f', lens: '#ffc04a' } },
};
const F = (fac, paint) => ({ fac, paint: paint.split(' ') });
/** Faction and factory colours (those that are painted over; tyres, glass, lamps and team colours stay). The first one is the main colour. */
const UNIT = {
  hmr: F('aegis', 'b89f78 9c8562 c7b08a ab926c a58f72'), mini: F('aegis', '8f8459 7e734f 998d62 766042 5e593d 6c6a61'), kol: F('aegis', 'b09a6d 8a7853 94815a a48f63 c4b081 c8b68c 75664a'), mas: F('aegis', '726748 595139 857954 897a55 96855c 917854'),
  dro: F('aegis', '5f6852 454c3a 33392b 6e7760 3a4030 5c6156'), bmb: F('aegis', '535738 676945 726d61 41452d 4a472e 827d71 897f6a 999077'), dar: F('aegis', '9c8562 8d8a68 b89f78 747154 9d9a78 c7b08a'),
  nar: F('cartel', 'eceeeb'), bik: F('cartel', '8c7e54 968c65 8d9396 aeb2b0'), apc: F('cartel', '2a4a33 1f3727 355a3f 2b452f'), shm: F('cartel', '2a4a33 1f3727 355a3f 2b452f 46583a'), hal: F('cartel', '8b7f56 857751 91875d 74683f 8d7f58'),
  tgr: F('krasny', '2b3035 1f2327 22262a 252a30 373d44 3f464e'), btr: F('krasny', '2b3035 1f2327 6f4527 22262a 373d44 4a5058'), zar: F('krasny', '57573f 434330 66664b 6f7150 4a443c 4a4640'), bab: F('krasny', '57573f 434330 66664b 23261e'), vos: F('krasny', '363d45 202328 3d4247 2a2f35 444b54'), lob: F('krasny', '48505a 343a42 24282d 565c63 59616b'), vol: F('krasny', '57573f 434330 66664b 23271e'),
  tec: F('freedom', 'c2a25a d2c49e 8f753c'), pkr: F('freedom', '908167 a39b8a a4977f 9a8d76 7a4a2b 5a3520 94603a'), plz: F('freedom', '8c7b5a 958465 9c8b6c 5a3823 7a4a2c 9a7a2e a8946a'), dhe: F('freedom', '4a5257 5b6146 7a4a28 565543 434934'),
};
export const hasVehicleLevels = (k) => Object.hasOwn(UNIT, k);
export const vehicleFaction = (k) => UNIT[k]?.fac;

// ---------------------------------------------------------------- paint ----
const MATS = new Map();
/** The material of the model with the camouflage in it: `aCamo` carries the place on the whole vehicle (field units) and whether the spot is painted. */
function camoMat(m, fac, lv, bands) {
  const key = m.uuid + fac + lv + bands.join(); let c = MATS.get(key); if (c) return c;
  const P = PAINT[fac][lv], b = new THREE.Color(P.base), t = P.t.map((h) => { const q = new THREE.Color(h); return new THREE.Vector3(q.r / b.r, q.g / b.g, q.b / b.b); }), tr = new THREE.Color(P.trim);
  c = m.clone(); c.userData = { ...m.userData, camo: true };
  c.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { uT1: { value: t[0] }, uT2: { value: t[1] }, uT3: { value: t[2] }, uTrim: { value: new THREE.Vector3(tr.r, tr.g, tr.b) }, uKind: { value: P.kind }, uBand: { value: new THREE.Vector4(...bands) } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aCamo; varying vec4 vCamo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCamo = aCamo;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vCamo; uniform vec3 uT1, uT2, uT3, uTrim; uniform float uKind; uniform vec4 uBand;
float cH(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float cN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(cH(i), cH(i + vec3(1,0,0)), f.x), mix(cH(i + vec3(0,1,0)), cH(i + vec3(1,1,0)), f.x), f.y), mix(mix(cH(i + vec3(0,0,1)), cH(i + vec3(1,0,1)), f.x), mix(cH(i + vec3(0,1,1)), cH(i + vec3(1,1,1)), f.x), f.y), f.z); }
vec3 cTone(vec3 q) {
  if (uKind > 2.5) { // splinters: straight edged fields
    float a = cH(vec3(floor(dot(q, vec3(0.13, 0.05, 0.11)) + 40.0), floor(dot(q, vec3(-0.07, 0.12, 0.10)) + 40.0), floor(dot(q, vec3(0.06, 0.09, -0.12)) + 40.0)));
    return a < 0.34 ? vec3(1.0) : a < 0.62 ? uT1 : a < 0.84 ? uT2 : uT3; }
  if (uKind > 1.5) q = floor(q / 1.1) * 1.1 + 0.55; // pixels
  if (uKind > 0.5 && uKind < 1.5) { // torn stripes across
    float w = q.x * 0.17 + q.z * 0.06 + cN(q * 0.13) * 1.9 + cN(q * 0.5) * 0.35, f = fract(w);
    return f < 0.2 ? uT3 : f < 0.5 ? uT1 : f > 0.8 ? uT2 : vec3(1.0); }
  float n = cN(q * 0.15 + 3.0) * 0.72 + cN(q * 0.42) * 0.28, m = cN(q * 0.21 + 17.0) * 0.75 + cN(q * 0.6 + 5.0) * 0.25;
  return m > 0.63 ? uT3 : n > 0.56 ? uT1 : n < 0.4 ? uT2 : vec3(1.0);
}`).replace('#include <color_fragment>', `#include <color_fragment>
if (vCamo.w > 0.5) { float bx = vCamo.x; bool st = (bx > uBand.x && bx < uBand.y) || (bx > uBand.z && bx < uBand.w); if (st && vCamo.w < 1.5) diffuseColor.rgb = uTrim * 0.9; else diffuseColor.rgb *= cTone(vCamo.xyz); }`);
  };
  c.customProgramCacheKey = () => 'level-camo';
  c.clone = () => { const q = new c.constructor().copy(c); q.onBeforeCompile = c.onBeforeCompile; q.customProgramCacheKey = c.customProgramCacheKey; return q; }; // three.js leaves the patch behind when it copies
  skinCopy(m, c); // dust and grime lie over the camouflage
  MATS.set(key, c); return c;
}

const hexOf = (c) => c.getHexString(), lum = (c) => 0.3 * c.r + 0.59 * c.g + 0.11 * c.b;
/** Which new colour an old one gets: the main tone as light or dark against the base as it was before. */
const DYED = new Map();
function dyed(k, lv) {
  const id = k + lv; let m = DYED.get(id); if (m) return m;
  const U = UNIT[k], base = new THREE.Color(PAINT[U.fac][lv].base), l0 = lum(new THREE.Color('#' + U.paint[0]));
  m = new Map(U.paint.map((h) => { const f = Math.max(0.45, Math.min(1.5, Math.sqrt(lum(new THREE.Color('#' + h)) / l0) || 1)); return [h, base.clone().multiplyScalar(f)]; }));
  DYED.set(id, m); return m;
}
const PAINTED = new WeakMap(), PLAIN = new WeakMap();
/** The geometry in the colours of the level; place and paint of every corner in aCamo. toUnit: the part's place on the vehicle at rest. */
function repaint(geo, k, lv, toUnit, S, plain) {
  const store = plain ? PLAIN : PAINTED, id = k + lv; let all = store.get(geo); if (!all) store.set(geo, all = {});
  if (all[id]) return all[id];
  const src = geo.attributes.color, pos = geo.attributes.position, n = pos.count, col = new Float32Array(n * 3), camo = new Float32Array(n * 4), map = dyed(k, lv), c = new THREE.Color(), v = new THREE.Vector3(), seen = new Map();
  for (let i = 0; i < n; i++) {
    c.setRGB(src.getX(i), src.getY(i), src.getZ(i));
    const key = Math.round(c.r * 4095) * 16777216 + Math.round(c.g * 4095) * 4096 + Math.round(c.b * 4095); let to = seen.get(key); if (to === undefined) seen.set(key, to = map.get(hexOf(c)) || null);
    const d = to || c; col[i * 3] = d.r; col[i * 3 + 1] = d.g; col[i * 3 + 2] = d.b;
    v.fromBufferAttribute(pos, i).applyMatrix4(toUnit); camo[i * 4] = v.x / S; camo[i * 4 + 1] = v.z / S; camo[i * 4 + 2] = v.y / S; camo[i * 4 + 3] = to ? 1 : 0;
  }
  const g = new THREE.BufferGeometry(); for (const a of Object.keys(geo.attributes)) if (a !== 'color') g.setAttribute(a, geo.attributes[a]);
  if (geo.index) g.setIndex(geo.index);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aCamo', new THREE.BufferAttribute(camo, 4)); g.dispose = () => {}; // shared by all units of the kind
  return (all[id] = g);
}

// ---------------------------------------------------------------- the scan ----
const CELL = 0.5, DIR = { R: [0, 2, 1, 1], L: [0, 2, 1, -1], T: [0, 1, 2, 1], F: [1, 2, 0, 1], B: [1, 2, 0, -1] }; // [u axis, v axis, depth axis, sign] in x, y, z
function scan(list, S) {
  const maps = Object.fromEntries(Object.keys(DIR).map((d) => [d, new Map()])), box = [1e9, -1e9, 1e9, -1e9, 1e9, -1e9], v = new THREE.Vector3();
  for (const o of list) {
    const p = o.mesh.geometry.attributes.position, ix = o.mesh.geometry.index, n = p.count, q = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.m); q[i * 3] = v.x / S; q[i * 3 + 1] = v.z / S; q[i * 3 + 2] = v.y / S; for (let a = 0; a < 3; a++) { box[a * 2] = Math.min(box[a * 2], q[i * 3 + a]); box[a * 2 + 1] = Math.max(box[a * 2 + 1], q[i * 3 + a]); } }
    const N = ix ? ix.count : n;
    for (let i = 0; i < N; i += 3) {
      const A = (ix ? ix.getX(i) : i) * 3, B = (ix ? ix.getX(i + 1) : i + 1) * 3, C = (ix ? ix.getX(i + 2) : i + 2) * 3;
      for (const d in DIR) {
        const [u, w, z, s] = DIR[d], ax = q[A + u], ay = q[A + w], bx = q[B + u] - ax, by = q[B + w] - ay, cx = q[C + u] - ax, cy = q[C + w] - ay, den = bx * cy - by * cx;
        if (Math.abs(den) < 1e-5) continue;
        const u0 = Math.ceil((ax + Math.min(0, bx, cx)) / CELL), u1 = Math.floor((ax + Math.max(0, bx, cx)) / CELL), w0 = Math.ceil((ay + Math.min(0, by, cy)) / CELL), w1 = Math.floor((ay + Math.max(0, by, cy)) / CELL);
        for (let i1 = u0; i1 <= u1; i1++) for (let j = w0; j <= w1; j++) {
          const px = i1 * CELL - ax, py = j * CELL - ay, f = (px * cy - py * cx) / den, g = (bx * py - by * px) / den;
          if (f < -1e-4 || g < -1e-4 || f + g > 1.0001) continue;
          const dep = (q[A + z] + f * (q[B + z] - q[A + z]) + g * (q[C + z] - q[A + z])) * s, key = (i1 + 500) * 1000 + j + 500, was = maps[d].get(key);
          if (!was || dep > was.d) maps[d].set(key, { d: dep, o, A, B, C, q });
        }
      }
    }
  }
  return { maps, box };
}

// ---------------------------------------------------------------- the pieces ----
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };

function workshop(sc, P, team, parts) { // parts: { tg, bg } the turret and the gun
  const out = new Map(), hull = parts.hull; // group -> triangles
  const tri = (host, a, b, c, col, paint) => { let l = out.get(host); if (!l) out.set(host, l = []); l.push([a, b, c, col, paint]); };
  const quad = (h, a, b, c, d, out0, col, paint) => { const n = cross(sub(b, a), sub(c, a)); if (dot(n, out0) >= 0) { tri(h, a, b, c, col, paint); tri(h, a, c, d, col, paint); } else { tri(h, a, c, b, col, paint); tri(h, a, d, c, col, paint); } };
  /** A block on a surface: o its foot, e1 e2 along it, n outwards; w x h wide, t thick, the outer face smaller by k. */
  const block = (host, o, e1, e2, n, w, h, t, k, col, paint = 0) => {
    const at = (i, j, z, q) => add(add(add(o, e1, (i * w) / 2 - i * q), e2, (j * h) / 2 - j * q), n, z), R = [[-1, -1], [1, -1], [1, 1], [-1, 1]], A = R.map(([i, j]) => at(i, j, -0.35, 0)), B = R.map(([i, j]) => at(i, j, t, k)), mid = add(o, n, t / 2);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, m = add(add(A[i], A[j]), add(B[i], B[j])).map((x) => x / 4); quad(host, A[i], A[j], B[j], B[i], sub(m, mid), col, paint); }
    quad(host, ...B, n, col, paint);
  };
  const box = (host, x, y, z, l, w, h, col, k = 0.25, paint = 0) => block(host, [x, y, z], [1, 0, 0], [0, 1, 0], [0, 0, 1], l, w, h, k, col, paint);
  const rod = (host, p0, p1, r, col, n = 6, r1 = r) => {
    const a = unit(sub(p1, p0)), e = unit(cross(a, Math.abs(a[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), f = cross(a, e), ring = (p, q) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 6.283185; return add(add(p, e, Math.cos(t) * q), f, Math.sin(t) * q); }), A = ring(p0, r), B = ring(p1, r1);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; quad(host, A[i], A[j], B[j], B[i], sub(add(A[i], A[j]).map((x) => x / 2), p0), col, 0); if (i > 1) { tri(host, B[0], B[i - 1], B[i], col, 0); tri(host, A[0], A[i], A[i - 1], col, 0); } }
  };
  /** What lies at (u, v) seen from a side: the place, the direction the surface faces, the part it belongs to. */
  const at = (d, u, v) => {
    const h = sc.maps[d].get((Math.round(u / CELL) + 500) * 1000 + Math.round(v / CELL) + 500); if (!h) return null;
    const [ua, wa, za, s] = DIR[d], p = [0, 0, 0], g = (i) => [h.q[i], h.q[i + 1], h.q[i + 2]]; p[ua] = u; p[wa] = v; p[za] = h.d * s;
    let n = unit(cross(sub(g(h.B), g(h.A)), sub(g(h.C), g(h.A)))); if (n[za] * s < 0) n = n.map((x) => -x);
    return { p, n, host: h.o.host, face: n[za] * s, d: h.d };
  };
  const W = {
    P, team, box0: sc.box, at, block, box, rod, hull, ...parts,
    /** Rows of armour blocks on a side: u0..u1 along it in nu, v0..v1 up in nv; only on = 'tg' | 'hull' limits them to that part. */
    era(d, u0, u1, nu, v0, v1, nv, o = {}) {
      const w = (u1 - u0) / nu, h = (v1 - v0) / nv, za = DIR[d][2], ds = [], cells = [];
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = at(d, u0 + (i + 0.5) * w, v0 + (j + 0.5) * h); if (q && q.face > (o.face ?? 0.45) && (!o.on || q.host === parts[o.on])) { cells.push(q); ds.push(q.d); } }
      if (!ds.length) return; ds.sort((a, b) => a - b); const med = ds[ds.length >> 1];
      for (const q of cells) {
        if (Math.abs(q.d - med) > (o.dev ?? 5)) continue;
        const e1 = d === 'T' || za === 1 ? unit(sub([1, 0, 0], q.n.map((x) => x * q.n[0]))) : unit(sub([0, 1, 0], q.n.map((x) => x * q.n[1]))), e2 = cross(q.n, e1), g = o.gap ?? 0.35;
        block(q.host, q.p, e1, e2, q.n, w - g, h - g, o.t ?? 1.1, 0.28, o.col || P.base, o.col ? 0 : 2);
        if (o.bolt) block(q.host, add(q.p, q.n, o.t ?? 1.1), e1, e2, q.n, 0.5, 0.5, 0.25, 0.1, P.dark);
      }
    },
    /** One big bolted plate standing a little off the side. */
    plate(d, u, v, w, h, o = {}) {
      const q = at(d, u, v); if (!q) return; const [ua, wa, za, s] = DIR[d], n = [0, 0, 0], e1 = [0, 0, 0], e2 = [0, 0, 0]; n[za] = s; e1[ua] = 1; e2[wa] = 1;
      let far = -1e9; for (const i of [-0.4, 0, 0.4]) for (const j of [-0.4, 0, 0.4]) { const r = at(d, u + i * w, v + j * h); if (r && r.host === q.host) far = Math.max(far, r.d); }
      const p = q.p.slice(); p[za] = (far + 0.25) * s; block(q.host, p, e1, e2, n, w, h, o.t ?? 0.9, 0.4, o.col || P.base, o.col ? 0 : 2);
      for (const i of [-1, 1]) for (const j of [-1, 1]) block(q.host, add(add(add(p, e1, i * (w / 2 - 0.9)), e2, j * (h / 2 - 0.9)), n, o.t ?? 0.9), e1, e2, n, 0.55, 0.55, 0.25, 0.1, P.dark);
      if (o.stripe) block(q.host, add(p, n, o.t ?? 0.9), e1, e2, n, w * 0.7, Math.min(0.7, h * 0.2), 0.14, 0.05, P.trim);
    },
    /** A cage of bars in front of a side: against rockets. */
    cage(d, u0, u1, v0, v1, off = 1.6, step = 1.5) {
      const mid = at(d, (u0 + u1) / 2, (v0 + v1) / 2), [ua, wa, za, s] = DIR[d]; let far = -1e9, host = mid?.host;
      for (let i = 0; i <= 8; i++) for (let j = 0; j <= 4; j++) { const r = at(d, u0 + ((u1 - u0) * i) / 8, v0 + ((v1 - v0) * j) / 4); if (r) { host ??= r.host; if (r.host === host) far = Math.max(far, r.d); } }
      if (far < -1e8) return; const pt = (u, v, z) => { const p = [0, 0, 0]; p[ua] = u; p[wa] = v; p[za] = z * s; return p; }, D = far + off, n = Math.max(2, Math.round((v1 - v0) / step)), m = Math.max(1, Math.round((u1 - u0) / 9));
      for (let j = 0; j <= n; j++) { const v = v0 + ((v1 - v0) * j) / n; rod(host, pt(u0, v, D), pt(u1, v, D), j % n ? 0.2 : 0.32, P.gear, 4); }
      for (let i = 0; i <= m; i++) { const u = u0 + ((u1 - u0) * i) / m; rod(host, pt(u, v0 - 0.2, D), pt(u, v1 + 0.2, D), 0.36, P.dark, 4); for (const v of [v0 + 0.6, v1 - 0.6]) { const r = at(d, u, v); rod(host, pt(u, v, r && r.host === host && r.d > far - 6 ? r.d : far - 0.6), pt(u, v, D), 0.24, P.dark, 4); } }
    },
    /** A box or pack standing on the surface seen from above. */
    stow(x, y, l, w, h, o = {}) {
      const q = at('T', x, y); if (!q) return; let z = q.d; for (const i of [-0.4, 0.4]) for (const j of [-0.4, 0.4]) { const r = at('T', x + i * l, y + j * w); if (r && r.host === q.host && r.d < q.d + 3) z = Math.max(z, r.d); }
      box(q.host, x, y, z, l, w, h, o.col || P.gear, 0.35, o.paint ? 2 : 0); if (o.strap !== 0) for (const i of [-0.28, 0.28]) box(q.host, x + i * l, y, z, 0.4, w + 0.25, h + 0.14, P.dark, 0.05);
      return { host: q.host, z: z + h };
    },
    /** A whip mast; flag: a pennant in the colour of the side. */
    mast(x, y, h, flag) {
      const q = at('T', x, y); if (!q) return; const z = q.d; rod(q.host, [x, y, z - 0.3], [x, y, z + 1.3], 0.42, P.dark, 6); rod(q.host, [x, y, z + 1.2], [x - h * 0.08, y, z + h], 0.17, P.dark, 4, 0.08);
      if (flag) { const a = [x - h * 0.075, y, z + h * 0.97], b = [x - h * 0.05, y, z + h * 0.68], c = [x - h * 0.05 - 7.5, y, z + h * 0.8]; tri(q.host, a, b, c, team, 0); tri(q.host, a, c, b, team, 0); }
    },
    /** Lamps in a row on a bar across, on the surface at (x, y = -w/2 .. w/2). */
    lamps(x, w, n, up = 0.4) {
      const q = at('T', x, 0); if (!q) return; const z = q.d + up; box(q.host, x, 0, z, 0.8, w, 0.6, P.dark, 0.1); for (const s of [-1, 1]) rod(q.host, [x, s * w * 0.42, q.d - 0.6], [x, s * w * 0.42, z + 0.2], 0.3, P.dark, 4);
      for (let i = 0; i < n; i++) { const y = -w / 2 + (w * (i + 0.5)) / n; box(q.host, x, y, z + 0.5, 1.2, (w / n) * 0.74, 1.6, P.dark, 0.15); block(q.host, [x + 0.6, y, z + 1.3], [0, 1, 0], [0, 0, 1], [1, 0, 0], (w / n) * 0.56, 1.1, 0.16, 0.08, P.lens); }
    },
    /** A ram bar in front of the nose between the heights z0 and z1, w wide. */
    ram(w, z0, z1, off = 1.6) {
      let far = -1e9, host = hull; for (let i = -4; i <= 4; i++) for (let j = 0; j <= 4; j++) { const r = at('F', (i / 8) * w, z0 + ((z1 - z0) * j) / 4); if (r && r.host !== parts.bg && r.host !== parts.tg) { far = Math.max(far, r.d); host = r.host; } } if (far < -1e8) return;
      const X = far + off; for (const z of [z0, (z0 + z1) / 2, z1]) rod(host, [X - (z === z1 ? 0.8 : 0), -w / 2, z], [X - (z === z1 ? 0.8 : 0), w / 2, z], 0.55, P.gear, 6);
      for (const y of [-0.5, -0.17, 0.17, 0.5]) { rod(host, [X, y * w, z0 - 0.4], [X - 0.8, y * w, z1 + 0.4], 0.5, P.dark, 6); rod(host, [far - 2.5, y * w * 0.9, z0 + 0.5], [X, y * w, z0 + 0.5], 0.4, P.dark, 4); }
    },
    /** Sleeve and rings on the gun: from the muzzle backwards. rings = how many bands of the trim colour. */
    barrel(rings, o = {}) {
      const B = parts.muzzle; if (!B) return; const [x, y, z, r] = B, len = o.len ?? 9;
      if (o.brake) { rod(parts.bg, [x - 0.4, y, z], [x + 3.2, y, z], r * 1.5, P.dark, 8); for (const q of [0.4, 1.5]) box(parts.bg, x + q, y, z - r * 0.5, 0.5, r * 3.3, r, '#0b0b0b', 0.02); }
      rod(parts.bg, [x - len - 3, y, z], [x - 3, y, z], r * 1.32, P.gear, 10); for (let i = 0; i < rings; i++) rod(parts.bg, [x - 4.2 - i * 1.7, y, z], [x - 3.4 - i * 1.7, y, z], r * 1.46, P.trim, 10);
    },
  };
  return { W, out };
}

// ---------------------------------------------------------------- who gets what ----
const both = ['R', 'L'];
const KIT = {
  // --- tanks and tracked vehicles
  kol(W, lv) { for (const d of both) { W.era(d, -19, 19, 8, 11, 15.6, 1, { t: 1.2, bolt: 1 }); W.era(d, -7, 9, 4, 18, 23, lv > 2 ? 2 : 1, { on: 'tg', t: 1.3 }); if (lv > 2) W.cage(d, -20, -6, 11, 18, 2.2); } W.era('F', -13, 13, 6, 9, 13, 1, { on: 'hull', t: 1.2, dev: 8 }); W.barrel(lv > 2 ? 3 : 1, { brake: lv > 2 }); W.stow(-11, 0, 5, 11, 2.6); if (lv > 2) { W.stow(-15, 0, 4, 13, 3); W.mast(-10, 7, 17, 1); W.mast(-10, -7, 14); W.stow(2, 5.5, 3, 3, 2.6, { strap: 0 }); } },
  shm(W, lv) { KIT.kol(W, lv); }, zar(W, lv) { KIT.kol(W, lv); }, plz(W, lv) { KIT.kol(W, lv); },
  mini(W, lv) { for (const d of both) { W.era(d, -15, 14, 7, 9.5, 13.6, 1, { t: 1, bolt: 1 }); W.era(d, -7, 6, 3, 16, 20, 1, { on: 'tg', t: 1 }); if (lv > 2) W.cage(d, -15, 0, 9, 15, 2); } W.era('F', -9, 9, 5, 8, 12, 1, { on: 'hull', dev: 8 }); W.stow(-13, 0, 4.5, 10, 2.4); if (lv > 2) { W.mast(-11, 6, 16, 1); W.mast(-11, -6, 12); } },
  mas(W, lv) { for (const d of both) { W.era(d, -28, 26, 9, 13, 18.5, 1, { t: 1.5, bolt: 1 }); W.era(d, -14, 12, 5, 22, 28, lv > 2 ? 2 : 1, { on: 'tg', t: 1.6 }); if (lv > 2) W.cage(d, -30, -8, 13, 21, 2.4, 1.8); } W.era('F', -16, 16, 7, 10, 16, lv > 2 ? 2 : 1, { on: 'hull', t: 1.5, dev: 10 }); W.barrel(lv > 2 ? 3 : 1, { len: 14 }); W.stow(-20, 0, 6, 14, 3); if (lv > 2) { W.mast(-18, 10, 20, 1); W.mast(-18, -10, 16); } },
  lob(W, lv) { for (const d of both) { W.era(d, -30, 26, 9, 13, 18.5, 1, { t: 1.5, bolt: 1 }); W.era(d, -12, 12, 5, 23, 29, lv > 2 ? 2 : 1, { on: 'tg', t: 1.5 }); if (lv > 2) W.cage(d, -31, -8, 13, 21, 2.4, 1.8); } W.era('F', -17, 17, 7, 11, 17, lv > 2 ? 2 : 1, { on: 'hull', t: 1.5, dev: 10 }); W.stow(-22, 0, 6, 14, 3); if (lv > 2) { W.mast(-18, 10, 20, 1); W.mast(-18, -10, 16); W.barrel(3, { len: 6 }); } },
  // --- armoured carriers
  apc(W, lv) { for (const d of both) { W.era(d, -19, 14, 7, 12, 19, lv > 2 ? 2 : 1, { t: 1.1, bolt: 1 }); if (lv > 2) W.cage(d, -20, 14, 12, 20, 2.4); } W.era('F', -10, 10, 5, 12, 17, 1, { t: 1, dev: 9 }); W.stow(-14, 0, 7, 14, 2.4); W.stow(-4, 8, 6, 3.4, 2, {}); if (lv > 2) { W.ram(22, 7, 13); W.mast(-17, 9, 17, 1); W.mast(-17, -9, 13); W.barrel(2, { len: 5 }); } },
  btr(W, lv) { for (const d of both) { W.era(d, -28, 22, 9, 16, 22, 1, { t: 1.1, bolt: 1 }); if (lv > 2) W.cage(d, -30, 22, 15, 23, 2.6, 1.6); } W.era('F', -11, 11, 5, 14, 20, 1, { t: 1, dev: 10 }); W.stow(-20, 0, 8, 13, 2.4); if (lv > 2) { W.ram(24, 9, 15); W.mast(-24, 9, 17, 1); W.mast(-24, -9, 13); W.barrel(2, { len: 6 }); } },
  pkr(W, lv) { KIT.btr(W, lv); },
  // --- cars and trucks
  hmr(W, lv) { for (const d of both) { W.plate(d, 2.4, 10.4, 6, 6); W.plate(d, -5, 10.4, 6, 6, { stripe: 1 }); if (lv > 2) { W.cage(d, -9, 6, 14.4, 19.2, 0.9, 1.2); W.plate(d, 14, 11.2, 7, 2.6); } } W.ram(15, 7, 12.6); W.stow(-14, 0, 6, 10, 2.4); W.lamps(3.4, 11, lv > 2 ? 5 : 3); if (lv > 2) { W.mast(-17, 6.5, 17, 1); W.mast(-17, -6.5, 14); W.era('F', -6, 6, 3, 12.5, 15.4, 1, { dev: 9 }); } },
  tgr(W, lv) { KIT.hmr(W, lv); },
  nar(W, lv) { for (const d of both) { W.plate(d, 1, 12, 7, 6.4, { stripe: 1 }); W.plate(d, -7, 12, 7, 6.4); if (lv > 2) W.cage(d, -23, -12, 11, 17, 1, 1.4); } W.ram(18, 8, 15); W.lamps(2.5, 13, lv > 2 ? 6 : 4); if (lv > 2) { W.mast(-24, 9, 18, 1); W.era('T', 11, 21, 3, -7, 7, 3, { t: 0.8 }); } },
  tec(W, lv) { for (const d of both) { W.plate(d, 1, 12, 7, 6.2, { stripe: 1 }); W.plate(d, -7, 12, 7, 6.2); if (lv > 2) W.cage(d, -21, -11, 11, 17, 1, 1.4); } W.lamps(2, 12, lv > 2 ? 5 : 3); if (lv > 2) { W.mast(-20, 9, 18, 1); W.era('T', 11, 20, 3, -6, 6, 3, { t: 0.8 }); } },
  bab(W, lv) { for (const d of both) { W.plate(d, 15, 16, 8, 7, { stripe: 1 }); W.plate(d, -4, 12.5, 11, 4); if (lv > 2) { W.plate(d, -17, 12.5, 11, 4); W.cage(d, 10, 20, 20, 25, 1, 1.4); } } W.ram(20, 8, 15); W.lamps(14, 13, lv > 2 ? 6 : 4); if (lv > 2) { W.mast(9, 9, 18, 1); W.mast(9, -9, 15); } },
  vol(W, lv) { for (const d of both) { W.plate(d, 30, 15, 9, 7, { stripe: 1 }); W.era(d, -30, 18, 8, 12, 16, 1, { t: 1 }); if (lv > 2) W.cage(d, -31, 18, 11, 18, 2.2, 1.7); } W.ram(26, 8, 15); W.lamps(31, 18, lv > 2 ? 8 : 5); if (lv > 2) { W.mast(24, 14, 20, 1); W.mast(24, -14, 16); } },
  dar(W, lv) { for (const d of both) { W.plate(d, 33, 15, 9, 7, { stripe: 1 }); W.era(d, -34, 20, 9, 12, 16, 1, { t: 1 }); if (lv > 2) W.cage(d, -35, 20, 11, 18, 2, 1.7); } W.ram(24, 8, 15); W.lamps(32, 16, lv > 2 ? 7 : 5); if (lv > 2) { W.mast(24, 13, 22, 1); W.mast(24, -13, 18); } },
  bik(W, lv) { W.lamps(6.5, 3.4, 2, 0.2); for (const d of both) { W.plate(d, 1.5, 7.5, 4, 3, { t: 0.6 }); if (lv > 2) W.plate(d, -5, 8, 4, 3.4, { t: 0.7, stripe: 1 }); } if (lv > 2) W.mast(-9, 0, 13, 1); },
  // --- aircraft: plates at the crew, dampers over the exhausts, antennas
  dro(W, lv) { for (const d of both) { W.plate(d, 9, 32.5, 6, 3.4, { t: 0.7 }); W.era(d, -9, 1, 3, 33, 36, 1, { t: 0.9, col: W.P.gear }); if (lv > 2) { W.plate(d, 2.6, 30.5, 5.5, 3, { t: 0.7, stripe: 1 }); W.era(d, -22, -12, 4, 32, 34, 1, { t: 0.5, col: W.P.trim, dev: 3 }); } } W.stow(-8, 0, 5, 3, 1.4, { strap: 0 }); if (lv > 2) W.mast(-14, 0, 7); },
  hal(W, lv) { KIT.dro(W, lv); }, vos(W, lv) { KIT.dro(W, lv); }, dhe(W, lv) { for (const d of both) { W.plate(d, 9, 32, 7, 5, { t: 0.7, stripe: lv > 2 }); if (lv > 2) W.plate(d, 1, 32, 6, 5, { t: 0.7 }); } if (lv > 2) W.mast(-20, 0, 9, 1); },
  bmb(W, lv) { for (const d of both) { W.plate(d, 18, 32, 8, 4, { t: 0.7, stripe: 1 }); if (lv > 2) W.era(d, -14, 10, 5, 30, 34, 1, { t: 0.7 }); } W.stow(4, 0, 6, 3, 1.4, { strap: 0 }); if (lv > 2) W.mast(-8, 0, 8); },
};
/** Painted bands round the vehicle, [from, to, from, to] along x: a second one on level III. */
const BANDS = { dro: [-24, -22.4, -20.8, -19.2], hal: [-20, -18.4, -16.8, -15.2], vos: [-26, -24.4, -22.8, -21.2], dhe: [-24, -22.6, -21.2, -19.8], bmb: [-24, -21.8, -19.6, -17.4] };

const BUILT = new Map();
/** The fixed parts of a finished vehicle (no rotors, no crew, nothing see-through), where they sit at rest, and which of them carry the turret and the gun. */
function survey(group, dyn) {
  const tg = dyn.tg ?? dyn.tec?.tg, bg = dyn.bg ?? dyn.tec?.gun, skip = new Set([dyn.rg, dyn.tr, dyn.props, dyn.missile].flat().filter((o) => o?.isObject3D)), list = [];
  group.updateMatrixWorld(true); const inv = group.matrixWorld.clone().invert();
  const walk = (o) => { if (skip.has(o) || o.userData.crew || o.userData.fit) return; if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && !o.material.transparent && !o.material.map && o.geometry.attributes.color && o.geometry.attributes.normal) list.push({ mesh: o, host: o.parent, m: inv.clone().multiply(o.matrixWorld) }); for (const c of o.children) walk(c); };
  walk(group);
  const under = (o, g) => { for (; o; o = o.parent) if (o === g) return true; return false; }, hosts = {};
  for (const o of list) if (tg && under(o.host, tg) && !(bg && under(o.host, bg))) hosts.tg ??= o.host; else if (bg && under(o.host, bg)) hosts.bg ??= o.host; else hosts.hull ??= o.host;
  return { list, inv, hosts, bg, tg, under, order: [...new Set(list.map((o) => o.host))] };
}
/** Scans the vehicle and lets place(W, sc) bolt its pieces on: [[index of the part it hangs on, geometry], ...]. */
function fitted(V, S, P, team, place) {
  const { list, inv, hosts, bg, under, order } = V, sc = scan(list, S);
  if (hosts.bg) { // the muzzle: the foremost ring of the gun
    let far = -1e9; const v = new THREE.Vector3(), pts = []; for (const o of list) if (under(o.host, bg)) { const p = o.mesh.geometry.attributes.position; for (let i = 0; i < p.count; i += 1) { v.fromBufferAttribute(p, i).applyMatrix4(o.m); pts.push([v.x / S, v.z / S, v.y / S]); far = Math.max(far, v.x / S); } }
    const e = pts.filter((p) => p[0] > far - 5), mm = (i) => { const a = e.map((p) => p[i]); return [Math.min(...a), Math.max(...a)]; }, y = mm(1), z = mm(2); hosts.muzzle = [far, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2, Math.min(y[1] - y[0], z[1] - z[0]) / 2];
  }
  const { W, out } = workshop(sc, P, team, hosts); place(W, sc);
  return [...out].map(([host, tris]) => { // into the space of the part it hangs on
    const n = tris.length * 3, pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), camo = new Float32Array(n * 4), M = host.matrixWorld.clone().premultiply(inv).invert(), c = new THREE.Color(), v = [0, 1, 2].map(() => new THREE.Vector3()), e = new THREE.Vector3(), f = new THREE.Vector3(); let i = 0;
    for (const [A, B, C, cl, paint] of tris) {
      c.set(cl); [A, B, C].forEach((p, j) => { v[j].set(p[0] * S, p[2] * S, p[1] * S).applyMatrix4(M); });
      const q = [0, 2, 1]; e.subVectors(v[2], v[0]); f.subVectors(v[1], v[0]); e.cross(f).normalize(); // x, z, y mirrors: the other way round
      for (const j of q) { const p = [A, B, C][j]; v[j].toArray(pos, i * 3); e.toArray(nor, i * 3); c.toArray(col, i * 3); camo.set([p[0], p[1], p[2], paint], i * 4); i++; }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aCamo', new THREE.BufferAttribute(camo, 4)); g.dispose = () => {};
    return [order.indexOf(host), g];
  });
}
/** Dresses a finished vehicle for level II or III. Everything about the model stays, its moving parts too. */
export function levelVehicle(k, lv, group, dyn, S, team) {
  const U = UNIT[k]; if (!U || !(lv > 1)) return; lv = Math.min(3, lv);
  const P = PAINT[U.fac][lv], V = survey(group, dyn), { list, order } = V;
  const b = BANDS[k] ?? [0, 0, 0, 0], bands = lv > 2 ? b : [b[0], b[1], 0, 0];
  const id = `${k}|${lv}|${team}|${S}`; let made = BUILT.get(id);
  if (!made) BUILT.set(id, (made = fitted(V, S, P, team, (W) => KIT[k]?.(W, lv))));
  const src = list[0]?.mesh.material;
  for (const o of list) { o.mesh.geometry = repaint(o.mesh.geometry, k, lv, o.m, S); o.mesh.material = camoMat(o.mesh.material, U.fac, lv, bands); }
  for (const [i, g] of made) { const m = new THREE.Mesh(g, camoMat(src, U.fac, lv, bands)); m.castShadow = m.receiveShadow = true; order[i]?.add(m); }
}

// ---------------------------------------------------------------- the workshop (fits.js) ----
// What the modules of the workshop look like on a vehicle (Bene 31.12.2026: every change is seen on the model). Placed by the measures of the scanned
// model, so one description fits every vehicle; a vehicle of level II or III is scanned with its level armour on. Looks only. Pieces and colours chosen by the AI.
const FIT_P = { dark: '#1d2023', gear: '#3d4247', trim: '#8f9aa3', lens: '#5fe3ff' }, MOSS = ['#55603a', '#6d6a41', '#3f4a2c', '#7c7450', '#4a4f31'];
const rnd = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
function fitKit(W, sc, ids, air) {
  // the body without its gun and aerials: the columns (seen from above) at least half as wide as the widest, and the height most of the roof lies under
  const cols = new Map(); for (const key of sc.maps.T.keys()) { const i = Math.floor(key / 1000); cols.set(i, (cols.get(i) || 0) + 1); }
  const wide = Math.max(...cols.values()) * 0.5, body = [...cols].filter(([, n]) => n >= wide).map(([i]) => (i - 500) * CELL), x0 = Math.min(...body), x1 = Math.max(...body);
  const hs = []; for (const [key, h] of sc.maps.T) { const u = (Math.floor(key / 1000) - 500) * CELL; if (u >= x0 && u <= x1) hs.push(h.d); } hs.sort((a, b) => a - b);
  const [, , y0, y1, z0] = sc.box, z1 = hs[Math.floor(hs.length * 0.92)], deck = hs[Math.floor(hs.length * 0.45)];
  const L = x1 - x0, Wd = y1 - y0, H = z1 - z0, cx = (x0 + x1) / 2, P = W.P, top = (x, y) => W.at('T', x, y);
  /** Where the turret is, seen from above: [x0, x1, y0, y1], or the middle of the hull when there is none. */
  const tur = (() => { if (!W.tg) return null; let a = [1e9, -1e9, 1e9, -1e9]; for (const [key, h] of sc.maps.T) { if (h.o.host !== W.tg) continue; const u = (Math.floor(key / 1000) - 500) * CELL, v = ((key % 1000) - 500) * CELL; a = [Math.min(a[0], u), Math.max(a[1], u), Math.min(a[2], v), Math.max(a[3], v)]; } return a[0] < 1e8 ? a : null; })();
  const tx = tur ? (tur[0] + tur[1]) / 2 : cx, tw = tur ? tur[3] - tur[2] : Wd * 0.5, tl = tur ? tur[1] - tur[0] : L * 0.3;
  const post = (x, y, h, r = 0.4) => { const q = top(x, y); if (!q) return null; W.rod(q.host, [x, y, q.d - 0.4], [x, y, q.d + h], r, P.dark, 6); return { host: q.host, z: q.d + h }; };
  if (ids.has('plated')) { // bolted slabs of steel on the sides and the nose
    const n = Math.max(3, Math.round((L * 0.76) / 6.5)), za = z0 + (deck - z0) * (air ? 0.3 : 0.42), zb = Math.max(za + 2.6, deck - 0.6);
    for (const d of both) W.era(d, x0 + L * 0.1, x1 - L * 0.1, n, za, zb, 1, { t: 1.5, bolt: 1, col: P.plate, dev: air ? 4 : 5, face: 0.3 });
    if (!air) W.era('F', -Wd * 0.36, Wd * 0.36, 4, za, zb, 1, { t: 1.5, bolt: 1, col: P.plate, dev: 10, face: 0.2 });
  }
  if (ids.has('lite')) { // stripped: two slanted flashes in the side's colour on each flank
    const za = z0 + (deck - z0) * 0.5, zb = Math.max(za + 2.2, deck - 0.8);
    for (const d of both) for (const f of [0.6, 0.68]) W.era(d, x0 + L * f, x0 + L * (f + 0.05), 1, za, zb, 1, { t: 0.14, col: W.team, gap: 0, dev: 99, face: 0.2 });
  }
  const M = W.muzzle, gunHost = W.bg;
  if (ids.has('longgun')) {
    if (M && gunHost) { const [x, y, z, r] = M; W.rod(gunHost, [x - 1, y, z], [x + 7.5, y, z], Math.max(0.35, r * 0.9), P.dark, 10); W.rod(gunHost, [x + 6.6, y, z], [x + 7.9, y, z], Math.max(0.5, r * 1.3), P.gear, 10); }
    else for (const s of [-1, 1]) { const q = W.at('F', s * Wd * 0.2, z0 + H * 0.35); if (q) { W.rod(q.host, [q.p[0] - 6, s * Wd * 0.2, q.p[2]], [q.p[0] + 6, s * Wd * 0.2, q.p[2]], 0.42, P.dark, 8); W.rod(q.host, [q.p[0] + 5, s * Wd * 0.2, q.p[2]], [q.p[0] + 6.4, s * Wd * 0.2, q.p[2]], 0.6, P.gear, 8); } }
  }
  if (ids.has('bigcal')) {
    if (M && gunHost) { const [x, y, z, r] = M, R = Math.max(0.5, r); W.rod(gunHost, [x - 10, y, z], [x - 0.5, y, z], R * 1.5, P.gear, 10); W.rod(gunHost, [x - 0.6, y, z], [x + 3.4, y, z], R * 1.9, P.dark, 8); for (const q of [0.4, 1.9]) W.box(gunHost, x + q, y, z - R * 0.6, 0.6, R * 4.4, R * 1.2, '#0b0b0b', 0.02); for (const q of [-8.6, -5.6]) W.rod(gunHost, [x + q, y, z], [x + q + 0.8, y, z], R * 1.7, P.trim, 10); }
    else for (const s of [-1, 1]) { const q = W.at('F', s * Wd * 0.2, z0 + H * 0.35); if (q) { W.rod(q.host, [q.p[0] - 5, s * Wd * 0.2, q.p[2]], [q.p[0] + 3, s * Wd * 0.2, q.p[2]], 0.85, P.gear, 8); W.rod(q.host, [q.p[0] + 2.4, s * Wd * 0.2, q.p[2]], [q.p[0] + 4, s * Wd * 0.2, q.p[2]], 1.15, P.dark, 8); } }
  }
  if (ids.has('autoload')) { // an ammunition box with a belt feed behind the weapon
    const x = tur ? tur[0] + tl * 0.22 : cx - L * 0.12, y = tur ? 0 : Wd * 0.2, s = W.stow(x, y, Math.min(5, tl * 0.4), Math.min(6, tw * 0.6), 2.4, { col: '#4c4a36' });
    if (s) { W.box(s.host, x, y, s.z, 1.2, 1.2, 0.5, P.trim, 0.1); W.rod(s.host, [x + 0.4, y, s.z + 0.3], [x + Math.min(6, tl * 0.5), y, s.z - 0.6], 0.34, '#b9923a', 6); }
  }
  if (ids.has('tools')) { // a red tool chest, a canister and a spare shovel at the back
    const x = x0 + L * 0.17;
    W.stow(x, -Wd * 0.2, Math.min(6, L * 0.14), Math.min(5, Wd * 0.3), 2.2, { col: '#8c2f25' }); const c = W.stow(x, Wd * 0.22, 2.2, 3.4, 3.4, { col: '#56603c', strap: 0 });
    if (c) { W.box(c.host, x, Wd * 0.22, c.z, 0.9, 0.9, 0.5, P.dark, 0.1); W.rod(c.host, [x + 2, Wd * 0.22 - 2.4, c.z - 3.2], [x + 9, Wd * 0.22 - 2.4, c.z - 3.2], 0.24, '#7a5a34', 6); W.box(c.host, x + 9.6, Wd * 0.22 - 2.4, c.z - 3.6, 2, 1.5, 0.3, P.gear, 0.05); }
  }
  if (ids.has('net')) { // a camouflage net: scraps of cloth over the roof and down the sides
    const step = Math.max(2.2, Math.sqrt((L * Wd) / 260)); let i = 0;
    for (let x = x0 + step / 2; x < x1; x += step) for (let y = y0 + step / 2; y < y1; y += step) {
      i++; if (rnd(i) < 0.3) continue; const q = top(x + (rnd(i * 3) - 0.5) * step * 0.6, y + (rnd(i * 5) - 0.5) * step * 0.6); if (!q || q.host === W.bg || q.face < 0.25) continue;
      const a = rnd(i * 7) * 3.14, e1 = [Math.cos(a), Math.sin(a), 0], e2 = [-Math.sin(a), Math.cos(a), 0];
      W.block(q.host, [q.p[0], q.p[1], q.p[2] + 0.25], e1, e2, [0, 0, 1], step * (0.8 + rnd(i * 11) * 0.7), step * (0.6 + rnd(i * 13) * 0.6), 0.3 + rnd(i * 17) * 0.5, 0.4, MOSS[i % MOSS.length]);
    }
    for (const d of both) for (let x = x0 + step; x < x1; x += step * 1.3) { i++; if (rnd(i) < 0.35) continue; const q = W.at(d, x, z0 + H * (0.45 + rnd(i * 3) * 0.35)); if (!q || q.host === W.bg) continue; const e1 = [1, 0, 0], e2 = [0, 0, 1], n = [0, d === 'R' ? 1 : -1, 0]; W.block(q.host, [q.p[0], q.p[1] + n[1] * 0.2, q.p[2]], e1, e2, n, step * 1.1, step * (0.9 + rnd(i * 5)), 0.35, 0.4, MOSS[i % MOSS.length]); }
  }
  if (ids.has('aps')) { // four launchers at the corners and their radar panels
    for (const i of [-1, 1]) for (const j of [-1, 1]) {
      const x = tx + i * tl * 0.36, y = j * tw * 0.42, p = post(x, y, 1.2, 0.5); if (!p) continue;
      W.box(p.host, x, y, p.z, 2.2, 1.8, 1.5, P.gear, 0.2); for (const k of [-0.45, 0.45]) W.rod(p.host, [x + i * 0.6, y + k, p.z + 0.8], [x + i * 1.9, y + k + j * 0.3, p.z + 1.2], 0.36, P.dark, 6);
      W.block(p.host, [x, y + j * 0.95, p.z + 0.75], [1, 0, 0], [0, 0, 1], [0, j, 0], 1.5, 1.0, 0.14, 0.06, P.lens);
    }
  }
  if (ids.has('fcs')) { const x = tx - tl * 0.1, y = tw * 0.3, p = post(x, y, 5.5, 0.42); if (p) { W.box(p.host, x, y, p.z, 2.6, 2.2, 1.9, P.gear, 0.2); W.block(p.host, [x + 1.32, y, p.z + 0.95], [0, 1, 0], [0, 0, 1], [1, 0, 0], 1.5, 1.2, 0.14, 0.06, P.lens); W.rod(p.host, [x - 0.6, y, p.z + 1.9], [x - 0.9, y, p.z + 5.5], 0.12, P.dark, 4, 0.05); } } // a sensor head on a mast
  if (ids.has('thermal')) { const x = tx + tl * 0.18, y = -tw * 0.3, q = top(x, y); if (q) { W.box(q.host, x, y, q.d - 0.2, 3.0, 2.4, 2.3, P.gear, 0.25); W.block(q.host, [x + 1.52, y, q.d + 1.0], [0, 1, 0], [0, 0, 1], [1, 0, 0], 1.7, 1.5, 0.16, 0.08, '#c4502c'); W.box(q.host, x + 0.9, y, q.d + 2.1, 1.6, 2.6, 0.2, P.dark, 0.05); } } // a box with a big red lens
  if (ids.has('turbo')) for (const s of [-1, 1]) { // two exhaust stacks and an air scoop at the back
    const x = x0 + L * 0.14, y = s * Wd * 0.3, q = top(x, y); if (!q) continue;
    W.rod(q.host, [x, y, q.d - 0.6], [x - 0.8, y, q.d + 4.6], 0.7, '#5f6266', 8); W.rod(q.host, [x - 0.8, y, q.d + 4.4], [x - 1.5, y, q.d + 5.6], 0.8, '#141516', 8);
    if (s > 0) W.box(q.host, x + 3.4, 0, top(x + 3.4, 0)?.d ?? q.d, 3.4, Math.min(5, Wd * 0.3), 1.5, P.gear, 0.35);
  }
}
const FIT_BUILT = new Map();
/** Bolts the modules of a fit (its code, fits.js) onto a finished vehicle. air: an aircraft. lv: the level it was dressed for before (part of the cache key). */
export function fitVehicle(k, code, group, dyn, S, team, lv = 1, air = false) {
  if (!code) return;
  const V = survey(group, dyn), src = V.list[0]?.mesh.material; if (!src) return;
  const id = `${k}|${code}|${lv}|${team}|${S}`; let made = FIT_BUILT.get(id);
  if (!made) FIT_BUILT.set(id, (made = fitted(V, S, { ...FIT_P, base: '#' + (UNIT[k]?.paint?.[0] ?? '55585a'), plate: '#' + new THREE.Color('#' + (UNIT[k]?.paint?.[0] ?? '55585a')).multiplyScalar(0.55).getHexString(), t: [] }, team, (W, sc) => fitKit(W, sc, new Set(code.split('.')), air))));
  if (!V.list[0].mesh.geometry.getAttribute('aCamo')) for (const [, g] of made) g.deleteAttribute('aCamo'); // the plain paint of level I knows no camouflage: the far picture (far-batch.js) melts only geometries of one make
  for (const [i, g] of made) { const m = new THREE.Mesh(g, src); m.castShadow = m.receiveShadow = true; m.userData.fit = true; V.order[i]?.add(m); }
}
