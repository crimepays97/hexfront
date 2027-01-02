// map-view3d.js - a map of the editor in the picture: sand, water with banks, bridges, roads, houses, buildings and scenery, the grid and the marks of the tools.
// It is a `scene` for the room mode of render3d.js (R.room({ scene })): attach(ctx) hangs it into the picture, frame(st, now) runs once a picture, detach() takes it out. render3d.js knows nothing else about it.
import { leafDepth } from './leafage.js';
import * as THREE from 'three';
import { Q } from './sim.js';
import { WS, f2w } from './models3d.js';
import { makeWorldKit, rng } from './world-kit.js';
import { WIND, tickWind } from './world-plants.js';
import { DETAIL, detailize, sandTile, DESERT } from './desert3d.js';
import { buildSky } from './world-desert.js';
import { groundTone } from './scene-tone.js';
import { hqGround } from './hq-ground.js';
import { createGroundPaint, GROUND_ORDER } from './ground-paint.js';
import { hqReady } from './hq-tex.js';
import { hqBases } from './hq-base.js';
import { animateBases } from './base-anim.js';
import { buildCity } from './city3d.js';
import { eastParts, eastObject, eastReady, whenEast, eastTick, EAST_S } from './east-assets.js';
import { waterfall } from './waterfall.js';
import { SOFT_CRUSH } from './deco.js';
import { PERF } from './perf.js';
import { current } from './colors.js';
import { ASSETS, footOf } from './map-assets.js';
import { CELL, keyOf, cellOf, wet, houseOf, roadRuns, roadExtras, dirtTracks, waterLevel, roadPath, junctions, cutLine, itemBox } from './map-data.js';
import { inside as inBox } from './tilt.js';
import { HP, SLOPE, heightAt, heightField, slopeAt, slopeClass } from './map-height.js';
import { setRelief, getRelief, terrainH, groundHit } from './terrain.js';
import { drapeAll, drapeMemo } from './relief-drape.js';
import { joinStill, tileStill } from './far-cost.js';
import { RT } from './rt.js';
import { is2050 } from './map-theme.js';
import { tile2050 } from './world-2050.js';
import { paneMat } from './smooth-kit.js';
import { lookOf, materials, shapeOf, houseMesh, siteMesh, forgetSites, roadMesh, dirtCell, roadJoints, bridgeCell, paveCell, dressing, wholeItem, curveMesh, junctionMesh } from './map-models.js';

const DEEP = 46, LEVEL = waterLevel(false), SUB = 6, S = Q * WS; // depth of the bed, height of the water (field units), pieces of a shore cell
const smooth = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const wave = (x, y) => { const X = x / 62, Y = y / 62, i = Math.floor(X), j = Math.floor(Y), u = smooth(X - i), v = smooth(Y - j); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v - 0.5; };

const GOAL_ITEM = { square: 'statueRider', hospital: 'hospital', bazaar: 'bazaar', fuel: 'fuelStation', mast: 'radioMast', tower: 'bigMast' }; // what glows at a goal
const SOFT = 40, erf = (x) => { const t = 1 / (1 + 0.3275911 * Math.abs(x)), y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x < 0 ? -y : y; };
/** About how far (x, y) lies inside the water (negative: outside; at most 50 either way). The cells are blurred (SOFT), so straight banks stay on the grid and steps become bends; the rules go by the cells. */
function inside(water, x, y, c = Math.floor(x / CELL), r = Math.floor(y / CELL)) {
  const w = (v, at) => { const q = [-1, 0, 1, 2].map((e) => 0.5 + 0.5 * erf(((v + e) * CELL - at) / (SOFT * 1.41421))); return [q[0], q[1] - q[0], q[2] - q[1], q[3] - q[2], 1 - q[3]]; }, wx = w(c, x), wy = w(r, y); let sum = 0;
  for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if (c + i >= 2 && r + j >= 2 && keyOf(c + i - 2, r + j - 2) in water) sum += wx[i] * wy[j]; // two cells each way: what neighbouring cells work out for the edge they share is the same
  return (sum - 0.5) * SOFT * 2.5066;
}
/** Height of the ground (field units, 0 or below). */
export const bedAt = (water, x, y, c, r) => { const d = inside(water, x, y, c, r); return d <= -8 ? 0 : -DEEP * smooth((d + 8 * wave(x, y) * smooth((d + 8) / 16)) / 44); };

function waterMaterial() {
  const m = new THREE.MeshPhongMaterial({ color: 0xffffff, specular: 0x8d8166, shininess: 120, transparent: true, depthWrite: false });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uWT = WIND.t;
    sh.vertexShader = 'attribute float aDeep; varying float vDeep; varying vec2 vWp;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vDeep = aDeep; vWp = position.xz;');
    sh.fragmentShader = `uniform float uWT; varying float vDeep; varying vec2 vWp;
      float wh(vec2 p) { return sin(p.x * 4.3 + uWT * 0.9 + sin(p.y * 2.9 + uWT * 0.4) * 1.4) * 0.3 + sin(p.y * 7.1 - uWT * 1.1 + sin(p.x * 3.7) * 1.3) * 0.2 + sin((p.x + p.y) * 13.0 + uWT * 1.9 + sin(p.x * 6.0)) * 0.12 + sin((p.x * 0.7 - p.y) * 21.0 - uWT * 2.3 + sin(p.y * 9.0)) * 0.07; }\n` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float d = clamp(vDeep / 30.0, 0.0, 1.0), w = wh(vWp);
          vec3 c = mix(vec3(0.33, 0.46, 0.38), vec3(0.055, 0.17, 0.19), smoothstep(0.0, 1.0, d)); c *= 1.0 + 0.10 * w;
          float line = smoothstep(0.55, 0.95, sin(vDeep * 0.9 - uWT * 1.3 + w * 1.6)) * smoothstep(7.0, 0.5, vDeep); // the water laps at the bank
          diffuseColor.rgb = mix(c, vec3(0.78, 0.76, 0.66), 0.45 * line); diffuseColor.a = smoothstep(0.0, 9.0, vDeep) * (0.72 + 0.22 * d) + 0.25 * line * step(0.05, vDeep); }`)
      .replace('#include <specularmap_fragment>', `#include <specularmap_fragment>
        { vec2 q = vWp * 0.55; float gust = sin(q.x * 1.3 + uWT * 0.21 + sin(q.y * 0.9) * 1.7) * sin(q.y * 1.7 - uWT * 0.17 + sin(q.x * 0.7) * 1.9); // the sun glitters in patches where the wind touches the water, and only as fine as the picture can show it
          float foot = max(fwidth(vWp.x), fwidth(vWp.y)); specularStrength *= (0.06 + 0.5 * smoothstep(0.1, 0.8, gust)) * mix(1.0, 0.16, smoothstep(0.015, 0.07, foot)); }`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float e = 0.03, h = wh(vWp), k = 1.5 * (1.0 - 0.8 * smoothstep(0.015, 0.07, max(fwidth(vWp.x), fwidth(vWp.y)))); vec3 n = normalize(vec3((h - wh(vWp + vec2(e, 0.0))) * k, 1.0, (h - wh(vWp + vec2(0.0, e))) * k)); normal = normalize((viewMatrix * vec4(n, 0.0)).xyz); }`);
  };
  m.customProgramCacheKey = () => 'map-water-2';
  return m;
}

