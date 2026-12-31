// ground-paint.js - the painted ground of a map in the picture (map-ground.js): one more skin over the sand that shows the materials where they are painted.
// One small picture holds which materials lie at every point (read point by point), one stack of pictures the materials themselves; only the materials a map uses are drawn and sent to the graphics card.
import * as THREE from 'three';
import { WS } from './models3d.js';
import { detailize } from './desert3d.js';
import { GROUNDS, GP, BLOCK, SPAN, unpack } from './map-ground.js';
import { groundPixels, groundPlain, TN } from './ground-tex.js';

const N = BLOCK * BLOCK;
/** Whoever draws the ground of a painted map gives it this renderOrder; the paint comes one later. */
export const GROUND_ORDER = -2;
export function createGroundPaint() {
  const seen = new Map(), order = []; let cols = 0, rows = 0, index = null, stack = null;
  const U = { tGrW: { value: null }, tGrC: { value: null }, uGrS: { value: new Float32Array(64).fill(1) }, uGrN: { value: new THREE.Vector2() } };
  // Mixed with the sand below but drawn among the solid things (custom blending, not `transparent`), right after the ground (GROUND_ORDER) and before the roads: drawn later its offset swallowed every road seen from far away.
  const mat = detailize(new THREE.MeshLambertMaterial({ vertexColors: true, blending: THREE.CustomBlending, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }), 0.45, 2.0, 55, 14, 0.25), prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (sh, r) => {
    prev(sh, r); Object.assign(sh.uniforms, U);
    sh.vertexShader = 'varying vec2 vGr;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vGr = position.xz * ${(1 / WS).toFixed(6)};`);
    sh.fragmentShader = `varying vec2 vGr; uniform highp sampler2D tGrW; uniform highp sampler2DArray tGrC; uniform float uGrS[64]; uniform vec2 uGrN;\n` + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 gx = dFdx(vGr), gy = dFdy(vGr), q = vGr / ${GP.toFixed(1)} - 0.5; 
        q += (vec2(texture2D(tDet, vGr * 0.0061).r, texture2D(tDet, vGr.yx * 0.0067 + 0.4).r) - 0.45) * 1.1; // the rims wander a little: no steps
        vec2 b = floor(q), f = q - b; ivec4 id = ivec4(0); vec4 w = vec4(0.0);
        for (int k = 0; k < 4; k++) { ivec2 o = ivec2(k & 1, k >> 1); vec4 t = texelFetch(tGrW, clamp(ivec2(b) + o, ivec2(0), ivec2(uGrN) - 1), 0) * 255.0;
          float bw = (o.x == 1 ? f.x : 1.0 - f.x) * (o.y == 1 ? f.y : 1.0 - f.y);
          for (int p = 0; p < 2; p++) { int m = int((p == 0 ? t.x : t.y) + 0.5); float s = (p == 0 ? t.z : t.w) / 63.0 * bw; if (m == 0 || s <= 0.0) continue;
            for (int j = 0; j < 4; j++) { if (id[j] == m || id[j] == 0) { id[j] = m; w[j] += s; break; } } } }
        float all = min(1.0, w.x + w.y + w.z + w.w); if (all < 0.004) discard;
        float turn = smoothstep(0.40, 0.50, texture2D(tDet, vGr * 0.00061 + 0.13).r * 0.7 + texture2D(tDet, vGr.yx * 0.0031).r * 0.3); vec3 sum = vec3(0.0); float ws = 0.0, hs = 0.0;
        for (int j = 0; j < 4; j++) { if (w[j] < 0.004) continue; float s = uGrS[id[j]]; bool loose = s < 0.0; s = abs(s); vec4 c = vec4(0.0); float o = loose ? turn : 0.0;
          if (o < 0.995) c += textureGrad(tGrC, vec3(vGr * s, float(id[j] - 1)), gx * s, gy * s) * (1.0 - o);
          if (o > 0.005) { mat2 R = mat2(0.62, 0.55, -0.55, 0.62); c += textureGrad(tGrC, vec3(R * vGr * s + 0.37, float(id[j] - 1)), R * gx * s, R * gy * s) * o; } // the same photo, turned and larger: no repeat to be seen
          float k = w[j] * (0.12 + c.a * c.a); sum += c.rgb * k; hs += c.a * k; ws += k; }
        float wide = texture2D(tDet, vGr * 0.00083).r * 0.5 + texture2D(tDet, vGr.yx * 0.0021 + 0.3).r * 0.5; // large light and dark: no repeat to be seen from above
        diffuseColor.rgb *= sum / ws * (0.72 + 0.62 * wide); diffuseColor.a = clamp(all + (hs / ws - 0.5) * 1.6 * all * (1.0 - all) * 2.0, 0.0, 1.0); }`); // high spots of the material reach further into the sand
  };
  mat.customProgramCacheKey = () => 'map-ground';
  /** The place of a material in the stack (from 1). A new one makes the stack longer. */
  const slot = (id) => { let k = order.indexOf(id); if (k < 0) k = order.push(id) - 1; return k + 1; };
  const L = TN * TN * 4; let gone = false;
  /** Every used material has its photo in the stack; until it is loaded its mean colour stands there. */
  function pictures(first) {
    if (!stack || stack.image.depth < order.length) {
      const was = stack, deep = order.length + (order.length > 2 ? 2 : 1), data = new Uint8Array(L * deep); if (was) data.set(was.image.data); first = was ? first : 0;
      stack = new THREE.DataArrayTexture(data, TN, TN, deep); stack.colorSpace = THREE.SRGBColorSpace; stack.wrapS = stack.wrapT = THREE.RepeatWrapping; stack.magFilter = THREE.LinearFilter; stack.minFilter = THREE.LinearMipmapLinearFilter; stack.generateMipmaps = true; stack.anisotropy = 8; U.tGrC.value = stack; was?.dispose();
    }
    for (let k = first; k < order.length; k++) { const id = order[k]; groundPlain(id, stack.image.data.subarray(k * L, (k + 1) * L)); groundPixels(id).then((d) => { if (gone) return; stack.image.data.set(d, k * L); stack.needsUpdate = true; }, (e) => console.warn(e.message)); }
    stack.needsUpdate = true;
  }
  return {
    mat,
    /** Takes over what has changed in the map. Returns whether there is any paint at all. */
    sync(map) {
      const g = map.ground ?? {}, c = Math.ceil(map.w / GP), r = Math.ceil(map.h / GP), n0 = order.length; let did = false;
      if (c !== cols || r !== rows) { cols = c; rows = r; seen.clear(); index?.dispose(); index = new THREE.DataTexture(new Uint8Array(c * r * 4), c, r); index.magFilter = index.minFilter = THREE.NearestFilter; U.tGrW.value = index; U.uGrN.value.set(c, r); did = true; }
      const D = index.image.data, put = (key, a) => { const x0 = Math.floor(key / 1000) * BLOCK, y0 = (key % 1000) * BLOCK; for (let j = 0; j < BLOCK && y0 + j < r; j++) for (let i = 0; i < BLOCK && x0 + i < c; i++) { const n = j * BLOCK + i, o = ((y0 + j) * c + x0 + i) * 4; if (!a) { D[o] = D[o + 1] = D[o + 2] = D[o + 3] = 0; continue; } D[o] = a[n] ? slot(a[n]) : 0; D[o + 1] = a[N + n] ? slot(a[N + n]) : 0; D[o + 2] = a[2 * N + n]; D[o + 3] = a[3 * N + n]; } did = true; };
      for (const key of [...seen.keys()]) if (!(key in g)) { put(+key, null); seen.delete(key); }
      for (const key in g) if (seen.get(key) !== g[key]) { put(+key, unpack(g[key])); seen.set(key, g[key]); }
      if (did) index.needsUpdate = true;
      if (order.length !== n0) { order.forEach((id, k) => { const g = GROUNDS[id - 1]; U.uGrS.value[k + 1] = (g.loose ? -1 : 1) / g.size; }); pictures(n0); }
      return seen.size > 0;
    },
    /** Flat pieces under the painted blocks only (a match: it has its own ground, and what is not painted costs nothing). */
    pieces(map) {
      const G = map.ground ?? {}, all = new Set(Object.keys(G).map(Number)), E = BLOCK - 1, P = [], C = [], I = [];
      for (const key of [...all]) { // paint that touches the rim of its block runs out in the next one. No two pieces overlap: the rim would be drawn twice there
        const a = unpack(G[key]), on = (i, j) => a[2 * N + j * BLOCK + i] + a[3 * N + j * BLOCK + i] > 0, bx = Math.floor(key / 1000), by = key % 1000;
        for (let dx = -1; dx < 2; dx++) for (let dy = -1; dy < 2; dy++) { if (bx + dx < 0 || by + dy < 0) continue; let hit = false; for (let t = 0; t < BLOCK && !hit; t++) hit = on(dx ? (dx > 0 ? E : 0) : t, dy ? (dy > 0 ? E : 0) : t); if (hit) all.add((bx + dx) * 1000 + by + dy); }
      }
      for (const key of all) { const x = Math.floor(key / 1000) * SPAN, y = (key % 1000) * SPAN, at = P.length / 3; if (x >= map.w || y >= map.h) continue; for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { P.push(Math.min(map.w, x + i * SPAN) * WS, 0, Math.min(map.h, y + j * SPAN) * WS); C.push(1, 1, 1); } I.push(at, at + 2, at + 1, at + 1, at + 2, at + 3); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
    },
    dispose() { gone = true; index?.dispose(); stack?.dispose(); mat.dispose(); },
  };
}
