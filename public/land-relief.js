// land-relief.js - hills, ridges and small rocky mountains in the land round the field (Bene, 29.12.2026). Looks only: the field itself stays flat, no rule knows the land outside it.
// landHeight(HX, HZ, seed) says how high the land lies at a place; everything the themes put there (woods, farms, fields, wind turbines, rocks) asks it, so that nothing floats or sinks in.
// reliefMesh() draws it. Units of the field group (100 field units = 1). Behind the scenery the hills run on into the grid of sim-edge.js and sink to its level.
import * as THREE from 'three';

/** from/full: how far outside the field the land starts to rise and is at its full height; sink/flat: where it goes down again to the level of the grid; road: the avenue (x = 0) keeps its valley. */
export const RELIEF = { from: 4, full: 17, sink: 84, flat: 103, road: [4.5, 15], cell: 1.9, roll: 3.2 };
const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const hash = (x, y, s) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), u = ss(0, 1, x - i), v = ss(0, 1, y - j), a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
const fbm = (x, y, s) => noise(x, y, s) * 0.55 + noise(x * 2.1, y * 2.1, s + 1) * 0.29 + noise(x * 4.3, y * 4.3, s + 2) * 0.16;
/** How far a place lies outside the field. */
export const beyond = (x, z, HX, HZ) => Math.hypot(Math.max(Math.abs(x) - HX, 0), Math.max(Math.abs(z) - HZ, 0));

/** h(x, z): height of the land over the plain. flats: [x, z, radius] of places that stay level (blocks of flats). h.peaks: the mountains [x, z, radius, height]. */
export function landHeight(HX, HZ, seed = 1, flats = []) {
  let n = 0; const r = (a, b) => a + hash(++n, 7, seed) * (b - a), peaks = [], P = 4 * (HX + HZ), count = Math.round(P / 21);
  for (let i = 0; i < count; i++) { // evenly round the field, every third one a mountain, the others broad hills
    const o = i % 3 === 0 ? r(30, 60) : r(15, 66); let s = ((i + r(0.15, 0.85)) / count) * P, x, z;
    if (s < 2 * HX) { x = s - HX; z = HZ + o; } else if ((s -= 2 * HX) < 2 * HZ) { x = HX + o; z = HZ - s; } else if ((s -= 2 * HZ) < 2 * HX) { x = HX - s; z = -HZ - o; } else { x = -HX - o; z = s - 2 * HX - HZ; }
    const big = i % 3 === 0; peaks.push([x, z, big ? r(14, 22) : r(9, 18), big ? r(7, 12) : r(2.2, 5), r(0, 3.14), r(0.6, 0.95), big]);
  }
  const h = (x, z) => {
    const d = beyond(x, z, HX, HZ); if (d <= RELIEF.from || d >= RELIEF.flat) return 0;
    let v = Math.max(0, fbm(x / 15, z / 15, seed) - 0.36) * RELIEF.roll * 2.7;
    for (const [px, pz, rad, top, turn, slim, big] of peaks) {
      const dx = x - px, dz = z - pz; if (Math.abs(dx) > rad * 1.5 || Math.abs(dz) > rad * 1.5) continue;
      const c = Math.cos(turn), s = Math.sin(turn), warp = (fbm(x / 7, z / 7, seed + 9) - 0.5) * 0.55, q = Math.hypot((dx * c + dz * s), (dz * c - dx * s) / slim) / rad + warp * 0.6; if (q >= 1) continue; // a rounded top, no point
      const t = 1.09 - Math.sqrt(Math.max(0, q) ** 2 + 0.0081) - 0.0005; // a hill is round, a mountain has ridges running down from its top
      v += big ? top * (t * t * 0.75 + t * 0.25) * (0.5 + 0.85 * (1 - Math.abs(fbm(x / 6.5, z / 6.5, seed + 20) * 2 - 1) * 1.7)) * ss(0, 0.25, t) : top * t * t * (3 - 2 * t);
    }
    let k = ss(RELIEF.from, RELIEF.full, d) * (1 - ss(RELIEF.sink, RELIEF.flat, d)) * ss(RELIEF.road[0], RELIEF.road[1], Math.abs(x));
    for (const [fx, fz, fr] of flats) k *= ss(fr, fr + 12, Math.hypot(x - fx, z - fz));
    return v * k;
  };
  h.peaks = peaks;
  h.slope = (x, z, e = 0.8) => Math.hypot(h(x + e, z) - h(x - e, z), h(x, z + e) - h(x, z - e)) / (2 * e);
  /** The lowest ground under something as wide as r: a house stands on it without a gap on the downhill side. */
  h.low = (x, z, r = 0.8) => Math.min(h(x, z), h(x - r, z - r), h(x + r, z - r), h(x - r, z + r), h(x + r, z + r));
  return h;
}

