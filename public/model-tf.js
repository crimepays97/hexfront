// model-tf.js - the infantry of Terra Firma as real soldiers (Bene 23.12.2026): camouflage uniform, plate carrier, helmet, pouches and a
// detailed weapon; every role looks its own. The team colour only marks the shoulders and the helmet (or cap).
// The skeleton and its joints are those of model-soldier.js; this file only draws the rigid parts, in body coordinates (x forward,
// y sideways, + = right, z up). Cloth and skin are smooth shaded and the camouflage is a small painted texture, away from the classic
// faceted look. Every part is computed once per role and team colour and shared by all soldiers; `lite` (no camouflage cuts, no small
// things) is what a man far away is baked from. Looks chosen by the AI after Bene's photos of special forces.
import * as THREE from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import { PERF } from './perf.js';
import { unitSkin } from './unit-skin.js';

const HIPZ = 8.4, HIPY = 1.08, SHY = 2.45, SHZ = 14.2, LA = 3.4; // the joints of model-soldier.js

// ---- colours ----
const PATTERNS = [], COLS = 4, ROWS = 12;
/** A cloth pattern of up to four colours [ground, second, third, patches] with its own tile; kind: blotch (default), digi, tiger, print, check, pin. */
export const pattern = (kind, ...c) => { const cl = { camo: c, tile: PATTERNS.length, kind }; if (cl.tile >= COLS * ROWS - 1) throw new Error('camouflage atlas full'); PATTERNS.push(cl); return cl; };
const camo = (kind, ...c) => pattern(kind || 'blotch', ...c);
const MULTI = camo('', '#8d8160', '#6d6c46', '#aa9d79', '#574732'); // tan, olive, sand, brown
const DESERT = camo('', '#9b8965', '#7a6b4b', '#b7a883', '#655640');
const WOODLAND = camo('', '#6f7049', '#4f5638', '#8d8560', '#4a3d2b');
const NET = camo('', '#6b6b42', '#8a7c54', '#4d5034', '#a0905f');
const SCARF = camo('', '#9a8a66', '#7d6d4c', '#b3a37e', '#66563c');
const COYOTE = '#83704f', COYOTE_D = '#665639', RANGER = '#565c41', RANGER_D = '#434932', TANB = '#9a8561', TAN_D = '#74603f';
const BLACK = '#161718', DARK = '#2b2e2f', GUN = '#34383a', STEEL = '#5b6266', GLASS = '#14242c', LENS = '#3a2e1c', BRASS = '#c79a3e';
const SKIN = '#c4956f', SKIN_D = '#9a6a48', SKIN_L = '#d2a684', LIP = '#8f5647', HAIR = '#2c2016';
// about one man in five of Terra Firma has dark skin (Bene 23.12.2026): his parts are computed with these tones in place of the light ones
const DARK_SKIN = { [SKIN]: '#7a5237', [SKIN_D]: '#56392a', [SKIN_L]: '#8d6042', [LIP]: '#6a3b33', [HAIR]: '#15100c' };
const TATTOOED = camo('', SKIN_D, '#46545c', SKIN_D, '#53606a');
const FDE = '#8f7a55', FDE_D = '#6e5c3f', OD = '#4d533a', SOLE = '#2c251c', LEATHER = '#8c7350', LEATHER_D = '#6b5639';

import { CAMO_SIG } from './camo-baked.js';
// ---- the camouflage texture ----
// One atlas for all patterns (COLS x ROWS tiles of 256 pixels). A tile is ${SPAN} field units wide and repeats every 8, so a triangle of up to 2
// units can lie anywhere on it. The vertex colour is the lightest tone of the cloth, the texture darkens it into the four colours: without
// the texture (a ghost, a plain view) the man is still dressed in his cloth colour. The last tile is white, for everything else.
const SPAN = 10.5, TILE = 256, PLAIN_UV = [1 - 0.5 / COLS, 0.5 / ROWS]; // the last tile stays white
const frac = (v) => v - Math.floor(v);
const h3 = (i, j, k) => frac(Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453);
/** Value noise that repeats every P cells. */
function noise(x, y, P, seed) {
  const i = Math.floor(x), j = Math.floor(y), f = (v) => v * v * (3 - 2 * v), a = f(x - i), b = f(y - j), at = (p, q) => h3(((p % P) + P) % P, ((q % P) + P) % P, seed);
  const l = (p, q, t) => p + (q - p) * t;
  return l(l(at(i, j), at(i + 1, j), a), l(at(i, j + 1), at(i + 1, j + 1), a), b);
}
const lightest = (cl) => cl.base ??= '#' + cl.camo.reduce((m, h) => { const c = new THREE.Color(h); return m.setRGB(Math.max(m.r, c.r), Math.max(m.g, c.g), Math.max(m.b, c.b)); }, new THREE.Color(0, 0, 0)).getHexString();

// which of the four colours lies at (u, v) field units of a tile; every pattern repeats every 8 units. n, m = two layers of torn noise
const TONE = {
  blotch: (u, v, n, m) => (m > 0.7 ? 3 : n > 0.56 ? 1 : n < 0.4 ? 2 : 0),
  digi: (u, v, n, m, s) => { const q = 0.25, x = Math.floor(u / q) * q, y = Math.floor(v / q) * q, a = noise(x, y, 8, s + 3), c = noise(x * 1.75, y * 1.75, 14, s + 4); return c > 0.66 ? 3 : a > 0.55 ? 1 : a < 0.42 ? 2 : 0; }, // pixels
  tiger: (u, v, n, m, s) => { const w = v + (noise(u, v, 8, s + 6) - 0.5) * 2.2, f = frac(w * 0.75 + noise(u * 0.5, v * 2, 4, s + 7) * 0.5); return f < 0.2 ? 3 : f < 0.36 ? (m > 0.5 ? 1 : 0) : f > 0.74 ? 2 : 1; }, // torn horizontal stripes
  print: (u, v, n, m, s) => { const gx = Math.floor(u / 1.6), gy = Math.floor(v / 1.6), h = h3(gx % 5, gy % 5, s), x = frac(u / 1.6) - 0.3 - 0.4 * h, y = frac(v / 1.6) - 0.3 - 0.4 * h3(gy % 5, gx % 5, s + 1), r = Math.hypot(x, y) * (1 + 0.35 * Math.cos(5 * Math.atan2(y, x) + h * 9)); return r < 0.08 ? 3 : r < 0.3 ? (h > 0.5 ? 1 : 2) : 0; }, // flowers on a shirt
  check: (u, v) => { const a = frac(u / 0.8) < 0.32 ? 1 : 0, c = frac(v / 0.8) < 0.32 ? 1 : 0; return a && c ? 3 : a ? 1 : c ? 2 : 0; }, // a woven scarf or a plaid shirt
  pin: (u) => (frac(u / 0.5) < 0.16 ? 1 : 0), // pinstripes
};
// Computing the atlas cost about 1.5 s at every start (Bene 01.01.2027: the editor loaded slowly), so it is delivered as a picture
// (textures/camo.webp, made by tools/camo-bake.mjs). CAMO_SIG names the patterns the picture was made of: if they differ, it is computed as before.
const BAKED = typeof Image === 'undefined' ? null : Object.assign(new Image(), { src: new URL('./textures/camo.webp', import.meta.url).href }); // fetched with the module: as a rule it is there before the first man is built
export const camoSig = () => { let h = 0x811c9dc5; for (const ch of PATTERNS.map((c) => c.kind + ':' + c.camo.join(',')).join('|')) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0; return h.toString(16); };
let TEX_MAT = null;
function camoMaterial() {
  if (TEX_MAT || typeof document === 'undefined') return TEX_MAT;
  const cv = document.createElement('canvas'); cv.width = COLS * TILE; cv.height = ROWS * TILE;
  const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  if (camoSig() !== CAMO_SIG) paintAtlas(g);
  else { // white until the picture is there: a man is then dressed in his plain cloth colour
    const put = () => { g.drawImage(BAKED, 0, 0); tex.needsUpdate = true; }, fail = () => { paintAtlas(g); tex.needsUpdate = true; };
    if (BAKED.complete) (BAKED.naturalWidth ? put : fail)(); else { BAKED.addEventListener('load', put, { once: true }); BAKED.addEventListener('error', fail, { once: true }); }
  }
  TEX_MAT = unitSkin(new THREE.MeshLambertMaterial({ vertexColors: true, map: tex }), true); TEX_MAT.userData.src = 'vc';
  return TEX_MAT;
}
/** The atlas computed pixel by pixel: the source of the delivered picture, and the stand-in when the patterns have changed since. */
export function paintAtlas(g) {
  const enc = (v) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(Math.min(1, v), 1 / 2.4) - 0.055));
  for (const cl of PATTERNS) {
    const base = new THREE.Color(lightest(cl)), tones = cl.camo.map((h) => { const c = new THREE.Color(h); return [enc(c.r / base.r), enc(c.g / base.g), enc(c.b / base.b)]; });
    const img = g.createImageData(TILE, TILE), s = cl.tile * 7;
    for (let py = 0; py < TILE; py++) for (let px = 0; px < TILE; px++) {
      const u = (px / TILE) * SPAN, v = (py / TILE) * SPAN;
      const wu = u + (noise(u * 1.5, v * 1.5, 12, s + 1) - 0.5) * 1.1, wv = v + (noise(u * 1.5, v * 1.5, 12, s + 2) - 0.5) * 1.1; // bent, so the patches look torn, not round
      const n = noise(wu, wv, 8, s + 3), m = noise(wu * 1.75, wv * 1.75, 14, s + 4);
      const t = tones[TONE[cl.kind || 'blotch'](u, v, n, m, s) % tones.length], grain = 0.95 + 0.05 * h3(px, py, s), o = (py * TILE + px) * 4;
      img.data[o] = t[0] * grain; img.data[o + 1] = t[1] * grain; img.data[o + 2] = t[2] * grain; img.data[o + 3] = 255;
    }
    g.putImageData(img, (cl.tile % COLS) * TILE, Math.floor(cl.tile / COLS) * TILE);
  }
}
export const CAMO_SIZE = [COLS * TILE, ROWS * TILE];