const quadGeo = (pos, idx, extra) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); for (const [n, a, s] of extra) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); g.setIndex(idx); if (!g.attributes.normal) g.computeVertexNormals(); return g; };
/** The ground and the water of a map: large flat strips where nothing is, a fine net at the banks. In world units round the corner (0, 0) of the map. */
const nets = new Map();
const TINT = [null, [1, 0.84, 0.42], [1, 0.42, 0.36]]; // steep, cliff: how the ground is coloured when the editor shows the slopes
function landShape(map, f = null, tint = false) {
  // the one height of a cell and of the points round it (then its net is kept like a flat one), or null when the ground is uneven there
  const levelOf = (c, r) => { const v = f.z[Math.min(f.rows - 1, 2 * r) * f.cols + Math.min(f.cols - 1, 2 * c)]; for (let j = Math.max(0, 2 * r - 1); j <= Math.min(f.rows - 1, 2 * r + 3); j++) for (let i = Math.max(0, 2 * c - 1); i <= Math.min(f.cols - 1, 2 * c + 3); i++) if (f.z[j * f.cols + i] !== v) return null; return v; };
  const water = map.layers.water, cols = map.w / CELL, rows = map.h / CELL, P = [], C = [], I = [], WP = [], WD = [], WI = [], N = [];
  const shade = (z, x, y, d) => { const t = smooth(-z / 14), wetK = smooth((d + 34) / 34), b = smooth(-z / DEEP); return [1 - 0.3 * wetK - 0.32 * b, 1 - 0.33 * wetK - 0.24 * b, 1 - 0.36 * wetK - 0.12 * b * t]; };
  const net = (c, r, n) => {
    const at = P.length / 3, wa = WP.length / 3; let mask = n; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) mask = mask * 2 + (c + i >= 0 && r + j >= 0 && keyOf(c + i, r + j) in water ? 1 : 0);
    const lev = f ? levelOf(c, r) : 0, side = (c === 0 ? 1 : 0) + (r === 0 ? 2 : 0) + (c === cols - 1 ? 4 : 0) + (r === rows - 1 ? 8 : 0), key = keyOf(c, r) + ':' + mask + ':' + side + (lev ? ':' + lev : ''); let q = lev === null ? null : nets.get(key);
    if (!q) { // the net of a cell only depends on the cells round it: while painting only the new ones are made
      q = { P: [], C: [], N: [], W: [], D: [] };
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
        const x = (c + i / n) * CELL, y = (r + j / n) * CELL, edge = (x <= 0 || y <= 0 || x >= map.w || y >= map.h), flat = n === 1 || n === 2, z = n === 1 ? -DEEP : n === 2 ? 0 : bedAt(water, x, y, c, r), e = 6, h = lev ?? heightAt(f, x, y), E = HP / 2; // n 1: deep water, 2: dry ground with heights, else a bank
        const dx = (flat ? 0 : (bedAt(water, x + e, y, c, r) - z) / e) + (lev === null ? (heightAt(f, x + E, y) - heightAt(f, x - E, y)) / (2 * E) : 0), dy = (flat ? 0 : (bedAt(water, x, y + e, c, r) - z) / e) + (lev === null ? (heightAt(f, x, y + E) - heightAt(f, x, y - E)) / (2 * E) : 0), l = Math.hypot(dx, dy, 1);
        const col = n === 2 ? [1, 1, 1] : shade(z, x, y, flat ? CELL : inside(water, x, y, c, r)), t = tint && lev === null ? TINT[slopeClass(Math.max(slopeAt(f, x - 1, y - 1), slopeAt(f, x + 1, y - 1), slopeAt(f, x - 1, y + 1), slopeAt(f, x + 1, y + 1)))] : null;
        q.P.push(x * WS, ((edge ? 0 : z) + h) * WS, y * WS); q.N.push(-dx / l, 1 / l, -dy / l); q.C.push(...(t ? col.map((v, k) => v * t[k]) : col)); q.W.push(x * WS, (LEVEL + h) * WS, y * WS); q.D.push(LEVEL - z);
      }
      if (nets.size > 60000) nets.clear(); if (lev !== null) nets.set(key, q);
    }
    for (const v of q.P) P.push(v); for (const v of q.C) C.push(v); for (const v of q.N) N.push(v); const isW = q.D.some((d) => d > 0); if (isW) { for (const v of q.W) WP.push(v); for (const v of q.D) WD.push(v); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = j * (n + 1) + i; for (const [L, a, on] of [[I, at, true], [WI, wa, isW]]) if (on) L.push(a + o, a + o + n + 1, a + o + 1, a + o + 1, a + o + n + 1, a + o + n + 2); }
  };
  const flat = (c0, c1, r) => { const at = P.length / 3; for (const [x, y] of [[c0, r], [c1, r], [c0, r + 1], [c1, r + 1]]) { P.push(x * CELL * WS, 0, y * CELL * WS); C.push(1, 1, 1); N.push(0, 1, 0); } I.push(at, at + 2, at + 1, at + 1, at + 2, at + 3); };
  for (let r = 0; r < rows; r++) {
    let from = -1;
    for (let c = 0; c <= cols; c++) {
      let near = 0, all = 1; if (c < cols) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const w = c + i >= 0 && r + j >= 0 && c + i < cols && r + j < rows && keyOf(c + i, r + j) in water; if (w) near = 1; else all = 0; }
      if (c < cols && !near && (!f || levelOf(c, r) === 0)) { if (from < 0) from = c; continue; }
      if (from >= 0) { flat(from, c, r); from = -1; }
      if (c < cols) net(c, r, !near ? 2 : all ? 1 : SUB);
    }
  }
  const uv = (a) => { const o = []; for (let i = 0; i < a.length; i += 3) o.push(a[i] / 16, a[i + 2] / 16); return o; };
  return { land: quadGeo(P, I, [['color', C, 3], ['normal', N, 3], ['uv', uv(P), 2]]), water: WI.length ? quadGeo(WP, WI, [['aDeep', WD, 1]]) : null };
}
/** The desert round a map with heights: from the height of the rim down to the plain over F field units, so that no hill ends in the air. */
function skirtShape(map, f, F) {
  const P = [], I = [], at = (x, y, z) => { P.push(x * WS, z * WS, y * WS); return P.length / 3 - 1; };
  const quad = (a, b, c, d) => { // a, b on the rim, c, d outside: two triangles that face up
    const ux = P[b * 3] - P[a * 3], uz = P[b * 3 + 2] - P[a * 3 + 2], vx = P[c * 3] - P[a * 3], vz = P[c * 3 + 2] - P[a * 3 + 2];
    if (uz * vx - ux * vz > 0) I.push(a, b, c, b, d, c); else I.push(a, c, b, b, c, d);
  };
  for (const [x0, y0, x1, y1, nx, ny] of [[0, 0, map.w, 0, 0, -1], [0, map.h, map.w, map.h, 0, 1], [0, 0, 0, map.h, -1, 0], [map.w, 0, map.w, map.h, 1, 0]]) {
    const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / HP); let pa = -1, pc = -1;
    for (let k = 0; k <= n; k++) { const x = x0 + ((x1 - x0) * k) / n, y = y0 + ((y1 - y0) * k) / n, a = at(x, y, heightAt(f, x, y)), c = at(x + nx * F, y + ny * F, 0); if (k) quad(pa, a, pc, c); pa = a; pc = c; }
  }
  for (const [x, y, sx, sy] of [[0, 0, -1, -1], [map.w, 0, 1, -1], [0, map.h, -1, 1], [map.w, map.h, 1, 1]]) quad(at(x, y, heightAt(f, x, y)), at(x + sx * F, y, 0), at(x, y + sy * F, 0), at(x + sx * F, y + sy * F, 0));
  const uv = []; for (let i = 0; i < P.length; i += 3) uv.push(P[i] / 16, P[i + 2] / 16);
  return quadGeo(P, I, [['uv', uv, 2]]);
}
/** The cells of all bridges with their direction and their open sides. A bridge leads the way in which it meets more land. */
export function bridgeCells(map) {
  const B = map.layers.bridge, seen = new Set(), out = [], land = (k) => !(k in B) && !(k in map.layers.water);
  for (const start of Object.keys(B).map(Number)) {
    if (seen.has(start)) continue;
    const group = [], todo = [start]; seen.add(start); let ends = [0, 0], c0 = 1e9, c1 = -1, r0 = 1e9, r1 = -1;
    while (todo.length) { const k = todo.pop(), [c, r] = cellOf(k); group.push(k); c0 = Math.min(c0, c); c1 = Math.max(c1, c); r0 = Math.min(r0, r); r1 = Math.max(r1, r); for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (c + dc < 0 || r + dr < 0) continue; const q = keyOf(c + dc, r + dr); if (q in B) { if (!seen.has(q)) { seen.add(q); todo.push(q); } } else if (land(q)) ends[dr ? 1 : 0]++; } }
    const v = ends[0] === ends[1] ? (r1 - r0 > c1 - c0 ? 1 : 0) : ends[1] > ends[0] ? 1 : 0;
    for (const k of group) { const [c, r] = cellOf(k), no = (dc, dr) => c + dc < 0 || r + dr < 0 || !(keyOf(c + dc, r + dr) in B); out.push({ kind: B[k], c, r, v, open: v ? [no(0, -1), no(0, 1), no(1, 0), no(-1, 0)] : [no(-1, 0), no(1, 0), no(0, -1), no(0, 1)] }); }
  }
  return out;
}

