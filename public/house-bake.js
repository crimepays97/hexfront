// house-bake.js - what falls when the atom bomb flattens the town, made ready before it happens (Bene 26.12.2026; looks only).
//   createHeaps(root, P, items, draw)   the rubble: a few heaps are built with the town and every fallen house shows one of them, drawn together
//                                       (instanced, per part of the town, so that the camera still skips what it does not see)
//   createShards(root)                  the fall: while the siren sounds, the houses in reach are cut into pieces, a few per frame. Every piece knows its
//                                       flight, the graphics card plays it from the tick alone. After the fall the memory is given back.
// A house that is not ready in time (very fast game) falls the plain way, see city3d.js. Performance mode has no fall at all.
// A new thing that all fallen houses do belongs into fallNow() (one place for the picture and its shadow).
import * as THREE from 'three';
import { makeWorldKit } from './world-kit.js';
import * as PL from './world-plants.js';
import { hqMatAttr, hqForget } from './hq-tex.js';
import { NUKE, Q } from './sim.js';
import { WS } from './models3d.js';
import { PERF } from './perf.js';
import { upright } from './tilt.js';

const S = Q * WS;

// ---- rubble ----
const SHAPES = [[78, 78], [78, 78], [70, 74], [82, 76], [104, 56], [104, 56], [98, 50], [110, 60]], LONG = 4; // half sizes of the heaps in field units; from LONG on for long houses
const PART = 1300; // field units: one drawing per heap and square of this size
export function heapOf(c) { // which heap a house gets, and how it is turned and stretched
  if (c.cs !== undefined) { const h = heapOf(upright(c)); return { ...h, turn: h.turn - c.rot / 90 }; } // a turned house: its heap is turned with it
  const lx = Math.max(c.hw, c.hh), ly = Math.min(c.hw, c.hh), long = lx > ly * 1.35, v = (long ? LONG : 0) + ((c.seed >>> 3) & 3), [a, b] = SHAPES[v];
  const swap = long ? c.hh > c.hw : !!(c.seed & 4), turn = (swap ? 1 : 0) + (c.seed & 2); // quarter turns
  const sx = (swap ? c.hh : c.hw) / a, sz = (swap ? c.hw : c.hh) / b;
  return { v, turn, sx, sz, sy: Math.min(1.25, Math.max(0.6, Math.sqrt(sx * sz))) };
}
export function createHeaps(root, P, items, draw) {
  const mat = hqMatAttr(PL.windMaterial(), true), geos = SHAPES.map(([hw, hh], i) => { const k = makeWorldKit(S); draw(k, { hw, hh, seed: 4711 + i * 977 }, P); return k.done(); });
  const room = new Map(), at = [], M = new THREE.Matrix4(), T = new THREE.Vector3(), R = new THREE.Quaternion(), Z = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  items.forEach(({ c }, i) => { const h = heapOf(c), key = h.v + ',' + Math.floor(c.x / PART) + ',' + Math.floor(c.y / PART); at[i] = { h, key, slot: -1, grow: 0 }; room.set(key, (room.get(key) ?? 0) + 1); });
  const meshes = new Map();
  const meshOf = (key) => {
    let m = meshes.get(key); if (m) return m;
    m = new THREE.InstancedMesh(geos[+key.split(',')[0]], mat, room.get(key)); m.count = 0; m.castShadow = m.receiveShadow = true; root.add(m); meshes.set(key, m); return m;
  };
  const place = (i, grow) => { const { h } = at[i]; T.copy(items[i].hb.position); T.y = items[i].y0 ?? T.y; /* the shell sinks into its heap, the heap does not sink with it */ R.setFromAxisAngle(UP, (h.turn * Math.PI) / 2); Z.set(h.sx, Math.max(0.0001, h.sy * grow), h.sz); if (!grow) Z.setScalar(0); return M.compose(T, R, Z); };
  // every heap is drawn at size 0 in the first pictures, the first one always: shaders and shapes are ready long before a house falls
  let warm = geos.map((g) => { const m = new THREE.InstancedMesh(g, mat, 1); m.setMatrixAt(0, new THREE.Matrix4().makeScale(0, 0, 0)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; root.add(m); return m; }), pics = 0;
  return {
    /** Once per picture. */
    frame() { if (++pics === 4) { for (const m of warm.slice(1)) { root.remove(m); m.dispose(); } warm = [warm[0]]; } },
    /** The heap of house i, 0 (none) .. 1 (full height). Cheap to call every frame. */
    show(i, grow) {
      const a = at[i]; if (a.grow === grow) return; a.grow = grow;
      const m = meshOf(a.key); if (a.slot < 0) { a.slot = m.count++; }
      m.setMatrixAt(a.slot, place(i, grow)); m.instanceMatrix.needsUpdate = true; m.boundingSphere = null; // the bounds are worked out anew
    },
    /** A heap of its own for house i, at its place (the analysis view colours single things). */
    single(i, material) { const o = new THREE.Mesh(geos[at[i].h.v], material); place(i, 1).decompose(o.position, o.quaternion, o.scale); o.castShadow = o.receiveShadow = true; return o; },
    dispose() { for (const m of [...warm, ...meshes.values()]) { root.remove(m); m.dispose(); } for (const g of geos) g.dispose(); mat.dispose(); hqForget(mat); },
  };
}

// ---- the fall ----
const CELL = 0.34, EDGE = 0.46, BUDGET = 2.5; // world units: size of a piece, longest edge that is not cut; milliseconds per frame for cutting
/** Seconds from the first crack until the last piece has gone into the heap. */
export const FALL_SECS = 2.6;

/** The pieces of a house: large faces are cut, and all triangles of one small cube belong together. */
export function shardGeometry(src) {
  const p = src.attributes.position.array, nA = src.attributes.normal, c = src.attributes.color.array, mt = src.attributes.aMat?.array, ly = src.attributes.aLay?.array;
  const pos = [], from = [];
  const cut = (ax, ay, az, bx, by, bz, cx, cy, cz, i, deep) => {
    const ab = (ax - bx) ** 2 + (ay - by) ** 2 + (az - bz) ** 2, bc = (bx - cx) ** 2 + (by - cy) ** 2 + (bz - cz) ** 2, ca = (cx - ax) ** 2 + (cy - ay) ** 2 + (cz - az) ** 2, m = Math.max(ab, bc, ca);
    if (m <= EDGE * EDGE || deep > 9) { pos.push(ax, ay, az, bx, by, bz, cx, cy, cz); from.push(i); return; }
    if (m === ab) { const x = (ax + bx) / 2, y = (ay + by) / 2, z = (az + bz) / 2; cut(ax, ay, az, x, y, z, cx, cy, cz, i, deep + 1); cut(x, y, z, bx, by, bz, cx, cy, cz, i, deep + 1); }
    else if (m === bc) { const x = (bx + cx) / 2, y = (by + cy) / 2, z = (bz + cz) / 2; cut(ax, ay, az, bx, by, bz, x, y, z, i, deep + 1); cut(ax, ay, az, x, y, z, cx, cy, cz, i, deep + 1); }
    else { const x = (cx + ax) / 2, y = (cy + ay) / 2, z = (cz + az) / 2; cut(ax, ay, az, bx, by, bz, x, y, z, i, deep + 1); cut(x, y, z, bx, by, bz, cx, cy, cz, i, deep + 1); }
  };
  const wd = src.attributes.aWind?.array; // sprays of leaves (leafage.js) are gone in the dust: their squares would fly about uncut
  for (let i = 0; i < p.length; i += 9) if (!(wd && wd[(i / 3) * 2 + 1] >= 100 && wd[(i / 3) * 2 + 1] < 1000)) cut(p[i], p[i + 1], p[i + 2], p[i + 3], p[i + 4], p[i + 5], p[i + 6], p[i + 7], p[i + 8], i, 0);
  const V = from.length * 3, N = new Int8Array(V * 4), C = new Uint16Array(V * 3), B = new Int8Array(V * 4), MT = new Uint8Array(V), LY = new Uint8Array(V);
  const cell = (v) => Math.max(-127, Math.min(127, Math.floor(v / CELL)));
  for (let t = 0; t < from.length; t++) {
    const i = from[t], q = t * 9, x = cell((pos[q] + pos[q + 3] + pos[q + 6]) / 3), y = cell((pos[q + 1] + pos[q + 4] + pos[q + 7]) / 3), z = cell((pos[q + 2] + pos[q + 5] + pos[q + 8]) / 3), seed = ((Math.imul(x, 73) ^ Math.imul(y, 151) ^ Math.imul(z, 283)) >>> 0) % 127;
    for (let j = 0; j < 3; j++) {
      const v = t * 3 + j, s = i + j * 3; // colour and material of the corner of the uncut face (a face has one colour, or shades that do not matter in flight)
      const k = s / 3; N[v * 4] = Math.round(nA.getX(k) * 127); N[v * 4 + 1] = Math.round(nA.getY(k) * 127); N[v * 4 + 2] = Math.round(nA.getZ(k) * 127);
      for (let e = 0; e < 3; e++) { C[v * 3 + e] = Math.round(Math.min(1, Math.max(0, c[s + e])) * 65535); }
      B[v * 4] = x; B[v * 4 + 1] = y; B[v * 4 + 2] = z; B[v * 4 + 3] = seed; if (mt) MT[v] = mt[s / 3]; if (ly) LY[v] = ly[s / 3];
    }
  }
  return { V, pos, N, C, B, MT, LY };
}
/** The pieces of several houses as one geometry; aHome: the number of the house in the table of flights. */
export function joinShards(list) {
  const V = list.reduce((a, q) => a + q.shards.V, 0), P = new Float32Array(V * 3), N = new Int8Array(V * 4), C = new Uint16Array(V * 3), B = new Int8Array(V * 4), MT = new Uint8Array(V), LY = new Uint8Array(V), H = new Uint16Array(V);
  let o = 0; for (const { shards: q, slot } of list) { P.set(q.pos, o * 3); N.set(q.N, o * 4); C.set(q.C, o * 3); B.set(q.B, o * 4); MT.set(q.MT, o); LY.set(q.LY, o); H.fill(slot, o, o + q.V); o += q.V; }
  const g = new THREE.BufferGeometry(), put = (name, arr, size, norm) => g.setAttribute(name, new THREE.BufferAttribute(arr, size, norm));
  put('position', P, 3); put('normal', N, 4, true); put('color', C, 3, true); put('aBit', B, 4); put('aMat', MT, 1); put('aLay', LY, 1); put('aHome', H, 1);
  return g;
}

// one flight for the picture and for its shadow. Thrown in the direction of the blast, the side that is hit first goes first; gravity, landing, a short slide, then into the heap.
const HEAD = `attribute vec4 aBit; attribute float aHome; uniform float uFT; uniform highp sampler2D tFall; mat3 fR; vec3 fC, fP; float fS;
float fh(float n) { return fract(sin(n) * 43758.5453); }
void fallNow() {
  vec4 aFall = texelFetch(tFall, ivec2(int(aHome + 0.5), 0), 0), home = texelFetch(tFall, ivec2(int(aHome + 0.5), 1), 0); // start in seconds, direction, half the width | place
  float s = aBit.w, a = fh(s * 1.7 + 0.1), b = fh(s * 3.1 + 0.3), c = fh(s * 5.3 + 0.7), g = 5.5;
  fC = (aBit.xyz + 0.5) * ${CELL.toFixed(2)};
  float side = clamp(dot(fC.xz, aFall.yz) / aFall.w, -1.0, 1.0), t = max(0.0, uFT - aFall.x - (side * 0.5 + 0.5) * 0.16 - b * 0.1);
  vec2 v = aFall.yz * (0.5 + 0.8 * a + 0.55 * max(0.0, fC.y)) + vec2(b - 0.5, c - 0.5) * 0.7;
  float vy = 0.3 + 0.9 * c, yl = min(fC.y, 0.05 + 0.12 * a), tl = (vy + sqrt(vy * vy + 2.0 * g * max(0.0, fC.y - yl))) / g, tm = min(t, tl), late = max(0.0, t - tl);
  fP = vec3(fC.x, fC.y + vy * tm - 0.5 * g * tm * tm, fC.z); fP.xz += v * (tm + 0.12 * (1.0 - exp(-6.0 * late)));
  float w = (1.5 + 4.5 * a) * tm, co = cos(w), si = sin(w), k = 1.0 - co; vec3 x = normalize(vec3(aFall.z + (b - 0.5) * 0.9, (c - 0.5) * 0.8, -aFall.y + (a - 0.5) * 0.9));
  fR = mat3(co + x.x * x.x * k, x.y * x.x * k + x.z * si, x.z * x.x * k - x.y * si, x.x * x.y * k - x.z * si, co + x.y * x.y * k, x.z * x.y * k + x.x * si, x.x * x.z * k + x.y * si, x.y * x.z * k - x.x * si, co + x.z * x.z * k);
  fS = uFT < aFall.x ? 0.0 : 1.0 - smoothstep(0.3, 1.1, late);
  fP += home.xyz;
}
`;
const MOVE = 'transformed = fP + fR * ((transformed - fC) * fS);';

const BATCH = 16, HOMES = 1024; // houses per drawing; most houses one bomb can take
export function createShards(root) {
  const time = { value: 0 }, table = new Float32Array(HOMES * 8), flights = new THREE.DataTexture(table, HOMES, 2, THREE.RGBAFormat, THREE.FloatType), list = { value: flights };
  const reset = () => { table.fill(0); for (let i = 0; i < HOMES; i++) { table[i * 4] = 1e9; table[i * 4 + 3] = 1; } flights.needsUpdate = true; }; reset();
  const base = PL.windMaterial(), wind = base.onBeforeCompile;
  base.onBeforeCompile = (sh, r) => {
    wind(sh, r); sh.uniforms.uFT = time; sh.uniforms.tFall = list;
    sh.vertexShader = HEAD + sh.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n fallNow(); objectNormal = fR * objectNormal;')
      .replace('#include <project_vertex>', `${MOVE}\n #ifdef HQ_TURN\n vHqI = vHqI * fR;\n #endif\n #include <project_vertex>`);
  };
  base.customProgramCacheKey = () => 'shards';
  const mat = hqMatAttr(base, true), depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  depth.onBeforeCompile = (sh) => { sh.uniforms.uFT = time; sh.uniforms.tFall = list; sh.vertexShader = HEAD + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n fallNow(); ${MOVE}`); };
  depth.customProgramCacheKey = () => 'shardsDepth';
  const make = (g) => { g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e4); const m = new THREE.InstancedMesh(g, mat, 1); m.boundingSphere = g.boundingSphere.clone(); /* given, not worked out: three.js asks for it when the numbers are already gone (free) */ m.setMatrixAt(0, new THREE.Matrix4()); m.customDepthMaterial = depth; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; root.add(m); return m; };
  // one invisible piece is always drawn: so the shaders are translated while the match loads (or the graphics mode changes), not in the middle of the blast
  const seed = make(joinShards([{ shards: { V: 3, pos: [0, 0, 0, 0, 0, 0, 0, 0, 0], N: new Int8Array(12), C: new Uint16Array(9), B: new Int8Array(12), MT: new Uint8Array(3), LY: new Uint8Array(3) }, slot: HOMES - 1 }]));
  const slotOf = new Map(), homes = new Map(); let queue = null, bomb = null, open = [], batches = [], used = 0; // slotOf: house -> number in the table; homes: number -> its drawing (missing: not ready yet)
  const near = (hb) => { const o = hb.isLOD ? hb.levels[hb.levels.length - 1].object : hb; let m = null; o.traverse((q) => { if (!m && q.isMesh && q.geometry.attributes.color) m = q; }); return m; };
  const free = function () { this.array = null; }; // the graphics card has it now
  const clear = () => { for (const b of batches) { root.remove(b.m); b.m.geometry.dispose(); b.m.dispose(); } if (slotOf.size) reset(); batches = []; open = []; slotOf.clear(); homes.clear(); queue = null; used = 0; };
  function close() { // the cut houses so far become one drawing. It is drawn once as nothing (every piece has size 0): so it is on the graphics card before it is needed
    if (!open.length) return;
    const m = make(joinShards(open)), b = { m, fresh: true, until: -1 }; for (const k of Object.keys(m.geometry.attributes)) m.geometry.attributes[k].onUpload(free);
    batches.push(b); for (const q of open) homes.set(q.slot, b); open = [];
  }
  function bake(it) {
    const from = near(it.hb); if (!from || used >= HOMES - 1) return;
    const shards = shardGeometry(from.geometry), slot = used++, p = it.hb.position, g = from.geometry; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox;
    table[slot * 4 + 3] = Math.max(0.1, Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2); table.set([p.x, p.y, p.z, 0], (HOMES + slot) * 4); flights.needsUpdate = true;
    slotOf.set(it, slot); open.push({ shards, slot }); if (open.length >= BATCH) close();
  }
  return {
    /** Before the houses are drawn. tick: of the battle; nukes: b.nukes. */
    frame(tick, nukes, items) {
      time.value = tick / 60;
      for (const b of batches) { if (b.fresh) { b.fresh = false; b.m.visible = false; } else b.m.visible = b.until >= time.value; }
      const n = PERF.on ? null : (nukes ?? []).find((q) => tick >= q.tick && tick < q.tick + Math.round((NUKE.delay + NUKE.wave.r / NUKE.wave.speed + FALL_SECS + 1) * 60)) ?? null;
      if (n !== bomb) { bomb = n; clear(); }
      if (!n) return;
      if (!queue) { const far = (it) => Math.hypot(it.c.x - n.x, it.c.y - n.y); queue = items.filter((it) => !it.c.dead && far(it) - Math.max(it.c.hw, it.c.hh) < NUKE.wave.r).sort((a, b) => far(b) - far(a)); } // taken from the end: the nearest first
      const end = performance.now() + BUDGET;
      while (queue.length && performance.now() < end) { const it = queue.pop(); if (!it.c.dead) bake(it); }
      if (!queue.length) close();
    },
    /** Shows house `it` falling for the time `age` (seconds). False: it has no pieces. */
    play(it, c, age) {
      const slot = slotOf.get(it), b = homes.get(slot); if (!b || age > FALL_SECS) return false;
      const t0 = Math.fround(c.dieTick / 60);
      if (table[slot * 4] !== t0) { table[slot * 4] = t0; table[slot * 4 + 1] = Math.cos(c.wv); table[slot * 4 + 2] = Math.sin(c.wv); flights.needsUpdate = true; b.until = Math.max(b.until, t0 + FALL_SECS); }
      b.fresh = false; b.m.visible = true; return true;
    },
    dispose() { clear(); root.remove(seed); seed.geometry.dispose(); seed.dispose(); flights.dispose(); mat.dispose(); base.dispose(); depth.dispose(); hqForget(mat); },
  };
}