// ---- the builder of one rigid part ----
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const CUT = 2.0; // longest edge of a camouflaged triangle, field units: more does not fit on the texture tile

function builder(S, lite, swap = null) {
  const P = [], N = [], C = [], U = [], col = new THREE.Color(), WHITE = [PLAIN_UV, PLAIN_UV, PLAIN_UV];
  const put = (p, n, c, uv) => { col.set(c); P.push(p[0] * S, p[2] * S, p[1] * S); N.push(n[0], n[2], n[1]); C.push(col.r, col.g, col.b); U.push(uv[0], uv[1]); };
  // one triangle in field coordinates with its normals; (x, y, z) -> (x, z, y) mirrors, so the order is turned where needed
  const emit = (v, n, c, uv = WHITE) => {
    const f = cross(sub(v[1], v[0]), sub(v[2], v[0])), out = add(add(n[0], n[1]), n[2]);
    for (const i of dot(f, out) > 0 ? [0, 2, 1] : [0, 1, 2]) put(v[i], n[i], c, uv[i]);
  };
  const paint = (v, n, c0, depth = 0) => {
    const c = depth ? c0 : dress?.get(c0) ?? c0;
    if (typeof c === 'string') return emit(v, n, swap?.[c] ?? c);
    const len = [0, 1, 2].map((i) => Math.hypot(...sub(v[(i + 1) % 3], v[i])));
    const i = len[0] >= len[1] && len[0] >= len[2] ? 0 : len[1] >= len[2] ? 1 : 2;
    if (len[i] > CUT && depth < 9) {
      const j = (i + 1) % 3, k = (i + 2) % 3, m = mul(add(v[i], v[j]), 0.5), nm = unit(add(n[i], n[j]));
      paint([v[i], m, v[k]], [n[i], nm, n[k]], c, depth + 1); paint([m, v[j], v[k]], [nm, n[j], n[k]], c, depth + 1);
      return;
    }
    // laid onto the texture from the side the triangle faces most (box mapping)
    const f = cross(sub(v[1], v[0]), sub(v[2], v[0])).map(Math.abs), axis = f[0] >= f[1] && f[0] >= f[2] ? 0 : f[1] >= f[2] ? 1 : 2, a = axis === 0 ? 1 : 0, b = axis === 2 ? 1 : 2;
    const u0 = Math.floor(Math.min(v[0][a], v[1][a], v[2][a]) / 8) * 8, v0 = Math.floor(Math.min(v[0][b], v[1][b], v[2][b]) / 8) * 8, tx = c.tile % COLS, ty = Math.floor(c.tile / COLS);
    emit(v, n, lightest(c), v.map((p) => [(tx + (p[a] - u0 + 0.2) / SPAN) / COLS, 1 - (ty + (p[b] - v0 + 0.2) / SPAN) / ROWS]));
  };
  /** Triangles [[a, b, c], ...] with their outward face normals; crease = up to which angle neighbours are shaded as one round surface. */
  const mesh = (tris, faces, c, crease) => {
    const at = new Map(), key = (p) => `${Math.round(p[0] * 50)},${Math.round(p[1] * 50)},${Math.round(p[2] * 50)}`, lim = Math.cos((crease * Math.PI) / 180);
    tris.forEach((t, i) => { for (const p of t) { const k = key(p); (at.get(k) || at.set(k, []).get(k)).push(faces[i]); } });
    tris.forEach((t, i) => {
      const f = faces[i];
      paint(t, t.map((p) => { let n = [0, 0, 0]; for (const g of at.get(key(p))) if (dot(g, f) >= lim) n = add(n, g); return unit(n); }), c);
    });
  };
  let dress = null; // Map colour or pattern -> another one: the same part in another cloth (the unit levels, model-level.js)
  const b = {
    lite,
    dress(map) { dress = map; },
    /** How far the part reaches forward so far (field units): where the muzzle of a weapon is. */
    front() { let m = -1e9; for (let i = 0; i < P.length; i += 3) m = Math.max(m, P[i]); return m / S; },
    /** small things that a man far away does without */
    fine(fn) { if (!lite) fn(); },
    hull(pts, c, crease = 30) {
      const g = new ConvexGeometry(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2]))), a = g.attributes.position.array, tris = [], faces = [];
      for (let i = 0; i < a.length; i += 9) {
        const t = [[a[i], a[i + 1], a[i + 2]], [a[i + 3], a[i + 4], a[i + 5]], [a[i + 6], a[i + 7], a[i + 8]]], n = cross(sub(t[1], t[0]), sub(t[2], t[0]));
        if (Math.hypot(...n) < 1e-7) continue;
        tris.push(t); faces.push(unit(n));
      }
      mesh(tris, faces, c, crease);
      g.dispose();
    },
    /** A skin over rings of points (all rings equally long): follows waists and hollows, closed at both ends. */
    rings(rs, c, crease = 55) {
      const tris = [], faces = [], mid = (r) => mul(r.reduce(add), 1 / r.length);
      const push = (t, from) => {
        const n = cross(sub(t[1], t[0]), sub(t[2], t[0]));
        if (Math.hypot(...n) < 1e-7) return;
        const f = unit(n), out = sub(mul(add(add(t[0], t[1]), t[2]), 1 / 3), from);
        tris.push(t); faces.push(dot(f, out) < 0 ? mul(f, -1) : f);
      };
      for (let k = 0; k + 1 < rs.length; k++) {
        const A = rs[k], B = rs[k + 1], from = mul(add(mid(A), mid(B)), 0.5), m = A.length;
        for (let i = 0; i < m; i++) { const j = (i + 1) % m; push([A[i], A[j], B[j]], from); push([A[i], B[j], B[i]], from); }
      }
      for (const [r, other] of [[rs[0], rs[1]], [rs[rs.length - 1], rs[rs.length - 2]]]) {
        const o = mid(r), inner = mid(other);
        for (let i = 0; i < r.length; i++) push([o, r[i], r[(i + 1) % r.length]], inner);
      }
      mesh(tris, faces, c, crease);
    },
    /** An upright body: rows [z, width (sideways), depth (forward), shift forward, shift sideways] around (cx, cy); sq = how square the cross-section is (1 = round). */
    body(cx, cy, rows, c, sq = 0.8, n = 12) {
      const m = lite ? 8 : n, e = (v) => Math.sign(v) * Math.pow(Math.abs(v), sq);
      b.rings(rows.map(([z, w, d, dx = 0, dy = 0]) => Array.from({ length: m }, (_, i) => { const a = ((i + 0.5) / m) * 6.283185; return [cx + dx + (e(Math.cos(a)) * d) / 2, cy + dy + (e(Math.sin(a)) * w) / 2, z]; })), c);
    },
    /** A bar or limb through the points [x, y, z, radius] (or [x, y, z, half width, half depth]). */
    tube(path, c, n = 10, crease = 55) {
      const m = lite ? Math.min(n, 6) : n;
      b.rings(path.map((p, k) => {
        const q = path[Math.min(path.length - 1, k + 1)], o = path[Math.max(0, k - 1)], ax = unit(sub(q.slice(0, 3), o.slice(0, 3)));
        const ref = Math.abs(ax[0]) < 0.9 ? [1, 0, 0] : [0, 0, 1], f = unit(sub(ref, mul(ax, dot(ref, ax)))), s = cross(ax, f);
        return Array.from({ length: m }, (_, i) => { const a = ((i + 0.5) / m) * 6.283185; return add(add(p.slice(0, 3), mul(f, Math.cos(a) * (p[4] ?? p[3]))), mul(s, Math.sin(a) * p[3])); });
      }), c, crease);
    },
    /** A box with bevelled edges: centre (x, y), z from its foot, L forward, W sideways, H up. */
    box(x, y, z, L, W, H, c, bev = 0.12) {
      const l = L / 2, w = W / 2, k = Math.min(bev, l * 0.6, w * 0.6, H * 0.3), p = [];
      for (const a of [-1, 1]) for (const d of [-1, 1]) {
        p.push([x + a * (l - k), y + d * (w - k), z], [x + a * (l - k), y + d * (w - k), z + H]);
        for (const h of [z + k, z + H - k]) p.push([x + a * l, y + d * (w - k), h], [x + a * (l - k), y + d * w, h]);
      }
      b.hull(p, c, 20);
    },
    /** A flat strap along points [x, y, z], w wide, t thick; side = the direction of its width. */
    strap(path, w, t, c, side = [0, 1, 0]) {
      b.rings(path.map((p, k) => {
        const q = path[Math.min(path.length - 1, k + 1)], o = path[Math.max(0, k - 1)], ax = unit(sub(q, o));
        const s = unit(sub(side, mul(ax, dot(side, ax)))), f = cross(ax, s);
        return [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([i, j]) => add(add(p, mul(s, (i * w) / 2)), mul(f, (j * t) / 2)));
      }), c, 30);
    },
    /** A leaf of cloth, seen from both sides (ghillie netting). */
    leaf(a, p, q, c) {
      const n = unit(cross(sub(p, a), sub(q, a)));
      paint([a, p, q], [n, n, n], c); paint([a, q, p], [mul(n, -1), mul(n, -1), mul(n, -1)], c);
    },
    geometry() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); // where the triangle lies on the camouflage texture
      g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      return g;
    },
  };
  return b;
}