/** The scene of one editor page. `map` is read when told so: sync('land' | 'items' | 'all'). */
export function createMapScene(getMap, { bare = false } = {}) { // bare: inside a match (render3d.js), which has its own ground: only what stands and lies on it
  const root = new THREE.Group(), G = Object.fromEntries(['land', 'deck', 'road', 'solid', 'deco', 'step', 'fall', 'marks'].map((n) => { const g = new THREE.Group(); root.add(g); return [n, g]; })), dirty = new Set(['land', 'items']);
  const tile = is2050() ? tile2050() : sandTile(), ground = detailize(new THREE.MeshLambertMaterial({ map: tile, vertexColors: true }), 0.45, 2.0, 55, 14, 0.5), tickGround = hqGround(ground), outer = detailize(new THREE.MeshLambertMaterial({ map: tile }), 0.45, 2.0, 55, 14, 0.5), tickOuter = hqGround(outer), wMat = waterMaterial();
  const line = (color, opacity) => new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false }), gridM = line(0x3a2a16, 0.2), edgeM = line(0xfff3d0, 0.75);
  const fog = new THREE.Fog(DESERT.fog, 60, 400), bg = new THREE.Color(DESERT.fog); let sky = null, ctx = null, old = null, hq = false, look = '';
  const solids = new Map(), deco = new Map(), moving = []; let paint = null, skin = null, landGeo = null, slopes = false, town = null, townOf = null, cells = [], grid = null, rim = null, showGrid = true, joints = null, ghost = null, ghostKey = '', plate = null, frames = [], hidden = -1;
  const empty = (g, free) => { for (const o of [...g.children]) { g.remove(o); if (free) o.traverse((q) => q.geometry?.dispose()); } };
  const freeJoints = () => { joints?.traverse((q) => q.geometry?.dispose()); joints = null; G.road.traverse((q) => { if (q.userData.own) q.geometry.dispose(); }); }; // the other roads are kept and shared by all maps (map-models.js)
  /** The corner (0, 0) of the map in `root`, at the height of flat ground: shapes that carry their own heights hang here. */
  const corner = () => { const o = f2w(0, 0); o.y = 0; return o; };
  const place = (o, i) => { o.position.copy(f2w(i.x, i.y)); o.rotation.y = (-i.r * Math.PI) / 180; };

  /** The painted materials (map-ground.js): one more skin over the sand. fresh: the ground under it is new. */
  function painted(fresh) {
    const map = getMap(); if (!paint && !map.ground) return; paint ??= createGroundPaint(); const any = paint.sync(map);
    if (skin && (fresh || bare || !any)) { if (skin.geometry !== landGeo) skin.geometry.dispose(); skin.parent?.remove(skin); skin = null; }
    if (any && !skin) { skin = new THREE.Mesh(bare ? paint.pieces(map) : landGeo, paint.mat); skin.position.copy(corner()); skin.receiveShadow = true; skin.renderOrder = GROUND_ORDER + 1; G.land.add(skin); if (bare && getRelief()) { const flat = skin.geometry; drapeAll(skin, root, fieldOf, rise, WS, HP / 2, null, 0.4); if (skin.geometry !== flat) { flat.dispose(); skin.userData.own = true; } } if (bare && !CULL_OFF) { skin.userData.own = true; tileStill(G.land, TILE * WS); } } // (in a match the pieces are built flat: laid onto the hills like the roads)
  }
  /** A curved road without the stretches over water (there a bridge carries the way, painted in cells). */
  function dryPieces(map, line) {
    const out = [[]];
    for (const [x, y] of line) { if (keyOf(Math.floor(x / CELL), Math.floor(y / CELL)) in map.layers.water) { if (out[out.length - 1].length) out.push([]); } else out[out.length - 1].push([x, y]); }
    return out.filter((l) => l.length > 1);
  }
  let way = null, wayKey = ''; // the curved road that is being drawn
  // a curved road takes long to build (about 70 ms): it is kept as long as its stretch stays the same, so that the eraser does not stutter
  const curves = new Map(), freeCurve = (g) => g.traverse((q) => q.geometry?.dispose());
  function curve(map, q, piece, z, used) {
    const key = [q.k, q.n, z, map.w, map.h, piece.map((p) => Math.round(p[0]) + ',' + Math.round(p[1])).join(';')].join('|'); let g = curves.get(key);
    if (!g) { g = curveMesh(q.k, piece, z, q.n, corner()); g.traverse((o) => { o.userData.own = false; }); curves.set(key, g); }
    used.add(key); return g.clone(); // the copy shares the shapes, so that the look of the HQ mode does not stick to the kept one
  }
  /** A point in `root` -> the point of the field. */
  const fieldOf = (x, z) => { const o = corner(); return [(x - o.x) / WS, (z - o.z) / WS]; };
  /** Lays roads, paving and bridges onto the heights of the map. */
  const RISE = 14, AROUND = [[1, 0], [0.7, 0.7], [0, 1], [-0.7, 0.7], [-1, 0], [-0.7, -0.7], [0, -1], [0.7, -0.7]];
  /** How high a road lies at a place: on flat ground 0, else just above the highest ground close by, so that no crest of a hill looks through it. */
  const rise0 = (x, y) => { let hi = terrainH(x, y), lo = hi; for (const [dx, dy] of AROUND) { const h = terrainH(x + dx * RISE, y + dy * RISE); if (h > hi) hi = h; else if (h < lo) lo = h; } return hi === lo ? hi : hi + 1.5; };
  // the corners of neighbouring triangles are the same places: the last ones are remembered (same numbers, a fifth of the time)
  const SEEN = 8192, seenX = new Float64Array(SEEN), seenY = new Float64Array(SEEN), seenH = new Float64Array(SEEN);
  const rise = (x, y) => { const k = (Math.imul(Math.round(x * 16), 73856093) ^ Math.imul(Math.round(y * 16), 19349663)) >>> 19; if (seenX[k] === x && seenY[k] === y) return seenH[k]; seenX[k] = x; seenY[k] = y; return (seenH[k] = rise0(x, y)); };
  const steep = (x, y) => slopeAt(getRelief(), x, y) > SLOPE.steep; // the editor marks red where a road is too steep for vehicles
  const drape = (g, memo = null) => { seenX.fill(NaN); if (getRelief()) drapeAll(g, root, fieldOf, rise, WS, HP / 2, bare ? null : steep, 0.02, memo); };
  const laidOut = bare ? null : drapeMemo(); // the editor builds the roads anew after every stroke: the pieces that lie as before are kept
  /** The ground itself: sand, water, the desert round the map, the grid. Everything else stands and lies on it. */
  function soil() {
    const map = getMap(), f = RT.relief ? heightField(map) : null; if (ctx && (!bare || ctx.relief)) { const was = getRelief(); setRelief(f); if (was !== f) ctx.relief?.(); } // from here on f2w lifts everything to the ground (terrain.js); in a match only where the picture of the match follows (ctx.relief)
    const origin = corner(), s = landShape(map, f, slopes && !bare); empty(G.land, true); if (skin) skin = null;
    const add = (geo, m, y = 0) => { const o = new THREE.Mesh(geo, m); o.position.copy(origin); o.position.y = y; o.receiveShadow = true; G.land.add(o); return o; };
    if (!bare) add(s.land, ground).renderOrder = GROUND_ORDER; landGeo = s.land; if (s.water) { const w = add(s.water, wMat, (waterLevel(bare) - LEVEL) * WS); w.renderOrder = 2; }
    const W = map.w * WS, H = map.h * WS, F = 700; // the desert goes on round the map
    const sk = f ? 15 : 0; if (f && !bare) add(skirtShape(map, f, sk / WS), outer); // heights run out over 1500 field units round the map
    for (const [x, z, w, h] of bare ? [] : [[-F, -F, W + 2 * F, F - sk], [-F, H + sk, W + 2 * F, F - sk], [-F, -sk, F - sk, H + 2 * sk], [W + sk, -sk, F - sk, H + 2 * sk]]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([x, 0, z, x + w, 0, z, x, 0, z + h, x + w, 0, z + h], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([x, z, x + w, z, x, z + h, x + w, z + h].map((v) => v / 16), 2)); g.setIndex([0, 2, 1, 1, 2, 3]); g.computeVertexNormals(); add(g, outer); }
    const pts = [], seg = (a, b, c, d) => { if (!f) return void pts.push(a * WS, 0, b * WS, c * WS, 0, d * WS); const n = Math.round(Math.hypot(c - a, d - b) / HP); for (let k = 0; k < n; k++) { const x0 = a + ((c - a) * k) / n, y0 = b + ((d - b) * k) / n, x1 = a + ((c - a) * (k + 1)) / n, y1 = b + ((d - b) * (k + 1)) / n; pts.push(x0 * WS, heightAt(f, x0, y0) * WS, y0 * WS, x1 * WS, heightAt(f, x1, y1) * WS, y1 * WS); } }; // on a map with heights the lines follow the ground
    for (let x = 0; x <= map.w; x += CELL) seg(x, 0, x, map.h); for (let y = 0; y <= map.h; y += CELL) seg(0, y, map.w, y);
    const lines = (p, m, y) => { const o = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)), m); o.position.copy(origin); o.position.y = y; o.renderOrder = 3; G.land.add(o); return o; };
    grid = lines(pts, gridM, 0.012); grid.visible = showGrid && !bare; pts.length = 0; seg(0, 0, map.w, 0); seg(map.w, 0, map.w, map.h); seg(map.w, map.h, 0, map.h); seg(0, map.h, 0, 0); rim = lines(pts, edgeM, 0.02); rim.visible = !bare;
    painted(true);
  }
  function land() {
    soil(); const map = getMap(), origin = corner(), lifted = getRelief(); empty(G.deck, true); freeJoints(); empty(G.road);
    setRelief(null); // roads, paving and bridges are built for flat ground and laid onto the heights at the end
    const kits = new Map(); // bridges in blocks of 1000, so that the camera skips what it does not see
    for (const q of bridgeCells(map)) { const key = Math.floor(q.c / 10) + ',' + Math.floor(q.r / 10); if (!kits.has(key)) kits.set(key, makeWorldKit(S)); bridgeCell(kits.get(key), q.kind, ((q.c + 0.5) * CELL) / Q, ((q.r + 0.5) * CELL) / Q, q.v, q.open, (keyOf(q.c, q.r) in map.layers.water ? DEEP : 6) / Q); }
    for (const k of kits.values()) { const o = new THREE.Mesh(k.done(), materials().one); o.position.copy(origin); o.castShadow = o.receiveShadow = true; G.deck.add(o); }
    const paved = new Map(), P = map.layers.plaza, open = (c, r) => c < 0 || r < 0 || !(keyOf(c, r) in P); for (const key of Object.keys(P).map(Number)) { if (key in map.layers.water) continue; const [c, r] = cellOf(key), b = Math.floor(c / 10) + ',' + Math.floor(r / 10); if (!paved.has(b)) paved.set(b, makeWorldKit(S)); paveCell(paved.get(b), P[key], (c * CELL) / Q, (r * CELL) / Q, [open(c - 1, r), open(c + 1, r), open(c, r - 1), open(c, r + 1)], key * 31 + 7); }
    for (const k of paved.values()) { const o = new THREE.Mesh(k.done(), materials().one); o.position.copy(origin); o.receiveShadow = true; G.deck.add(o); }
    const tracks = dirtTracks(map), trackKits = new Map(); // in blocks of 1000, like the bridges
    for (const t of tracks) { const key = Math.floor(t.c / 10) + ',' + Math.floor(t.r / 10); if (!trackKits.has(key)) trackKits.set(key, makeWorldKit(S)); dirtCell(trackKits.get(key), t); }
    for (const k of trackKits.values()) { const o = new THREE.Mesh(k.done(), materials().one); o.position.copy(origin); G.road.add(o); }
    const meet = junctions(map), meets = [...meet, ...meet.bends]; // where roads meet, their own surface takes the place of the roads
    roadRuns(map, new Set(tracks.map((t) => keyOf(t.c, t.r)))).forEach((q, i) => {
      const a = q.len / 2, line = q.v ? [[q.x, q.y - a], [q.x, q.y + a]] : [[q.x - a, q.y], [q.x + a, q.y]];
      for (const [[x0, y0], [x1, y1]] of cutLine(line, meet.cuts.filter((c) => c.m === i)).map((l) => [l[0], l[l.length - 1]])) { const o = roadMesh(q.kind, Math.hypot(x1 - x0, y1 - y0), q.v ? 0.42 : 0.3, q.n); o.position.copy(f2w((x0 + x1) / 2, (y0 + y1) / 2)); if (q.v) o.rotation.y = -Math.PI / 2; G.road.add(o); }
    });
    const used = new Set();
    (map.roads ?? []).forEach((q, n) => { for (const whole of cutLine(roadPath(q.p), meet.cuts.filter((c) => c.q === n))) for (const piece of dryPieces(map, whole)) G.road.add(curve(map, q, piece, 0.5 + (n % 8) * 0.06, used)); }); // curved roads lie on the straight ones
    for (const [key, g] of curves) if (!used.has(key)) { freeCurve(g); curves.delete(key); }
    const j = roadExtras(map), crossed = (s) => meets.some((c) => Math.hypot(c.x - s.x, c.y - s.y) < Math.max(...c.arms.map((a) => a.mouth)));
    j.stones = j.stones.filter((s) => !crossed(s));
    if (j.rects.length || j.stones.length) { const o = joints = roadJoints(j.rects, j.stones); o.position.copy(origin); G.road.add(o); }
    if (meets.length) { const houses = map.items.filter((i) => ASSETS[i.a].col === 'house').map(itemBox), o = junctionMesh(meets.map((c) => (meet.bends.includes(c) ? { ...c, plain: true } : c)), (x, y) => houses.some((h) => inBox(h, x, y, 6))); o.position.copy(origin); G.road.add(o); }
    setRelief(lifted); laidOut?.turn(lifted); drape(G.road, laidOut); drape(G.deck, laidOut);
    if (bare) { const own = new Set(); joints?.traverse((q) => own.add(q)); joints = null; joinStill(G.road, (o) => o.userData.own || own.has(o)); if (!CULL_OFF) tileStill(G.road, TILE * WS); } // a match: nothing of it changes any more
    if (hq) hqBases(G.road, true);
  }
  function items() {
    const map = getMap(), used = new Set(), per = new Map(), houses = map.items.filter((i) => ASSETS[i.a].col === 'house').map(houseOf); let h = 0;
    moving.length = 0; for (const o of [...G.step.children]) { G.step.remove(o); if (o.userData.own) o.geometry.dispose(); }
    empty(G.fall, true);
    map.items.forEach((i, n) => {
      const a = ASSETS[i.a];
      if (a.fall && getRelief()) { const o = waterfall(map, getRelief(), i, waterLevel(bare)); if (o) { o.position.copy(corner()); o.visible = n !== hidden; G.fall.add(o); return; } }
      if (a.step) { const o = new THREE.Mesh(shapeOf(i.a, 0), materials().one), p = f2w(i.x, i.y); p.y = 0; o.position.copy(p); o.rotation.y = (-i.r * Math.PI) / 180; o.visible = n !== hidden; o.castShadow = o.receiveShadow = true; G.step.add(o); return; } // stairs and ladders: built flat, laid onto the slope below
      if (a.col === 'house' || a.col === 'block') {
        let near = [], key = [i.a, a.model ? i.r : i.r % 180, i.s, i.fl, i.fac, i.team].join(), c = null;
        if (a.col === 'house') { c = houses[h++]; near = houses.filter((o) => o !== c && o.cs === undefined && Math.abs(o.x - c.x) < o.hw + c.hw + 12 && Math.abs(o.y - c.y) < o.hh + c.hh + 12); key += near.map((o) => [o.x - c.x, o.y - c.y, o.hw, o.hh, o.fl].join()).join('|'); }
        else key += ',' + i.r;
        let e = [...(solids.get(key) ?? [])].find((q) => !used.has(q));
        if (!e) { // the thing itself is only made anew when it differs from everything that already stands
          e = a.col === 'house' ? { o: houseMesh({ ...houseOf(i) }, near) } : siteMesh(i.a, i.fac, i.team, look); e.o ??= e.root; e.key = key; G.solid.add(e.o); (solids.get(key) ?? solids.set(key, new Set()).get(key)).add(e);
          if (hq && a.col === 'block') hqBases(e.o, true);
        }
        used.add(e); e.n = n; e.o.position.copy(c ? f2w(c.x, c.y) : f2w(i.x, i.y)); e.o.visible = n !== hidden; if (a.col === 'block') { e.o.rotation.y = (-i.r * Math.PI) / 180; moving.push(e); }
      } else { const key = i.a + ':' + lookOf(i.a, i.s); (per.get(key) ?? per.set(key, []).get(key)).push([i, n]); }
      if (a.body || a.with) for (const p of dressing(i)) { const key = p.id + ':' + lookOf(p.id, p.s); (per.get(key) ?? per.set(key, []).get(key)).push([p, n, p.part]); } // its yard and what stands there
    });
    for (const [key, set] of solids) { for (const e of set) if (!used.has(e)) { G.solid.remove(e.o); e.o.userData.free?.(); e.o.traverse((q) => q.geometry?.dispose()); set.delete(e); } if (!set.size) solids.delete(key); }
    scenery(per);
    if (getRelief() && G.step.children.length) drapeAll(G.step, root, fieldOf, rise0, WS, HP / 2);
    cells = [];
  }
  /** The scenery of the map, one instanced mesh a kind and look (per: 'id:look' -> [[item, its number, part]]). A piece of the town of Vostokgorod is made of several materials
   *  (east-assets.js): one mesh each, all on the same list of places (d.more); until that town is loaded it has no shape, then this runs again (east). */
  let east = null;
  function scenery(per) {
    east = null;
    for (const [key, list] of per) {
      let d = deco.get(key); const [id, v] = key.split(':');
      if (ASSETS[id]?.east) { // the yard of a building (yardOf) has no entry of its own
        if (!d || d.m.instanceMatrix.count < list.length) {
          if (d) dropDeco(d); const parts = eastParts(id, +v); if (!parts) { deco.delete(key); east = per; continue; }
          const ms = parts.map((p) => { const m = new THREE.InstancedMesh(p.geo, p.mat, Math.max(8, list.length * 2)); m.castShadow = p.shadow; m.receiveShadow = true; return m; });
          for (const m of ms.slice(1)) m.instanceMatrix = ms[0].instanceMatrix; G.deco.add(...ms); deco.set(key, (d = { m: ms[0], more: ms.slice(1), s: EAST_S })); culled(d);
        }
        d.list = list; if (!d.all) for (const m of [d.m, ...d.more]) m.count = list.length; list.forEach((q, n) => matrix(d, n, 1)); continue;
      }
      if (!d || d.m.instanceMatrix.count < list.length) { if (d) { G.deco.remove(d.m, d.g ?? d.m); d.m.dispose(); } const shape = shapeOf(id, +v), m = new THREE.InstancedMesh(shape, materials().many, Math.max(8, list.length * 2)); m.receiveShadow = true; m.castShadow = !is2050() || shape.boundingBox.max.y > 0.16; /* what lies flat throws no shadow worth a drawing */ m.customDepthMaterial = leafDepth(shape); G.deco.add(m); deco.set(key, (d = { m })); if (shape.userData.glass) { d.g = new THREE.InstancedMesh(shape.userData.glass, paneMat(), 1); d.g.instanceMatrix = m.instanceMatrix; d.g.renderOrder = 1; G.deco.add(d.g); } culled(d); } // panes: the same places
      d.list = list; if (!d.all) { d.m.count = list.length; if (d.g) d.g.count = list.length; } list.forEach((q, n) => matrix(d, n, 1));
    }
    for (const [key, d] of deco) if (!per.has(key)) { dropDeco(d); deco.delete(key); }
    if (east) whenEast(() => { again = true; });
  }
  const eastNow = (now) => { eastTick(now / 1000); if (again && east) { again = false; scenery(east); flatN = -1; } };
  let again = false; // the town of Vostokgorod has just been loaded: its scenery is drawn now, also in the middle of a fight
  const dropDeco = (d) => { G.deco.remove(d.m, d.g ?? d.m, ...(d.more ?? [])); d.m.dispose(); };
  const M4 = new THREE.Matrix4(), T = new THREE.Vector3(), R4 = new THREE.Quaternion(), Z = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  function matrix(d, n, flat) { const [i, item] = d.list[n], k = item === hidden ? 0 : 1; T.copy(f2w(i.x, i.y)); R4.setFromAxisAngle(UP, (-i.r * Math.PI) / 180); Z.set(k, k * flat, k); if (d.s) Z.multiplyScalar(d.s); if (d.all) { M4.compose(T, R4, Z).toArray(d.all, n * 16); d.rs[n] = Math.max(Z.x, Z.y, Z.z); d.stale = true; return; } d.m.setMatrixAt(n, M4.compose(T, R4, Z)); d.m.instanceMatrix.needsUpdate = true; for (const m of d.ms ??= [d.m, ...(d.g ? [d.g] : []), ...(d.more ?? [])]) m.boundingSphere = null; /* worked out anew when it is next drawn: a kind that stands nowhere in the picture is left out */ }

  // Scenery out of sight (V846, a match only; the editor picks single pieces and keeps the plain way): Citadel has 3600 plants, rocks and props of 300 kinds, 1.5 million triangles,
  // and a kind was drawn with all its pieces as soon as one of them was in the picture, so always. Now every kind keeps the places of all its pieces (d.all) and hands the
  // graphics card only those the camera of this very picture can see (the hook of the scene: it runs for every camera that draws it), CULL_PAD further out than the picture so that
  // a tree just outside still throws its shadow in. If the hook does not run (another part of the game took it over), everything is shown as before.
  const CULL_OFF = typeof location !== 'undefined' && /[?&]nocull\b/.test(location.search); // for measuring: the address with ?nocull draws everything as before V846
  const TILE = 2500, CULL_PAD = 150 * WS, FR = new THREE.Frustum(), CM = new THREE.Matrix4(), CLAST = new Float64Array(16).fill(NaN);
  let cullOn = false, hookRan = false, unhook = null;
  const meshesOf = (d) => (d.ms ??= [d.m, ...(d.g ? [d.g] : []), ...(d.more ?? [])]);
  function culled(d) { if (!cullOn) return; const cap = d.m.instanceMatrix.count; d.all = new Float32Array(cap * 16); d.rs = new Float32Array(cap); d.vis = new Int32Array(cap).fill(-1); d.nv = -1; d.stale = true; for (const m of meshesOf(d)) m.frustumCulled = false; }
  function fill(d, P) {
    const n = d.list.length, all = d.all, vis = d.vis; let v = 0, diff = d.stale;
    if (d.rad === undefined) { d.rad = 0; for (const m of meshesOf(d)) { const g = m.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); d.rad = Math.max(d.rad, g.boundingSphere.center.length() + g.boundingSphere.radius); } }
    for (let i = 0; i < n; i++) {
      const sc = d.rs[i]; if (!(sc > 0)) continue; // hidden (the editor's eye): not drawn at all
      if (P) { const o = i * 16, x = all[o + 12], y = all[o + 13], z = all[o + 14], r = d.rad * sc + CULL_PAD; let out = false; for (let p = 0; p < 6; p++) { const q = P[p], nn = q.normal; if (nn.x * x + nn.y * y + nn.z * z + q.constant < -r) { out = true; break; } } if (out) continue; }
      if (vis[v] !== i) { vis[v] = i; diff = true; } v++;
    }
    if (diff || v !== d.nv) { const out = d.m.instanceMatrix.array; for (let k = 0; k < v; k++) { const o = vis[k] * 16, t = k * 16; for (let e = 0; e < 16; e++) out[t + e] = all[o + e]; } d.m.instanceMatrix.needsUpdate = true; d.nv = v; for (const m of meshesOf(d)) { m.count = v; m.visible = v > 0; } }
    d.stale = false;
  }
  function cullDeco(camera) {
    hookRan = true; if (!deco.size) return;
    CM.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(G.deco.matrixWorld);
    let same = true; for (let i = 0; i < 16; i++) if (CLAST[i] !== CM.elements[i]) { same = false; CLAST[i] = CM.elements[i]; }
    if (!same) FR.setFromProjectionMatrix(CM);
    for (const d of deco.values()) if (d.all && (!same || d.stale || d.whole)) { fill(d, FR.planes); d.whole = false; }
  }
  const showAll = () => { for (const d of deco.values()) if (d.all && (d.stale || !d.whole)) { fill(d, null); d.whole = true; } };

  const lowOf = (city) => city.filter((c) => c.low && !c.water && c.item !== undefined);
  /** While a fight runs the houses belong to the town picture of the game (city3d.js): flags, fire, collapse. */
  function fight(st) {
    if (st.city && townOf !== st.city) {
      peace(); townOf = st.city; const by = new Map(); for (const set of solids.values()) for (const e of set) by.set(e.n, e);
      if (st.city.some((c) => !c.stall)) { town = buildCity(st.city, { made: (c) => { if (c.part) return new THREE.Group(); /* a wing: drawn with the house it belongs to (map-town.js wingsOf) */ const e = by.get(c.item); if (!e) return houseMesh(c, []); /* never without a picture: an error here took every house away until the page was loaded anew */ e.lent = true; return e.o; } }); ctx.ZG.add(town.root); }
      cells = lowOf(st.city);
    }
    const flat = st.dc ?? {}, deco0 = st.city?.deco ?? [], gone = new Set(), name = (item, part) => (part === undefined ? item : item + ':' + part); for (const id in flat) gone.add(name(deco0[id]?.item, deco0[id]?.part)); for (const c of cells) if (c.dead) gone.add(c.item); for (const c of cells) if (!c.dead) gone.delete(c.item); // a market falls with its last stall
    if (gone.size !== flatN) { flatN = gone.size; for (const d of deco.values()) d.list.forEach((q, n) => matrix(d, n, gone.has(name(q[1], q[2])) ? SOFT_CRUSH : 1)); }
    if (town) { town.sync(null); town.flags(st.hz, st.hk, st.ME, performance.now(), current); town.update(st.ctick || 0, st.puff, st.nukes); }
  }
  let flatN = 0, veil = null, glowKey = ''; const glows = [];
  function peace() { // the houses come back; those that fell are made anew
    if (townOf?.some((c) => c.dead && !c.stall)) for (const [key, set] of solids) for (const e of [...set]) if (e.lent) { set.delete(e); if (!set.size) solids.delete(key); }
    if (town) { ctx?.ZG.remove(town.root); town.dispose(); town = null; for (const set of solids.values()) for (const e of set) if (e.lent) { e.lent = false; e.o.visible = true; G.solid.add(e.o); } }
    townOf = null; cells = []; if (flatN) flatN = 0; dirty.add('items');
  }

  const ray = new THREE.Raycaster(), floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), spot = new THREE.Vector3(), aim = (cx, cy) => { const r = ctx.canvas.getBoundingClientRect(); ray.setFromCamera({ x: ((cx - r.left) / r.width) * 2 - 1, y: 1 - ((cy - r.top) / r.height) * 2 }, ctx.camera); };
  const plateM = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.3, depthWrite: false, depthTest: false }), tilt = new THREE.Quaternion(), slope = new THREE.Vector3(), inField = (v) => { const z = f2w(0, 0, -terrainH(0, 0)); return [(v.x - z.x) / WS, (v.z - z.z) / WS]; };
  const api = {
    root, sync(what = 'all') { if (what === 'ground') { dirty.add('ground'); return; } if (what === 'height') { dirty.add('height'); return; } if (what !== 'items') dirty.add('land'); if (what !== 'land') dirty.add('items'); }, // height: a stroke of a height tool, the roads follow when it ends ('land')
    grid(on) { showGrid = on; if (grid) grid.visible = on; }, peace,
    /** Lets the things at these goals (conquer.js) glow, null: none. hover: id of the one under the mouse, it glows more. Before each picture. */
    glow(goals, hover, now) {
      const key = goals ? goals.map((g) => g.id).join() + '|' + solids.size + (townOf ? 1 : 0) : '';
      if (key !== glowKey) {
        glowKey = key; for (const q of glows) { q.o.parent?.remove(q.o); q.o.material.dispose(); } glows.length = 0;
        const items = getMap().items, solid = new Map(); if (goals) for (const set of solids.values()) for (const e of set) solid.set(e.n, e);
        for (const g of goals ?? []) {
          let n = -1, bd = 400; items.forEach((i, k) => { if (i.a !== GOAL_ITEM[g.kind]) return; const d = Math.hypot(i.x - g.x, i.y - g.y); if (d < bd) { bd = d; n = k; } }); if (n < 0) continue;
          const add = (geo, parent) => { const o = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffc83a, transparent: true, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); o.userData.coat = o.userData.kept = true; o.renderOrder = 3; parent.add(o); glows.push({ o, id: g.id }); return o; };
          const e = solid.get(n), meshes = []; if (e) { e.o.traverse((q) => { if (q.isMesh) meshes.push(q); }); for (const q of meshes) add(q.geometry, q); }
          else for (const d of deco.values()) { const k = d.list.findIndex((q) => q[1] === n && q[2] === undefined); if (k >= 0) place(add(d.m.geometry, G.deco), d.list[k][0]); }
        }
      }
      const beat = 0.5 + 0.5 * Math.sin(now / 260); for (const q of glows) q.o.material.opacity = q.id === hover ? 0.75 : 0.28 + 0.3 * beat;
    },
    /** An item that is being carried: it is not drawn at its old place. */
    hide(n) { if (n !== hidden) { hidden = n; dirty.add('items'); } },
    /** What the tool would place: the thing itself (item) and a plate on its footprint, or a plate on cells. bad: it cannot stand there. */
    ghost(item, rects, bad) {
      const key = item ? [item.a, item.s, item.fl, item.fac, item.team, item.r].join() : '';
      if (key !== ghostKey) { if (ghost) { G.marks.remove(ghost); ghost.traverse((o) => { if (!o.userData.kept) o.geometry?.dispose(); }); ghost = null; } ghostKey = key; if (item) { const a = ASSETS[item.a]; if (a.col === 'house' || a.with) ghost = wholeItem(item, false); else if (a.col === 'block') { ghost = siteMesh(item.a, item.fac, item.team, look).root; if (hq) hqBases(ghost, true); } else if (a.east) ghost = eastObject(item.a, lookOf(item.a, item.s)); else { ghost = new THREE.Mesh(shapeOf(item.a, lookOf(item.a, item.s)), materials().one); ghost.userData.kept = true; } G.marks.add(ghost); } }
      if (ghost) { place(ghost, item); if (ASSETS[item.a].col === 'house' || ASSETS[item.a].with) ghost.rotation.y = 0; } // drawn turned already
      const n = rects?.length ?? 0; if (!plate) { plate = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), plateM, 64); plate.frustumCulled = false; plate.renderOrder = 5; G.marks.add(plate); }
      plate.count = Math.min(64, n); for (let i = 0; i < plate.count; i++) { const [x, y, hw, hh, deg = 0] = rects[i]; T.copy(f2w(x, y, 1.5)); Z.set(2 * hw * WS, 1, 2 * hh * WS); R4.setFromAxisAngle(UP, (-deg * Math.PI) / 180);
        if (getRelief()) { const e = Math.max(20, Math.min(60, hw, hh)); slope.set(terrainH(x - e, y) - terrainH(x + e, y), 2 * e, terrainH(x, y - e) - terrainH(x, y + e)).normalize(); R4.premultiply(tilt.setFromUnitVectors(UP, slope)); } // it lies on the slope
        plate.setMatrixAt(i, M4.compose(T, R4, Z)); } plate.instanceMatrix.needsUpdate = true;
      plateM.color.set(bad ? '#e0402c' : '#ffd23f');
    },
    /** Frames round what is chosen: [x, y, half width, half height]. */
    chosen(list) {
      for (const f of frames) { G.marks.remove(f); f.geometry.dispose(); } frames = list.map(([x, y, hw, hh, deg = 0]) => { const c = Math.cos((deg * Math.PI) / 180), s = Math.sin((deg * Math.PI) / 180), o = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => f2w(x + i * hw * c - j * hh * s, y + i * hw * s + j * hh * c, 2))), edgeM); o.renderOrder = 6; G.marks.add(o); return o; });
    },
    /** The curved road being drawn: { k, n, p }, or null. */
    way(q) {
      const key = q && q.p.length > 1 ? JSON.stringify(q) : '';
      if (key === wayKey) return;
      wayKey = key; if (way) { G.marks.remove(way); way.traverse((o) => o.geometry?.dispose()); way = null; }
      if (key) { way = new THREE.Group(); for (const piece of dryPieces(getMap(), roadPath(q.p))) way.add(curveMesh(q.k, piece, 1.1, q.n, corner())); G.marks.add(way); drape(way); }
    },
    /** The point of the field under the pointer, or null. */
    at(cx, cy) {
      if (!ctx) return null; aim(cx, cy);
      if (getRelief()) { const o = ctx.ZG.worldToLocal(spot.copy(ray.ray.origin)), a = [...inField(o), o.y / WS], d = ctx.ZG.worldToLocal(spot.copy(ray.ray.origin).add(ray.ray.direction)), b = inField(d), q = groundHit(...a, b[0] - a[0], b[1] - a[1], d.y / WS - a[2]); return q && [q[0], q[1]]; } // hills: the ground that is seen there
      if (!ray.ray.intersectPlane(floor, spot)) return null; return ctx.toField(spot);
    },
    /** Shows how steep the ground is (the editor's height tools): steep yellow, cliffs red. */
    slopes(on) { if (on !== slopes) { slopes = on; dirty.add('height'); } },
    /** The house or building under the pointer: number of its item, or -1. */
    solidAt(cx, cy) { if (!ctx) return -1; aim(cx, cy); let best = -1, bd = 1e9; for (const set of solids.values()) for (const e of set) { const h = ray.intersectObject(e.o, true)[0]; if (h && h.distance < bd) { bd = h.distance; best = e.n; } } return best; },
    /** The piece of scenery under the pointer (a palm, a lamp: also its top, far above its foot): number of its item, or -1. */
    decoAt(cx, cy) { if (!ctx) return -1; aim(cx, cy); let best = -1, bd = 1e9; for (const d of deco.values()) for (const m of [d.m, ...(d.more ?? [])]) { m.boundingSphere = null; const h = ray.intersectObject(m, false)[0]; if (h && h.distance < bd) { bd = h.distance; best = d.list[h.instanceId]?.[1] ?? -1; } } return best; },
    /** A point of the field in the window: [x, y], or null behind the camera. */
    px(x, y, z = 0) { if (!ctx) return null; ctx.ZG.localToWorld(spot.copy(f2w(x, y, z))).project(ctx.camera); if (spot.z > 1 || spot.z < -1) return null; const r = ctx.canvas.getBoundingClientRect(); return [r.left + ((spot.x + 1) / 2) * r.width, r.top + ((1 - spot.y) / 2) * r.height]; },
    /** The fog of war as a dark veil over the ground (a grid of fog.js), null: none. */
    fog(g) {
      if (!g) { if (veil) veil.visible = false; return; }
      if (!veil) { const t = new THREE.DataTexture(new Uint8Array(g.cols * g.rows * 4), g.cols, g.rows); t.magFilter = t.minFilter = THREE.LinearFilter; veil = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false, fog: false })); veil.renderOrder = 40; veil.frustumCulled = false; root.add(veil); }
      const t = veil.material.map, d = t.image.data; for (let j = 0; j < g.rows; j++) for (let i = 0; i < g.cols; i++) { const o = ((g.rows - 1 - j) * g.cols + i) * 4; d[o] = 9; d[o + 1] = 13; d[o + 2] = 20; d[o + 3] = g.data[j * g.cols + i] * 0.55; } t.needsUpdate = true;
      const W = g.cols * g.cell, H = g.rows * g.cell; veil.position.copy(f2w(W / 2, H / 2)); veil.scale.set(W * WS, 1, H * WS); veil.visible = true;
    },
    attach(c) {
      ctx = c; old = { fog: c.scene.fog, bg: c.scene.background }; sky ??= buildSky(); c.scene.fog = fog; c.scene.background = bg; c.scene.add(sky); c.ZG.add(root); dirty.add('land').add('items');
    },
    detach() { peace(); ctx.ZG.remove(root); ctx.scene.remove(sky); ctx.scene.fog = old.fog; ctx.scene.background = old.bg; if (getRelief()) { setRelief(null); ctx.relief?.(); } ctx = null; },
    /** Before each picture. st: the state render3d.js draws (st.run: a fight is on). */
    frame(st, now) {
      const k = [current.own, current.enemy].join(); if (k !== look) { look = k; if (solids.size) { forgetSites(); dirty.add('items'); } }
      const h = hqReady(); if (h !== hq) { hq = h; for (const e of moving) hqBases(e.o, hq); hqBases(G.road, hq); if (ghost) hqBases(ghost, hq); }
      tickWind(); tickGround(); tickOuter(); eastNow(now); DETAIL.on.value = PERF.on ? 0 : 1; DETAIL.tone.value.fromArray(groundTone());
      if (dirty.delete('land')) land(); else if (dirty.has('height')) { soil(); dirty.add('items'); } else if (dirty.has('ground')) painted(false); dirty.delete('ground'); dirty.delete('height'); if (dirty.has('items') && !townOf) { items(); dirty.delete('items'); }
      if (st.running) fight(st); else if (townOf) peace();
      for (const e of moving) { animateBases(e.pumps, now / 1000, [true, true], st.dt || 0); for (const o of e.spins) o.rotation.y = -now * o.userData.rate; }
      G.marks.visible = !st.running; sky.position.copy(ctx.camera.position).setY(0); const d = ctx.dist(); fog.near = d * 1.6 + 25; fog.far = d * 6 + 260;
    },
    get town() { return town; },
    /** A match on this map (render3d.js): attach once with { ZG }, then before each picture. st: { city, hz, hk, ME, dc, ctick, puff, dt, nukes }. */
    join(c) { ctx = c; c.ZG.add(root); dirty.add('land').add('items'); if (c.scene && bare && !unhook && !CULL_OFF) { const sc = c.scene, was = sc.onBeforeRender, hook = function (r, s, cam, rt) { was.call(this, r, s, cam, rt); cullDeco(cam); }; sc.onBeforeRender = hook; unhook = () => { if (sc.onBeforeRender === hook) sc.onBeforeRender = was; }; cullOn = true; } },
    /** The real surfaces on everything of this map that has no world material, before match() asks for them (render3d.js warmSurfaces). */
    surfaces(v) { for (const e of moving) hqBases(e.o, v); hqBases(G.road, v); },
    leave() { if (!ctx) return; unhook?.(); unhook = null; peace(); ctx.ZG.remove(root); if (getRelief()) { setRelief(null); ctx.relief?.(); } ctx = null; },
    match(st, now) {
      const k = [current.own, current.enemy].join(); if (k !== look) { look = k; if (solids.size) { forgetSites(); dirty.add('items'); } }
      const h = hqReady(); if (h !== hq) { hq = h; for (const e of moving) hqBases(e.o, hq); hqBases(G.road, hq); }
      if (townOf && townOf !== st.city) { // a copy of the same match (a late order, a reload, the key moment): the houses stay and only take their new values
        if (town && townOf.$map === st.city?.$map && townOf.length === st.city.length) { town.rebind(st.city); townOf = st.city; cells = lowOf(st.city); flatN = -1; } else peace();
      }
      if (dirty.delete('land')) land(); else if (dirty.has('height')) { soil(); dirty.add('items'); } else if (dirty.has('ground')) painted(false); dirty.delete('ground'); dirty.delete('height'); if (dirty.has('items') && !townOf) { items(); dirty.delete('items'); }
      eastNow(now); fight(st);
      if (!hookRan) showAll(); hookRan = false; // (the hook of the last picture did not run: nothing is left out)
      for (const e of moving) { animateBases(e.pumps, now / 1000, [true, true], st.dt || 0); for (const o of e.spins) o.rotation.y = -now * o.userData.rate; }
    },
    dispose() { // everything that is this map's own; shapes and roads kept in map-models.js stay
      empty(G.land, true); empty(G.deck, true); empty(G.fall, true); freeJoints(); for (const g of curves.values()) freeCurve(g); curves.clear();
      for (const set of solids.values()) for (const e of set) e.o.traverse((q) => q.geometry?.dispose()); solids.clear(); empty(G.solid); moving.length = 0;
      paint?.dispose(); for (const m of [ground, outer, wMat, gridM, edgeM, plateM]) m.dispose(); if (veil) { veil.geometry.dispose(); veil.material.map.dispose(); veil.material.dispose(); }
      for (const d of deco.values()) d.m.dispose(); if (sky) { sky.geometry.dispose(); sky.material.map?.dispose(); sky.material.dispose(); } tile.dispose(); },
  };
  return api;
}
export { footOf, wet, rng };