const ROCK_V = 'attribute float aRock; varying float vRock; varying vec3 vRk;\n', ROCK_F = `varying float vRock; varying vec3 vRk; uniform vec3 uRockA, uRockB, uDry;
 float rkH(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
 float rkN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(rkH(i), rkH(i + vec3(1, 0, 0)), f.x), mix(rkH(i + vec3(0, 1, 0)), rkH(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(rkH(i + vec3(0, 0, 1)), rkH(i + vec3(1, 0, 1)), f.x), mix(rkH(i + vec3(0, 1, 1)), rkH(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
`;
/** The ground wears the tile of the plain; steep places show rock, high ones are drier. m: its material (Lambert with the tile, after detailize); look: { a, b: light and dark rock, dry: tint of high ground } as hex. */
function rocky(m, look) {
  const old = m.onBeforeCompile, key = m.customProgramCacheKey; m.userData.simGround = true;
  m.onBeforeCompile = (sh, r) => {
    old?.call(m, sh, r); for (const [k, v] of [['uRockA', look.a], ['uRockB', look.b], ['uDry', look.dry]]) sh.uniforms[k] = { value: new THREE.Color(v) };
    sh.vertexShader = ROCK_V + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRock = aRock; vRk = position;');
    sh.fragmentShader = ROCK_F + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
 { float n = rkN(vRk * 0.55) * 0.6 + rkN(vRk * vec3(1.7, 2.6, 1.7)) * 0.4; diffuseColor.rgb *= 1.0 - 0.34 * smoothstep(0.1, 0.5, vRock) + 0.1 * smoothstep(0.6, 3.0, vRk.y); /* slopes a little darker: the shape reads from above, too */
   diffuseColor.rgb = mix(diffuseColor.rgb, uDry * (0.8 + 0.4 * n), smoothstep(1.5, 8.0, vRk.y) * 0.45);
   float on = smoothstep(0.42, 0.62, vRock + (n - 0.5) * 0.55), seam = rkN(vec3(vRk.x * 0.5, vRk.y * 3.4 + n, vRk.z * 0.5)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(uRockB, uRockA, smoothstep(0.25, 0.75, seam * 0.65 + n * 0.35)), on); }`);
  };
  m.customProgramCacheKey = () => (key ? key.call(m) : '') + '|rock'; return m;
}
/** One mesh for the whole land round the field, in blocks the camera can skip. h: landHeight(); py: height of the plain; mat: its material (see rocky). */
export function reliefMesh(h, HX, HZ, py, mat, look, rep = 70) {
  const g = new THREE.Group(), C = RELIEF.cell, ex = HX + RELIEF.flat, ez = HZ + RELIEF.flat, NX = Math.ceil((2 * ex) / C), NZ = Math.ceil((2 * ez) / C), W1 = NX + 1, H = new Float32Array(W1 * (NZ + 1)), X = (i) => -ex + i * C, Z = (j) => -ez + j * C, B = 26; rocky(mat, look);
  for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) H[j * W1 + i] = h(X(i), Z(j));
  const at = (i, j) => H[Math.min(NZ, Math.max(0, j)) * W1 + Math.min(NX, Math.max(0, i))];
  for (let bj = 0; bj < NZ; bj += B) for (let bi = 0; bi < NX; bi += B) {
    const pos = [], nor = [], uv = [], rock = [], idx = [], id = new Map();
    const vert = (i, j) => { const key = j * W1 + i; let v = id.get(key); if (v !== undefined) return v; v = id.size; id.set(key, v); const x = X(i), z = Z(j), y = at(i, j), sx = (at(i + 1, j) - at(i - 1, j)) / (2 * C), sz = (at(i, j + 1) - at(i, j - 1)) / (2 * C), l = Math.hypot(sx, 1, sz); pos.push(x, y - 0.02, z); nor.push(-sx / l, 1 / l, -sz / l); uv.push(((x / 1100 + 1) / 2), ((-z / 1100 + 1) / 2)); rock.push(Math.min(1, Math.hypot(sx, sz) * 0.62 + Math.max(0, y - 7) * 0.03)); return v; };
    for (let j = bj; j < Math.min(NZ, bj + B); j++) for (let i = bi; i < Math.min(NX, bi + B); i++) { if (Math.max(at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)) < 0.02) continue; const a = vert(i, j), b = vert(i + 1, j), c = vert(i, j + 1), d = vert(i + 1, j + 1); if (Math.abs(at(i, j) - at(i + 1, j + 1)) < Math.abs(at(i + 1, j) - at(i, j + 1))) idx.push(a, c, d, a, d, b); else idx.push(a, c, b, b, c, d); }
    if (!idx.length) continue;
    const q = new THREE.BufferGeometry(); for (const [n, l, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['aRock', rock, 1]]) q.setAttribute(n, new THREE.Float32BufferAttribute(l, s)); q.setIndex(idx);
    const m = new THREE.Mesh(q, mat); m.position.y = py; m.receiveShadow = true; g.add(m);
  }
  return g;
}