const KEPT = new Map();
/** One rigid part as a mesh, computed once per name; its far-away version hangs on it (userData.lite, used by bakeFar in model-soldier.js). */
export function tfMesh(parent, mat, S, name, draw, dark = false) {
  const key = `${name}|${S}|${PERF.on ? 1 : 0}${dark ? '|d' : ''}`;
  let g = KEPT.get(key);
  if (!g) {
    const build = (lite) => { const b = builder(S, lite, dark ? DARK_SKIN : null); draw(b); const geo = b.geometry(); geo.dispose = () => {}; return geo; }; // shared: nobody may free it
    g = build(PERF.on);
    g.userData.tf = true; g.userData.lite = build(true);
    KEPT.set(key, g);
  }
  const plain = mat('vc'), m = new THREE.Mesh(g, plain.transparent ? plain : camoMaterial() || plain); // a ghost keeps the plain see-through material
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}

// ---- who wears what ----
const ROLES = {
  ak: { tf: true, cloth: MULTI, gear: COYOTE, gearD: COYOTE_D, skin: SKIN, glove: FDE_D, boot: LEATHER, helm: MULTI, beard: false, holster: true, elbow: true }, // assault trooper
  gl: { tf: true, cloth: DESERT, gear: RANGER, gearD: RANGER_D, skin: SKIN_D, glove: BLACK, boot: LEATHER_D, helm: RANGER, beard: true, holster: true, rounds: true, bare: true }, // grenadier: bare forearms, scarf
  snp: { tf: true, cloth: WOODLAND, gear: OD, gearD: RANGER_D, skin: SKIN, glove: OD, boot: LEATHER_D, helm: null, beard: false, holster: true, elbow: true, anim: 'bolt', kneels: true }, // sniper: cap, netting cape
  jav: { tf: true, cloth: MULTI, gear: RANGER, gearD: RANGER_D, skin: SKIN_L, glove: FDE_D, boot: LEATHER, helm: MULTI, beard: true, holster: true, anim: 'jav', kneels: true }, // anti-tank: huge rucksack
  crew: { tf: true, cloth: DESERT, gear: COYOTE, gearD: COYOTE_D, skin: SKIN, glove: FDE_D, boot: LEATHER, helm: DESERT, beard: false, holster: true }, // gun crews
};
export const hasRole = (key) => Object.hasOwn(ROLES, key);
export const roleOf = (key) => ROLES[key];
/** A faction file adds its soldiers: what they wear, and if the common chest or head will not do, its own (chest(b, sh, R), head(b, sh, R)). */
export const addRoles = (roles) => Object.assign(ROLES, roles);

/** Where the hands hold the new weapons (same frame as HOLD in model-soldier.js). */
export const TF_HOLD = {
  ak: { ws: 0.56, R: [3.4, 1.3, 5.4], L: [10.4, 1.3, 5.5], mode: 'rifle' },
  gl: { ws: 0.6, R: [3.2, 1.3, 5.2], L: [10.6, 1.3, 5.2], mode: 'rifle' },
  snp: { ws: 0.52, R: [2.6, 1.3, 5.3], L: [10.4, 1.3, 6.0], mode: 'rifle' },
  jav: { ws: 0.62, R: [2.2, 2.4, 5.4], L: [5.8, 2.4, 6.3], mode: 'tube' },
};

// ---------------------------------------------------------------- hips and legs ----
export function tfPelvis(b, role, sh) {
  const R = ROLES[role];
  b.body(0, 0, [[7.75, 2.5, 1.8], [8.3, 3.7, 2.35], [9.1, 4.05, 2.6, -0.05], [10.0, 3.6, 2.35], [10.35, 3.45, 2.25]], R.pants || R.cloth, 0.8);
  if (R.belt === 'none') return; // under a closed jacket
  if (R.civil) { b.body(0, 0, [[9.75, 3.82, 2.56], [10.2, 3.7, 2.48]], R.belt || BLACK, 0.75); b.box(1.34, 0, 9.74, 0.14, 0.72, 0.46, R.buckle || BRASS); return; }
  b.body(0, 0, [[9.35, 4.02, 2.66, -0.02], [10.0, 3.76, 2.5]], R.gearD, 0.7); // battle belt
  b.box(1.36, 0, 9.42, 0.14, 0.7, 0.45, BLACK); // buckle
  b.box(-1.5, -0.55, 8.6, 0.75, 1.5, 1.25, R.gear, 0.22); // first aid kit at the back
  b.box(-1.35, 1.2, 8.45, 0.7, 0.95, 1.45, R.gear, 0.25); // and a dump pouch
  b.box(0.35, -2.0, 8.9, 1.1, 0.45, 1.05, R.gear, 0.14); // magazine pouch on the left hip
  b.fine(() => {
    b.box(-1.9, -0.55, 9.3, 0.08, 1.2, 0.18, BLACK, 0.02);
    b.box(-1.9, -0.55, 8.85, 0.1, 0.45, 0.14, '#a4251f', 0.02); // the red tab of the first aid kit
    b.box(0.35, -2.25, 9.9, 0.9, 0.12, 0.2, R.gearD, 0.03);
    b.tube([[1.25, -1.2, 9.6, 0.09], [1.6, -0.9, 9.0, 0.09], [1.1, -0.5, 9.4, 0.09]], BLACK, 6); // a loop of cord
  });
}

export function tfThigh(b, role, side) {
  const R = ROLES[role], y = side * HIPY, leg = R.pants || R.cloth, seam = leg.camo ? leg.camo.at(-1) : DARK;
  b.body(0, y, [[8.85, 1.9, 2.0], [8.2, 2.25, 2.5], [6.9, 2.15, 2.4, 0.08], [5.4, 1.72, 1.92, 0.05], [4.75, 1.62, 1.8, 0.08], [4.25, 1.66, 1.86, 0.1]], leg, 0.9, 12);
  const out = y + side * 1.08;
  if (R.thighPlate) b.hull([[0.75, 7.9, 0.95], [1.3, 7.3, 0.75], [1.35, 6.0, 0.7], [0.9, 5.4, 0.85]].flatMap(([x, z, w]) => [[x, y - w, z], [x, y + w, z], [x - 0.3, y - w, z], [x - 0.3, y + w, z]]), R.gear, 25);
  if (R.civil) { b.fine(() => b.tube([[1.18, y - side * 0.3, 8.2, 0.05], [0.96, y - side * 0.1, 4.8, 0.05]], seam, 5)); if (R.stripe) b.strap([[0.1, y + side * 1.12, 8.4], [0.15, y + side * 1.14, 6.6], [0.1, y + side * 0.9, 4.6]], 0.34, 0.08, R.stripe, [1, 0, 0]); return; }
  b.box(0.05, out, 5.25, 1.55, 0.36, 1.55, leg, 0.14); // cargo pocket
  b.fine(() => {
    b.box(0.05, out + side * 0.08, 6.55, 1.68, 0.34, 0.38, leg, 0.08); // its flap
    b.box(0.5, out + side * 0.28, 6.62, 0.2, 0.08, 0.2, DARK, 0.02); b.box(-0.4, out + side * 0.28, 6.62, 0.2, 0.08, 0.2, DARK, 0.02); // buttons
    b.tube([[1.18, y - side * 0.3, 8.2, 0.05], [1.17, y - side * 0.1, 6.4, 0.05]], seam, 5); // the seam down the front
  });
  if (side > 0 && R.holster) { // drop holster with the pistol on the right thigh
    b.box(0.25, y + 1.3, 6.1, 1.15, 0.45, 1.75, DARK, 0.16);
    b.box(0.0, y + 1.4, 7.75, 0.6, 0.34, 0.85, BLACK, 0.1); // grip
    b.fine(() => { b.strap([[1.15, y + 0.9, 6.7], [1.25, y, 6.75], [0.3, y - 1.05, 6.75], [-1.2, y, 6.75], [-0.9, y + 1.1, 6.7]], 0.34, 0.1, BLACK, [0, 0, 1]); b.strap([[0.2, y + 1.3, 7.8], [0.15, y + 0.9, 9.3]], 0.4, 0.1, BLACK, [1, 0, 0]); });
  } else if (side < 0 && R.rounds) { // the grenadier carries more rounds on the left thigh
    b.box(0.3, y - 1.3, 5.6, 1.6, 0.65, 2.0, R.gear, 0.2);
    for (const x of [-0.15, 0.3, 0.75]) b.tube([[x, y - 1.42, 7.5, 0.2], [x, y - 1.42, 7.95, 0.2], [x, y - 1.42, 8.2, 0.08]], BRASS, 8);
    b.fine(() => b.strap([[1.0, y - 0.9, 6.3], [1.2, y, 6.35], [0.2, y + 1.05, 6.35], [-1.15, y, 6.35], [-0.6, y - 1.1, 6.3]], 0.3, 0.1, BLACK, [0, 0, 1]));
  }
}

export function tfShin(b, role, side) {
  const R = ROLES[role], y = side * HIPY;
  if (R.shorts) { // the hem of the shorts, a bare calf, a sock, the high shoe
    b.body(0, y, [[4.9, 1.7, 1.85, 0.05], [4.3, 1.8, 2.0, 0.08]], R.pants, 0.9, 12);
    b.body(0, y, [[4.35, 1.3, 1.44, 0.02], [3.9, 1.42, 1.78, -0.1], [3.15, 1.46, 1.82, -0.22], [2.7, 1.16, 1.4, -0.1]], R.skin, 0.9, 12);
    b.body(0, y, [[2.75, 1.2, 1.44, -0.1], [2.15, 1.18, 1.44, -0.02], [1.85, 1.3, 1.55]], '#e8e4da', 0.9, 12);
    b.body(0, y, [[0.95, 1.42, 1.62], [1.5, 1.32, 1.48], [2.0, 1.44, 1.62, -0.02]], R.boot, 0.85, 12);
    return;
  }
  b.body(0, y, [[4.9, 1.55, 1.7, 0.05], [4.5, 1.72, 1.92, 0.08], [3.9, 1.66, 2.0, -0.1], [3.15, 1.74, 2.1, -0.22], [2.45, 1.48, 1.72, -0.08], [2.15, 1.7, 1.98, -0.02], [1.85, 1.5, 1.75]], R.pants || R.cloth, 0.9, 12); // calf, then bloused over the boot
  b.body(0, y, [[0.95, 1.42, 1.62], [1.5, 1.32, 1.48], [2.05, 1.46, 1.66, -0.02]], R.boot, 0.85, 12); // boot shaft
  if (!R.civil) b.hull([0.45, -0.45].flatMap((d) => [[1.0, y + d * 1.35, 3.85], [1.0, y + d * 1.35, 4.95], [1.3, y + d, 4.1], [1.3, y + d, 4.75]]), R.gearD, 40); // knee pad
  b.fine(() => {
    if (R.civil) return;
    b.box(1.33, y, 4.2, 0.1, 0.75, 0.5, R.gear, 0.03); // the hard cap of the pad
    for (const z of [3.95, 4.8]) b.strap([[1.0, y + 0.7, z], [0.2, y + 0.94, z], [-1.02, y, z], [0.2, y - 0.94, z], [1.0, y - 0.7, z]], 0.22, 0.08, BLACK, [0, 0, 1]);
    for (const z of [1.2, 1.55, 1.9]) b.box(0.76, y, z, 0.1, 0.62, 0.11, SOLE, 0.02); // laces
  });
}

export function tfFoot(b, role, side) {
  const R = ROLES[role], y = side * HIPY;
  const prof = (rows, c, crease = 45) => b.hull(rows.flatMap(([x, w, z]) => [[x, y - w, z], [x, y + w, z]]), c, crease);
  prof([[-0.92, 0.55, 0.34], [-0.95, 0.66, 0.95], [-0.82, 0.68, 1.4], [0.0, 0.7, 1.55], [0.65, 0.66, 1.42], [0.7, 0.7, 0.34]], R.boot); // heel and ankle
  prof([[0.55, 0.72, 0.34], [0.55, 0.66, 1.4], [1.25, 0.7, 1.12], [1.95, 0.68, 0.92], [2.3, 0.54, 0.68], [2.35, 0.55, 0.34]], R.boot); // instep and toe
  prof([[-1.0, 0.7, 0.02], [-1.0, 0.72, 0.36], [0.35, 0.74, 0.36], [0.35, 0.72, 0.02]], R.sole || SOLE, 20); // heel of the sole
  prof([[0.5, 0.74, 0.05], [0.5, 0.78, 0.36], [2.42, 0.62, 0.38], [2.3, 0.56, 0.1], [1.9, 0.68, 0.02]], R.sole || SOLE, 20); // its front
  b.fine(() => {
    for (const x of [0.6, 0.95, 1.3]) b.box(x, y, 1.62 - x * 0.4, 0.14, 0.68, 0.1, SOLE, 0.02); // laces
    if (!R.sole) prof([[1.75, 0.72, 0.36], [1.75, 0.72, 0.82], [2.4, 0.58, 0.62], [2.42, 0.58, 0.36]], LEATHER_D); // toe cap
  });
}

// ---------------------------------------------------------------- chest ----
/** The netting cape of the sniper: rows of torn strips of cloth hanging from the shoulders down the back. */
function cape(b) {
  b.body(-1.15, 0, [[10.6, 3.6, 0.7, -0.5], [12.2, 4.6, 1.0, -0.45], [13.6, 5.2, 1.3, -0.15], [14.55, 4.4, 1.5, 0.25], [14.95, 2.6, 1.3, 0.5]], NET, 0.75);
  const strips = b.lite ? 26 : 110;
  for (let i = 0; i < strips; i++) {
    const u = h3(i, 1, 2), v = h3(i, 3, 5), z = 10.3 + v * 4.4, half = 1.5 + 1.15 * Math.min(1, (z - 10.3) / 3.2);
    const y = (u - 0.5) * 2 * half, x = -1.75 - 0.35 * (1 - v) - 0.25 * h3(i, 7, 7) + Math.max(0, z - 13.9) * 1.1;
    const len = 0.7 + 0.9 * h3(i, 9, 4), dy = (h3(i, 2, 8) - 0.5) * 0.8, w = 0.14 + 0.14 * h3(i, 4, 4);
    b.leaf([x, y - w, z], [x, y + w, z], [x - 0.45 - 0.3 * h3(i, 6, 6), y + dy, z - len], NET.camo[i % 4]);
  }
}

/** The upper body in cloth with neck and collar; fat > 1 = a jacket that is too big. */
export function torsoBase(b, R, fat = 1) {
  b.body(0, 0, [[9.8, 3.45, 2.25], [10.9, 3.55, 2.35], [12.1, 4.25, 2.8], [13.25, 4.85, 3.0], [14.05, 4.65, 2.65], [14.55, 3.6, 2.05], [14.85, 1.9, 1.6, 0.05]].map(([z, w, d, dx = 0]) => [z, w * fat, d * fat, dx]), R.cloth, 0.78);
  b.body(0.12, 0, [[14.55, 1.55, 1.6], [15.35, 1.35, 1.45, 0.08]], R.skin, 1, 12); // neck
  b.body(0.05, 0, [[14.45, 2.2, 2.15], [14.95, 1.75, 1.85]], R.cloth, 0.95, 12); // collar
}
/** Plate carrier: front and back plate, the straps over the shoulders, the band round the waist, webbing. */
export function carrier(b, R) {
  const plate = (x0, x1, c) => b.hull([[1.55, 10.85], [1.75, 11.3], [1.72, 13.05], [1.15, 14.0]].flatMap(([w, z]) => [-1, 1].flatMap((s) => [[x0, s * w, z], [x1, s * (w - 0.18), z]])), c, 25);
  plate(1.05, 1.92, R.gear);
  plate(-1.0, -1.88, R.gear);
  for (const s of [-1, 1]) {
    b.strap([[1.62, s * 1.0, 13.55], [1.3, s * 1.18, 14.45], [0.35, s * 1.25, 14.82], [-0.6, s * 1.2, 14.7], [-1.5, s * 1.05, 14.0]], 0.62, 0.24, R.gear);
    b.hull([10.95, 12.4].flatMap((z) => [[1.25, s * 1.6, z], [1.1, s * 2.05, z], [-0.9, s * 2.12, z], [-1.3, s * 1.6, z]]), R.gearD, 25); // cummerbund
  }
  b.fine(() => {
    for (const z of [11.35, 11.85, 12.35, 12.85]) { b.box(-1.93, 0, z, 0.12, 2.9, 0.17, R.gearD, 0.03); for (const s of [-1, 1]) b.box(0.05, s * 2.13, z - 0.2, 1.7, 0.1, 0.15, R.gear, 0.03); } // webbing to clip things on
    b.box(1.95, 0, 13.2, 0.1, 2.3, 0.16, R.gearD, 0.03);
    for (const s of [-1, 1]) b.box(1.5, s * 1.18, 14.2, 0.2, 0.3, 0.2, BLACK, 0.04); // buckles
  });
}
/** Magazine pouches in a row, the magazines standing out of them. */
export function magRow(b, R, ys = [-1.05, 0, 1.05], x = 2.2, mag = GUN) {
  for (const y of ys) {
    b.box(x, y, 10.85, 0.6, 0.92, 1.5, R.gear, 0.12);
    b.box(x - 0.02, y, 12.35, 0.34, 0.62, 0.42, mag, 0.08);
    b.fine(() => b.box(x + 0.35, y, 11.55, 0.08, 0.26, 0.85, R.gearD, 0.02)); // the strap that holds the magazine
  }
}
/** Radio on the left side with its whip antenna; top = how high the antenna ends. */
export function radio(b, R, top = 18.6) {
  b.box(-0.55, -2.35, 11.6, 0.9, 0.55, 1.6, R.gearD, 0.14);
  b.box(-0.55, -2.35, 13.2, 0.62, 0.4, 0.3, BLACK, 0.08);
  b.tube([[-0.8, -2.35, 13.45, 0.09], [-1.15, -2.45, 16.2, 0.07], [-1.75, -2.5, top, 0.045]], BLACK, 5);
  b.fine(() => b.tube([[-0.3, -2.35, 13.45, 0.06], [0.7, -1.75, 14.4, 0.06], [1.5, -1.35, 14.0, 0.06]], BLACK, 5)); // the cable to the headset
}
/** Tourniquet on the carrier. */
export const tourniquet = (b) => b.fine(() => { b.box(2.0, -1.35, 12.95, 0.3, 0.45, 0.95, BLACK, 0.08); b.box(2.17, -1.35, 13.65, 0.06, 0.34, 0.16, '#a4251f', 0.02); });

export function tfChest(b, role, sh) {
  const R = ROLES[role], team = sh.C;
  if (R.chest) return R.chest(b, sh, R);
  torsoBase(b, R);
  carrier(b, R);
  // rows of pouches on the front
  if (role === 'snp') { // a flat chest rig with four short pouches
    for (const y of [-1.2, -0.4, 0.4, 1.2]) b.box(2.12, y, 11.0, 0.42, 0.7, 1.15, R.gearD, 0.12);
    b.box(2.1, 0, 12.45, 0.35, 2.1, 0.7, R.gear, 0.14);
  } else if (role === 'gl') { // a bandolier of 40 mm rounds across the chest
    b.strap([[1.75, -1.75, 14.2], [2.18, -0.6, 12.9], [2.2, 0.7, 11.7], [1.8, 1.8, 10.8]], 0.95, 0.22, DARK, [0, 0.66, 0.75]);
    for (let i = 0; i < 6; i++) {
      const f = i / 5, y = -1.35 + 2.7 * f, z = 13.55 - 2.35 * f;
      b.tube([[2.45, y - 0.3, z - 0.34, 0.27], [2.45, y + 0.16, z + 0.18, 0.27]], OD, 8);
      b.tube([[2.45, y + 0.16, z + 0.18, 0.25], [2.45, y + 0.34, z + 0.39, 0.1]], BRASS, 8);
    }
    for (const y of [-1.0, 1.0]) b.box(2.15, y, 10.85, 0.5, 0.85, 1.0, R.gear, 0.16);
  } else { // three magazine pouches, the magazines standing out of them, and a flat pouch above
    magRow(b, R);
    b.box(2.08, 0.35, 12.85, 0.34, 1.6, 0.75, R.gearD, 0.14);
  }
  if (role !== 'snp') radio(b, R, role === 'jav' ? 21.0 : 18.6);
  tourniquet(b);
  // what he carries on his back
  if (role === 'ak') { // small assault pack
    b.body(-2.55, 0, [[10.9, 2.5, 1.0], [11.4, 2.95, 1.35], [13.2, 2.8, 1.3], [13.95, 2.2, 0.95]], R.gear, 0.65);
    b.box(-3.25, 0, 11.3, 0.45, 2.1, 1.35, R.gearD, 0.18);
    b.fine(() => { for (const s of [-1, 1]) { b.strap([[-1.95, s * 0.9, 14.0], [-3.2, s * 0.9, 13.6], [-3.5, s * 0.9, 12.7]], 0.22, 0.09, BLACK); b.box(-2.55, s * 1.55, 11.3, 0.7, 0.35, 1.5, R.cloth, 0.12); } });
  } else if (role === 'gl') { // a short pack with a rolled sleeping mat
    b.body(-2.45, 0, [[10.9, 2.6, 1.0], [11.3, 3.0, 1.3], [12.7, 2.9, 1.2], [13.2, 2.3, 0.85]], R.gear, 0.6);
    b.tube([[-2.35, -1.95, 13.75, 0.55], [-2.35, 1.95, 13.75, 0.55]], OD, 10, 40);
    b.fine(() => { for (const s of [-1, 1]) b.tube([[-2.35, s * 1.2, 13.75, 0.59], [-2.35, s * 1.0, 13.75, 0.59]], BLACK, 10, 40); });
  } else if (role === 'jav') { // the huge rucksack
    b.body(-3.0, 0, [[9.6, 3.0, 1.6], [10.2, 3.75, 2.35], [12.6, 3.95, 2.5, -0.1], [14.6, 3.6, 2.2, 0.0], [15.5, 2.8, 1.6, 0.2]], R.gear, 0.6);
    b.body(-3.1, 0, [[14.9, 3.7, 2.35], [15.55, 3.55, 2.2], [15.95, 2.4, 1.4]], R.gearD, 0.65); // the lid
    b.box(-4.45, 0, 10.3, 0.7, 2.6, 2.5, R.gearD, 0.28); // back pocket
    for (const s of [-1, 1]) { b.box(-3.0, s * 2.15, 10.2, 1.5, 0.75, 2.9, OD, 0.28); b.fine(() => b.box(-3.0, s * 2.2, 13.0, 1.6, 0.82, 0.34, RANGER_D, 0.1)); }
    b.tube([[-3.0, -2.0, 16.45, 0.6], [-3.0, 2.0, 16.45, 0.6]], OD, 10, 40); // mat on top
    b.fine(() => {
      for (const s of [-1, 1]) { b.strap([[-1.9, s * 1.0, 15.3], [-3.0, s * 1.0, 17.1], [-4.35, s * 1.0, 16.0], [-4.95, s * 1.0, 12.4]], 0.24, 0.09, BLACK); b.box(-4.85, s * 0.75, 11.5, 0.12, 0.6, 0.9, R.gear, 0.04); }
      b.box(-4.85, 0, 12.3, 0.1, 2.2, 0.16, BLACK, 0.02);
    });
  } else if (role === 'snp') {
    b.body(-2.25, 0, [[11.0, 2.1, 0.8], [11.5, 2.4, 1.0], [12.9, 2.2, 0.9], [13.3, 1.6, 0.55]], R.gearD, 0.65);
    cape(b);
  } else { // gun crew: just a water pouch
    b.body(-2.2, 0, [[11.0, 1.9, 0.6], [11.5, 2.2, 0.8], [13.4, 2.0, 0.7], [13.8, 1.3, 0.4]], R.gearD, 0.65);
    b.fine(() => b.tube([[-2.1, 0.7, 13.7, 0.11], [-1.2, 1.4, 14.85, 0.11], [0.9, 1.25, 14.75, 0.11], [1.95, 0.85, 13.7, 0.11]], BLACK, 6)); // drinking hose
  }
}

// ---------------------------------------------------------------- head ----
/** A high-cut combat helmet in a cloth cover: the rim is higher over the ears than at the back. */
export function helmet(b, c, team) {
  const m = b.lite ? 10 : 20;
  const rim = (a) => { const f = Math.cos(a); return f > 0 ? 16.82 + 0.02 * f : 16.82 + 0.55 * f + 0.28 * Math.sin(a) ** 2 * (f > -0.5 ? 1 : 0); };
  const ring = (z, sx, sy, dx = 0) => Array.from({ length: m }, (_, i) => { const a = ((i + 0.5) / m) * 6.283185; return [0.18 + dx + Math.cos(a) * sx, Math.sin(a) * sy, typeof z === 'function' ? z(a) : z]; });
  b.rings([ring(rim, 1.66, 1.46), ring(17.12, 1.68, 1.48), ring(17.62, 1.52, 1.34), ring(18.0, 1.17, 1.05, -0.04), ring(18.22, 0.62, 0.56, -0.07)], c, 70);
  // the team marking: a band round the back of the helmet and a patch on top
  b.rings([ring(17.02, 1.735, 1.535), ring(17.34, 1.69, 1.49)].map((r) => r.filter((p) => p[0] < -0.35).sort((p, q) => p[1] - q[1])), team, 60);
  b.hull([[-0.75, -0.5, 18.07], [-0.75, 0.5, 18.07], [0.15, -0.45, 18.25], [0.15, 0.45, 18.25], [-0.75, -0.5, 18.2], [-0.75, 0.5, 18.2], [0.15, -0.45, 18.31], [0.15, 0.45, 18.31]], team, 25);
  for (const s of [-1, 1]) b.strap([[1.05, s * 1.34, 17.02], [0.2, s * 1.52, 16.98], [-0.85, s * 1.36, 16.82]], 0.26, 0.12, DARK, [0, 0, 1]); // side rails
  b.box(1.82, 0, 17.02, 0.2, 0.62, 0.55, DARK, 0.06); // mount for the night sight
  b.fine(() => {
    b.box(-1.55, 0, 16.55, 0.5, 1.15, 0.62, DARK, 0.18); // battery pack at the back
    b.tube([[-1.45, 0.3, 17.2, 0.07], [-0.5, 0.75, 18.15, 0.07], [1.5, 0.25, 17.75, 0.07]], BLACK, 5);
  });
}
/** A flipped-up monocular on the mount. */
export function monocular(b) {
  b.box(1.9, 0, 17.55, 0.3, 0.34, 0.45, BLACK, 0.06);
  b.tube([[1.55, -0.05, 18.15, 0.34], [2.35, -0.05, 18.38, 0.34]], DARK, 12, 40);
  b.tube([[2.35, -0.05, 18.38, 0.4], [2.62, -0.05, 18.46, 0.4]], BLACK, 12, 40);
  b.fine(() => b.tube([[2.62, -0.05, 18.46, 0.28], [2.65, -0.05, 18.47, 0.28]], '#3f7a52', 12, 40));
}
/** Ear cups of a headset with the microphone on its arm. */
export function headset(b, c, over) {
  for (const s of [-1, 1]) {
    b.tube([[0.05, s * 1.0, 16.22, 0.52, 0.42], [0.05, s * 1.38, 16.22, 0.6, 0.48], [0.05, s * 1.56, 16.22, 0.36, 0.3]], c, 12, 45);
    b.fine(() => b.box(0.05, s * 1.62, 16.0, 0.3, 0.1, 0.45, DARK, 0.04));
    if (over) b.strap([[0.05, s * 1.2, 16.6], [0.05, s * 1.18, 17.3], [0.1, s * 0.7, 17.95], [0.1, 0, 18.1]], 0.3, 0.12, c, [1, 0, 0]);
  }
  b.tube([[0.2, -1.35, 15.95, 0.07], [1.35, -0.95, 15.55, 0.07], [1.85, -0.4, 15.5, 0.07]], BLACK, 5);
  b.box(1.88, -0.3, 15.38, 0.24, 0.38, 0.26, BLACK, 0.08);
}

/** The bare head: skull, nose, ears, mouth, eyes, beard, hair. hair = false under a hood or a full mask. */
export function face(b, R, hair = true) {
  const sk = R.skin;
  b.body(0.3, 0, [[15.02, 0.95, 1.1, 0.34], [15.22, 1.4, 1.62, 0.22], [15.55, 1.78, 2.05, 0.1], [16.1, 2.0, 2.3], [16.6, 2.04, 2.36], [17.15, 1.9, 2.22, -0.04], [17.55, 1.5, 1.78, -0.08], [17.76, 0.8, 0.95, -0.08]], sk, 0.9, 16);
  b.hull([[1.42, -0.2, 15.93], [1.42, 0.2, 15.93], [1.4, -0.11, 16.55], [1.4, 0.11, 16.55], [1.74, -0.15, 16.0], [1.74, 0.15, 16.0], [1.68, 0, 16.12]], sk, 40); // nose
  for (const s of [-1, 1]) b.hull([[0.36, s * 0.98, 15.92], [0.36, s * 0.98, 16.5], [-0.06, s * 1.0, 16.02], [-0.02, s * 1.0, 16.46], [0.1, s * 1.18, 16.08], [0.1, s * 1.18, 16.42]], sk, 40); // ears
  b.box(1.4, 0, 15.6, 0.14, 0.66, 0.13, LIP, 0.04);
  b.fine(() => {
    for (const s of [-1, 1]) {
      b.box(1.41, s * 0.45, 16.27, 0.1, 0.34, 0.17, '#e4ddd2', 0.03); b.box(1.47, s * 0.45, 16.28, 0.05, 0.15, 0.15, HAIR, 0.02); // eyes
      b.box(1.42, s * 0.45, 16.52, 0.14, 0.52, 0.1, R.hair || HAIR, 0.02); // brows
    }
  });
  if (R.beard) b.body(0.34, 0, [[14.92, 0.9, 1.05, 0.42], [15.18, 1.55, 1.75, 0.24], [15.55, 1.86, 2.1, 0.1], [15.82, 1.7, 1.7, -0.18]], R.hair || HAIR, 0.9);
  if (hair) b.body(-0.35, 0, [[15.85, 1.5, 1.1, 0.05], [16.5, 2.12, 1.55], [17.2, 1.96, 1.55, 0.05]], R.hair || HAIR, 0.9); // hair at the back and sides
}
export function tfHead(b, role, sh) {
  const R = ROLES[role], team = sh.C;
  if (R.head) return R.head(b, sh, R);
  face(b, R, !!R.helm);
  if (role === 'snp') { // cap, headset, dark glasses, a gaiter up to the nose
    b.body(0.24, 0, [[16.95, 2.3, 2.66, -0.02], [17.55, 2.18, 2.45, -0.1], [18.05, 1.5, 1.66, -0.2], [18.18, 0.7, 0.8, -0.22]], R.cloth, 0.95, 16);
    b.hull([[1.35, -0.9, 16.98], [1.35, 0.9, 16.98], [2.45, -0.55, 16.88], [2.45, 0.55, 16.88], [1.35, -0.9, 17.14], [1.35, 0.9, 17.14], [2.45, -0.55, 17.0], [2.45, 0.55, 17.0]], R.cloth, 30); // peak
    b.box(1.45, 0, 17.3, 0.12, 0.95, 0.55, team, 0.05); // the marking on the front of the cap
    b.box(-1.12, 0, 17.05, 0.14, 1.05, 0.42, team, 0.05); // and at the back
    b.body(0.32, 0, [[14.75, 1.85, 2.1, 0.1], [15.4, 1.98, 2.28, 0.12], [15.98, 2.14, 2.46]], RANGER, 0.9, 14); // face gaiter
    headset(b, OD, true);
    for (const s of [-1, 1]) { b.box(1.52, s * 0.45, 16.14, 0.14, 0.78, 0.38, LENS, 0.12); b.strap([[1.5, s * 0.85, 16.42], [0.7, s * 1.1, 16.45], [0.1, s * 1.14, 16.4]], 0.12, 0.08, BLACK, [0, 0, 1]); }
    b.box(1.58, 0, 16.42, 0.08, 0.2, 0.1, BLACK, 0.02);
    return;
  }
  helmet(b, R.helm, team);
  b.fine(() => { for (const s of [-1, 1]) b.strap([[0.75, s * 1.02, 16.75], [0.95, s * 0.9, 15.6], [1.3, s * 0.4, 15.02]], 0.16, 0.08, DARK, [1, 0, 0]); b.box(1.42, 0, 14.92, 0.3, 0.6, 0.16, DARK, 0.04); }); // chin strap
  headset(b, role === 'gl' ? DARK : OD, false);
  if (role === 'gl') { // goggles pulled down over the eyes, a scarf over mouth and throat
    b.body(1.12, 0, [[16.02, 1.95, 0.85], [16.62, 2.0, 0.9]], DARK, 0.6);
    b.box(1.62, 0, 16.1, 0.14, 1.6, 0.44, LENS, 0.14);
    b.strap([[0.8, -1.2, 16.34], [-0.4, -1.5, 16.42], [-1.45, 0, 16.55], [-0.4, 1.5, 16.42], [0.8, 1.2, 16.34]], 0.3, 0.08, BLACK, [0, 0, 1]);
    b.body(0.2, 0, [[14.35, 2.7, 2.9], [14.85, 2.4, 2.75, 0.12], [15.3, 2.05, 2.35, 0.16], [15.72, 2.08, 2.5, 0.06]], SCARF, 0.9, 14);
    b.fine(() => b.hull([[1.5, -0.55, 14.55], [1.5, 0.55, 14.55], [1.75, 0, 13.5], [1.65, -0.3, 14.1], [1.65, 0.3, 14.1], [1.35, 0, 14.5]], '#8c7c5a', 25)); // its tip hanging on the chest
  } else { // clear shooting glasses
    for (const s of [-1, 1]) b.box(1.53, s * 0.45, 16.12, 0.1, 0.76, 0.42, GLASS, 0.14);
    b.box(1.56, 0, 16.4, 0.08, 0.22, 0.09, BLACK, 0.02);
    b.fine(() => { for (const s of [-1, 1]) b.strap([[1.5, s * 0.84, 16.42], [0.7, s * 1.12, 16.46], [0.1, s * 1.14, 16.4]], 0.1, 0.07, BLACK, [0, 0, 1]); });
    monocular(b);
  }
}

// ---------------------------------------------------------------- arms ----
export function tfUpperArm(b, role, side, sh) {
  const R = ROLES[role], y = side * SHY;
  b.body(0, y, [[10.55, 1.42, 1.5], [11.4, 1.6, 1.75], [12.6, 1.82, 2.0], [13.55, 2.08, 2.22, 0, side * 0.06], [14.3, 2.0, 2.15], [14.75, 1.4, 1.55, 0, -side * 0.22], [14.95, 0.6, 0.7, 0, -side * 0.45]], R.cloth, 0.92, 12);
  // the team marking: a velcro patch on the outer side of the shoulder
  const oy = (d) => y + side * d;
  if (R.armband) b.body(0, y, [[11.7, 1.76, 1.92], [12.55, 1.92, 2.1]], sh.C, 0.92, 12); // a cloth band round the sleeve
  if (R.plates) { // a cap of armour on the shoulder
    const h = R.plates === 'heavy' ? 1.4 : 1;
    b.hull([[14.0, 1.12 * h, 1.05 * h], [14.75, 1.02 * h, 0.95 * h], [15.15 + 0.2 * (h - 1), 0.45, 0.5]].flatMap(([z, o, x]) => [[x, oy(o), z], [-x, oy(o), z], [x, oy(-0.35), z + 0.12], [-x, oy(-0.35), z + 0.12]]), R.gear, 35);
    b.fine(() => { for (const x of [-0.6, 0.6]) b.box(x, oy(1.08 * h), 14.15, 0.2, 0.12, 0.2, R.gearD, 0.03); });
  }
  if (R.civil) return;
  b.hull([[-0.55, oy(0.95), 13.05], [0.55, oy(0.95), 13.05], [-0.55, oy(1.09), 13.6], [0.55, oy(1.09), 13.6], [-0.48, oy(1.04), 14.3], [0.48, oy(1.04), 14.3], [-0.5, oy(0.8), 13.05], [0.5, oy(0.8), 13.05], [-0.45, oy(0.8), 14.3], [0.45, oy(0.8), 14.3]], sh.C, 20);
  b.fine(() => {
    b.box(0.95, oy(0.35), 11.7, 0.16, 0.95, 1.0, R.cloth, 0.06); // sleeve pocket
    b.tube([[0, oy(0.02), 11.25, 0.86, 0.94], [0, oy(0.02), 11.45, 0.88, 0.96]], R.gearD, 12, 40);
  });
}

/** A hand in a glove: palm, four fingers curled towards the body, the thumb. */
function hand(b, role, side, bare) {
  const R = ROLES[role], y = side * SHY, in_ = -side, g = R.glove, tip = bare ? R.skin : g;
  b.tube([[0, y, 8.45, 0.52, 0.58], [0.02, y, 8.05, 0.55, 0.62]], R.cuff || g, 10, 40); // cuff
  b.hull([[-0.55, y - 0.32, 8.1], [0.55, y - 0.32, 8.1], [-0.6, y + 0.36, 8.1], [0.6, y + 0.36, 8.1], [-0.6, y - 0.3, 7.35], [0.62, y - 0.3, 7.35], [-0.62, y + 0.36, 7.35], [0.62, y + 0.36, 7.35]], g, 45); // palm
  const n = b.lite ? 2 : 4;
  for (let i = 0; i < n; i++) {
    const x = n === 4 ? -0.45 + i * 0.31 : -0.3 + i * 0.62, r = n === 4 ? 0.15 : 0.3;
    b.tube([[x, y, 7.42, r], [x, y + in_ * 0.12, 6.88, r], [x, y + in_ * 0.55, 6.78, r * 0.95], [x, y + in_ * 0.8, 7.15, r * 0.85]], tip, 6);
  }
  b.tube([[0.45, y + in_ * 0.1, 8.0, 0.24], [0.74, y + in_ * 0.34, 7.6, 0.2], [0.72, y + in_ * 0.6, 7.25, 0.16]], tip, 6); // thumb
  if (R.glove !== R.skin) b.fine(() => b.box(0, y - in_ * 0.36, 7.45, 0.95, 0.16, 0.34, BLACK, 0.05)); // knuckle guard
}

export function tfForearm(b, role, side) {
  const R = ROLES[role], y = side * SHY, elb = SHZ - LA, bare = !!R.bare;
  b.body(0, y, [[elb + 0.55, 1.35, 1.45, -0.05], [elb, 1.56, 1.7, -0.08], [elb - 0.55, 1.5, 1.62, -0.03]], R.cloth, 0.95, 12); // elbow
  if (bare) { // rolled sleeve, a bare tattooed forearm
    b.body(0, y, [[10.45, 1.5, 1.62], [10.15, 1.62, 1.74], [9.85, 1.42, 1.52]], R.cloth, 0.95, 12);
    b.body(0, y, [[9.95, 1.34, 1.44], [9.2, 1.2, 1.28], [8.45, 0.92, 0.98], [8.1, 0.95, 1.0]], TATTOOED, 0.95, 12);
  } else {
    b.body(0, y, [[10.45, 1.46, 1.56], [9.8, 1.38, 1.46], [8.7, 1.1, 1.16], [8.3, 1.18, 1.24]], R.cloth, 0.95, 12);
    b.tube([[0, y, 8.42, 0.6, 0.63], [0, y, 8.72, 0.6, 0.63]], R.gearD, 12, 40); // cuff
  }
  if (side < 0) { b.fine(() => b.box(0, y + side * 0.62, 8.75, 0.55, 0.2, 0.55, BLACK, 0.06)); } // watch on the left wrist
  if (R.elbow) b.hull([[-0.95, y - 0.55, 10.35], [-0.95, y + 0.55, 10.35], [-0.95, y - 0.55, 11.3], [-0.95, y + 0.55, 11.3], [-0.6, y - 0.75, 10.2], [-0.6, y + 0.75, 10.2], [-0.6, y - 0.75, 11.45], [-0.6, y + 0.75, 11.45]], R.gearD, 30); // elbow pad
  hand(b, role, side, bare);
}

// ---------------------------------------------------------------- weapons ----
// In the frame of TF_HOLD: x forward, y 1.3 = the middle of the weapon, the bore at z 6.9. A man holds it scaled by ws.
export const Y = 1.3;
/** A round bar along the weapon. */
export const bar = (b, x0, x1, z, r, c, y = Y, n = 10) => b.tube([[x0, y, z, r], [x1, y, z, r]], c, n, 40);
/** A side profile pulled out sideways. */
export const slab = (b, pts, w, c, y = Y) => b.hull(pts.flatMap(([x, z]) => [[x, y - w / 2, z], [x, y + w / 2, z]]), c, 20);
/** Teeth of an accessory rail. */
export const rail = (b, x0, x1, z) => { b.box((x0 + x1) / 2, Y, z, x1 - x0, 0.7, 0.18, BLACK, 0.02); b.fine(() => { for (let x = x0 + 0.2; x < x1; x += 0.55) b.box(x, Y, z + 0.18, 0.28, 0.82, 0.16, BLACK, 0.02); }); };

/** Carbine of the assault trooper: rail, holographic sight, laser box, light, fore grip, suppressor. */
function carbineTF(b) {
  slab(b, [[1.6, 6.15], [1.9, 7.35], [8.4, 7.35], [8.4, 6.15]], 1.1, GUN); // upper receiver
  slab(b, [[1.9, 5.45], [1.8, 6.2], [8.2, 6.2], [8.0, 5.35], [6.2, 5.35], [5.9, 5.7]], 0.95, DARK); // lower
  slab(b, [[-2.0, 4.75], [-2.0, 7.05], [-0.4, 7.15], [1.0, 6.9], [1.0, 6.25], [-0.3, 5.1]], 0.95, FDE); // collapsible stock
  b.box(-2.15, Y, 4.7, 0.4, 1.15, 2.4, BLACK, 0.12);
  bar(b, -0.2, 1.8, 6.6, 0.36, BLACK);
  slab(b, [[2.9, 5.6], [4.15, 5.6], [3.6, 3.55], [2.45, 3.55]], 0.8, FDE_D); // pistol grip
  b.tube([[4.2, Y, 5.45, 0.09], [5.0, Y, 4.75, 0.09], [5.9, Y, 5.3, 0.09]], BLACK, 6); // trigger guard
  slab(b, [[6.0, 5.55], [8.0, 5.55], [8.55, 3.6], [9.05, 2.35], [7.35, 2.1], [6.75, 3.7]], 0.7, FDE); // magazine
  b.fine(() => { for (const x of [6.6, 7.3]) b.tube([[x, Y + 0.38, 5.3, 0.07], [x + 0.55, Y + 0.38, 2.6, 0.07]], FDE_D, 5); b.tube([[4.6, Y, 5.45, 0.07], [4.5, Y, 4.95, 0.06]], BLACK, 5); });
  b.hull([8.4, 14.6].flatMap((x) => [[x, Y - 0.42, 6.15], [x, Y + 0.42, 6.15], [x, Y - 0.62, 6.5], [x, Y + 0.62, 6.5], [x, Y - 0.62, 7.15], [x, Y + 0.62, 7.15], [x, Y - 0.38, 7.42], [x, Y + 0.38, 7.42]]), FDE, 20); // handguard
  b.fine(() => { for (let x = 9.4; x < 14.3; x += 1.15) for (const s of [-1, 1]) b.box(x, Y + s * 0.62, 6.65, 0.7, 0.08, 0.34, BLACK, 0.02); });
  rail(b, 1.9, 14.6, 7.38);
  bar(b, 14.6, 17.2, 6.9, 0.3, BLACK);
  bar(b, 16.9, 21.6, 6.9, 0.62, DARK, Y, 12); // suppressor
  b.fine(() => { for (const x of [17.2, 21.2]) bar(b, x, x + 0.25, 6.9, 0.66, BLACK, Y, 12); });
  // holographic sight
  b.box(5.2, Y, 7.7, 1.9, 0.95, 0.4, BLACK, 0.08);
  for (const s of [-1, 1]) b.box(5.6, Y + s * 0.42, 8.1, 0.9, 0.14, 0.85, BLACK, 0.04);
  b.box(5.6, Y, 8.9, 0.95, 1.0, 0.16, BLACK, 0.04);
  b.box(5.95, Y, 8.12, 0.08, 0.72, 0.75, '#2c5866', 0.02);
  b.box(12.6, Y, 7.72, 2.1, 0.85, 0.75, FDE_D, 0.14); // laser box
  b.box(13.75, Y - 0.2, 7.92, 0.14, 0.24, 0.24, GLASS, 0.03);
  bar(b, 11.8, 13.9, 6.75, 0.34, BLACK, Y + 0.95); bar(b, 13.9, 14.3, 6.75, 0.42, DARK, Y + 0.95); // weapon light
  b.fine(() => { b.box(14.32, Y + 0.95, 6.55, 0.06, 0.4, 0.4, '#d9e6e8', 0.02); b.box(2.6, Y, 7.72, 0.5, 0.5, 0.65, BLACK, 0.08); });
  slab(b, [[9.9, 6.15], [10.95, 6.15], [10.75, 3.9], [10.0, 3.9]], 0.75, BLACK); // vertical fore grip
  b.fine(() => b.tube([[-1.5, Y - 0.55, 5.6, 0.12], [3.0, Y - 0.85, 3.6, 0.12], [9.0, Y - 0.8, 3.7, 0.12], [13.6, Y - 0.6, 6.0, 0.12]], COYOTE_D, 6)); // sling
}

/** Revolver grenade launcher: folding stock, the drum (a part of its own, see tfDrum), short fat barrel, optic. */
function launcherTF(b) {
  slab(b, [[2.2, 5.5], [2.2, 7.3], [4.6, 7.5], [4.9, 5.5]], 1.1, GUN); // frame behind the drum
  slab(b, [[4.6, 8.0], [4.6, 8.45], [10.6, 8.45], [10.6, 7.9]], 0.75, GUN); // the bridge over it
  slab(b, [[9.6, 5.6], [9.6, 8.3], [10.7, 8.3], [10.7, 5.6]], 1.25, GUN);
  for (const z of [7.1, 5.6]) bar(b, -2.2, 2.3, z, 0.2, DARK); // skeleton stock
  b.box(-2.45, Y, 4.9, 0.55, 1.15, 2.7, BLACK, 0.16);
  slab(b, [[2.7, 5.5], [3.95, 5.5], [3.4, 3.45], [2.25, 3.45]], 0.8, BLACK);
  b.tube([[4.0, Y, 5.45, 0.09], [4.75, Y, 4.8, 0.09], [5.3, Y, 5.55, 0.09]], BLACK, 6);
  bar(b, 10.7, 17.4, 6.9, 0.92, DARK, Y, 14);
  bar(b, 17.4, 18.0, 6.9, 1.05, BLACK, Y, 14);
  b.fine(() => { bar(b, 18.0, 18.06, 6.9, 0.7, '#050505', Y, 14); for (const x of [12.0, 14.0]) bar(b, x, x + 0.3, 6.9, 0.99, GUN, Y, 14); });
  b.box(13.2, Y, 5.5, 4.6, 0.75, 0.55, FDE, 0.1); // rail under the barrel
  slab(b, [[10.1, 5.6], [11.15, 5.6], [10.95, 3.7], [10.2, 3.7]], 0.75, FDE_D); // fore grip
  rail(b, 4.8, 10.4, 8.45);
  b.box(6.6, Y, 8.8, 1.4, 0.9, 0.35, BLACK, 0.06); // reflex optic
  for (const s of [-1, 1]) b.box(7.0, Y + s * 0.4, 9.15, 0.4, 0.12, 0.85, BLACK, 0.03);
  b.box(7.0, Y, 9.95, 0.45, 0.92, 0.12, BLACK, 0.03); b.box(7.05, Y, 9.2, 0.07, 0.68, 0.74, '#6a3320', 0.02);
  b.box(12.0, Y + 0.95, 7.3, 0.9, 0.5, 0.9, FDE_D, 0.12); // side sight
}
/** The drum of the launcher, drawn round its own axle: x 7.15, the bore height 6.6. */
export const DRUM_AT = [7.15, Y, 6.55];
export function tfDrum(b) {
  bar(b, 5.0, 9.45, 6.55, 1.25, GUN, Y, 12);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.283185, y = Y + Math.cos(a) * 1.18, z = 6.55 + Math.sin(a) * 1.18;
    bar(b, 4.95, 9.55, z, 0.62, FDE_D, y, 10);
    bar(b, 9.55, 9.7, z, 0.42, '#0b0b0b', y, 8);
    b.fine(() => bar(b, 4.8, 4.95, z, 0.45, BRASS, y, 8));
  }
  bar(b, 4.7, 9.9, 6.55, 0.3, BLACK, Y, 8);
}

/** Precision rifle in a tan chassis: cheek rest, big scope with turrets, fluted barrel, suppressor, folded bipod. */
function sniperTF(b) {
  slab(b, [[1.9, 5.9], [1.9, 7.15], [9.4, 7.15], [9.4, 5.9]], 1.15, FDE); // action
  slab(b, [[9.4, 6.0], [9.4, 7.1], [14.6, 7.05], [14.2, 6.15]], 1.25, FDE); // fore end
  slab(b, [[-3.4, 4.5], [-3.4, 7.25], [-1.6, 7.35], [-1.1, 6.6], [1.9, 6.9], [1.9, 5.9], [0.2, 5.6], [-1.4, 4.5]], 0.9, FDE); // stock with a hole
  b.box(-0.2, Y, 7.2, 2.6, 1.1, 0.65, FDE_D, 0.22); // cheek rest
  b.box(-3.55, Y, 4.4, 0.45, 1.15, 2.95, BLACK, 0.14);
  slab(b, [[2.2, 5.9], [3.45, 5.9], [2.9, 3.6], [1.75, 3.6]], 0.8, BLACK); // grip
  b.tube([[3.5, Y, 5.85, 0.09], [4.3, Y, 5.1, 0.09], [5.2, Y, 5.75, 0.09]], BLACK, 6);
  slab(b, [[5.4, 5.9], [8.0, 5.9], [8.1, 4.1], [5.6, 4.1]], 0.75, DARK); // box magazine
  bar(b, 14.4, 24.2, 6.75, 0.36, GUN);
  b.fine(() => { for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283185; b.tube([[15.2, Y + Math.cos(a) * 0.36, 6.75 + Math.sin(a) * 0.36, 0.06], [22.8, Y + Math.cos(a) * 0.36, 6.75 + Math.sin(a) * 0.36, 0.06]], BLACK, 5); } });
  bar(b, 23.6, 29.0, 6.75, 0.68, FDE_D, Y, 12); // suppressor
  b.fine(() => { for (const x of [24.0, 28.5]) bar(b, x, x + 0.25, 6.75, 0.72, BLACK, Y, 12); });
  rail(b, 2.4, 13.6, 7.12);
  // scope
  for (const x of [4.2, 9.0]) b.box(x, Y, 7.45, 0.6, 0.85, 0.85, BLACK, 0.1);
  bar(b, 3.0, 11.0, 8.75, 0.55, BLACK, Y, 12);
  b.tube([[10.6, Y, 8.75, 0.55], [11.8, Y, 8.75, 0.92], [13.6, Y, 8.75, 0.92]], BLACK, 12, 40); // objective and its hood
  b.tube([[1.4, Y, 8.75, 0.76], [2.6, Y, 8.75, 0.72], [3.3, Y, 8.75, 0.55]], BLACK, 12, 40); // eyepiece
  b.tube([[6.4, Y, 9.2, 0.42], [6.4, Y, 9.85, 0.42]], DARK, 10, 40); b.tube([[6.4, Y + 0.45, 8.75, 0.4], [6.4, Y + 1.05, 8.75, 0.4]], DARK, 10, 40); // turrets
  b.fine(() => { bar(b, 13.6, 13.66, 8.75, 0.72, '#33566a', Y, 12); b.tube([[7.6, Y + 0.6, 6.6, 0.14], [7.6, Y + 1.45, 6.3, 0.14]], STEEL, 8); b.tube([[7.6, Y + 1.45, 6.3, 0.28], [7.6, Y + 1.7, 6.22, 0.28]], BLACK, 8); }); // lens and bolt knob
  b.box(13.7, Y, 5.55, 0.8, 0.9, 0.55, BLACK, 0.1); // bipod, folded forward under the barrel
  for (const s of [-1, 1]) { b.tube([[13.8, Y + s * 0.42, 5.7, 0.17], [19.4, Y + s * 0.55, 5.85, 0.14]], BLACK, 6); b.box(19.7, Y + s * 0.55, 5.65, 0.6, 0.34, 0.4, DARK, 0.08); }
  b.fine(() => { for (const [x, c] of [[10.4, NET.camo[0]], [11.9, NET.camo[2]], [16.5, NET.camo[1]], [20.2, NET.camo[3]]]) b.tube([[x, Y, 6.7, 0.8], [x + 0.9, Y, 6.7, 0.66]], c, 7, 30); }); // cloth wrapped round it
}

/** Javelin: the launch tube with its fat protective ends on the shoulder, the command launch unit with sight and grips below. */
function javelinTF(b) {
  const y = 2.4, z = 8.7;
  bar(b, -6.0, 12.6, z, 1.5, OD, y, 16);
  for (const [x0, x1] of [[-7.1, -5.3], [11.8, 13.8]]) { b.tube([[x0, y, z, 1.72], [x0 + 0.35, y, z, 2.2], [x1 - 0.35, y, z, 2.2], [x1, y, z, 1.72]], '#3d4230', 8, 25); }
  b.fine(() => {
    bar(b, 9.0, 9.45, z, 1.54, '#c9a227', y, 16); bar(b, -3.0, -2.7, z, 1.54, '#c9a227', y, 16); // warning bands
    for (const x of [-4.2, -1.4, 7.4, 10.6]) bar(b, x, x + 0.22, z, 1.56, RANGER_D, y, 16);
    b.box(1.2, y + 1.5, 8.6, 2.6, 0.08, 0.6, '#cfc9ae', 0.01); // stencilled label
    b.strap([[-4.6, y + 1.5, 9.4], [-1.0, y + 1.9, 10.0], [4.0, y + 1.9, 10.0], [9.6, y + 1.5, 9.4]], 0.35, 0.12, BLACK, [0, 0, 1]);
  });
  b.box(4.3, y, 5.3, 4.8, 2.6, 2.2, TAN_D, 0.45); // command launch unit
  b.box(4.3, y, 7.2, 3.4, 1.4, 0.5, DARK, 0.12); // its cradle
  b.box(7.3, y, 5.8, 1.6, 2.2, 1.6, TANB, 0.3); // sight housing
  bar(b, 8.1, 8.55, 6.6, 0.72, BLACK, y, 12); bar(b, 8.55, 8.6, 6.6, 0.55, '#3a2b52', y, 12);
  bar(b, 0.6, 1.9, 6.6, 0.55, BLACK, y, 10); bar(b, 0.2, 0.6, 6.6, 0.72, DARK, y, 10); // eyepiece
  for (const s of [-1, 1]) slab(b, [[2.0, 5.6], [3.2, 5.6], [2.75, 3.6], [1.75, 3.6]], 0.6, BLACK, y + s * 1.25); // the two grips
  b.box(5.6, y - 1.6, 5.9, 1.2, 0.7, 1.2, DARK, 0.2); // battery
}

export const TF_GUNS = { ak: carbineTF, gl: launcherTF, snp: sniperTF, jav: javelinTF };
/** Parts of a weapon that move on their own, by role: what to draw and round which point. */
export const TF_EXTRA = { gl: { draw: tfDrum, at: DRUM_AT } };
/** Tools carried on the back that a man takes into his hands now and then (the digger's spade). */
export const TF_BACK = {};
export { h3, BLACK, DARK, GUN, STEEL, GLASS, BRASS, SKIN, SKIN_D, SKIN_L, HAIR, LIP, SOLE, HIPY, SHY, SHZ, LA };
