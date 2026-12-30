// ost/river.js - the river through the middle of the town (Bene 30.12.2026): slow brown water between sloped concrete banks, earth and reeds outside the town, and the
// three bridges: arches under the avenue, a riveted steel bridge in the middle, plain beams under the back road. Where they lie: plan.js. The ground leaves the river
// out (ground.js); the deck of a bridge is the ground itself, with the road painted on it, here is only what carries it. Metres, x east, z south, y up.
import * as THREE from 'three';
import { rng, pick } from './kit.js';
import { plainTex } from './tex.js';
import { RIVER, BEND, BRIDGES, riverX } from './plan.js';

const n = (v) => v.toFixed(2);
/** riverX(z) of plan.js for a shader. */
export const RIVER_GLSL = `float riverX(float z){ float x = ${n(BEND[0][1])}; ${BEND.slice(1).map(([z, x], i) => `x = mix(x, ${n(x)}, smoothstep(${n(BEND[i][0])}, ${n(z)}, z));`).join(' ')} return x; }`;
/** 1 where the ground is cut away for the river. */
export const RIVER_CUT = `float riverCut(vec2 p){ float b = step(abs(p.x - riverX(p.y)), ${n(RIVER.bank)}); ${BRIDGES.map((b) => `b *= step(${n(b.hw)}, abs(p.y - ${n(b.z)}));`).join(' ')} return b; }`;
/** The banks are paved between these two (z); beyond them they are earth. */
const PAVED = [-236, 322];

const T = { value: 0 };
export const waterTick = (t) => { T.value = t; };
export function materials(mats, std) {
  mats.bank = std(plainTex('mud', '#4d4538', { strength: 0.9 })); mats.quay = std(plainTex('slabs', '#77756d', { strength: 0.9 }));
  mats.water = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.1, metalness: 0.55 }); mats.water.userData.noShadow = true;
  mats.water.onBeforeCompile = (sh) => {
    sh.uniforms.uT = T;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vW; uniform float uT; ${RIVER_GLSL}
float wh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float wn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(wh(i), wh(i + vec2(1., 0.)), f.x), mix(wh(i + vec2(0., 1.)), wh(i + 1.), f.x), f.y); }
float wave(vec2 p){ return .55 * wn(p * vec2(.32, .2) - vec2(0., uT * .22)) + .28 * wn(p * vec2(.9, .55) + vec2(uT * .12, -uT * .5)) + .13 * wn(p * 2.3 - vec2(uT * .3, uT * .9)); }`)
      .replace('#include <map_fragment>', `
vec2 wp = vec2(vW.x - riverX(vW.z), vW.z); float side = abs(wp.x) / ${n(RIVER.water)}, far = smoothstep(.12, .9, length(fwidth(vW.xz)));
float slick = wn(vec2(wp.x * .22 + wn(wp * .03) * 4., wp.y * .016 - uT * .012)), silt = wn(wp * .045 + 7.);
vec3 wcol = mix(vec3(.050, .056, .050), vec3(.092, .086, .064), silt * .7 + .3 * smoothstep(.72, 1., side)); wcol *= .8 + .45 * slick;
float scum = smoothstep(.80, .99, side + (wn(wp * 1.7 - vec2(0., uT * .1)) - .5) * .16) * smoothstep(.45, .75, wn(vec2(wp.x * 1.2, wp.y * .5))); wcol = mix(wcol, vec3(.17, .155, .11), scum * .55);
diffuseColor.rgb = wcol; float we = .35, w0 = wave(wp); vec3 wN = normalize(vec3((w0 - wave(wp + vec2(we, 0.))) * .55 * (1. - far * .8), 1., (w0 - wave(wp + vec2(0., we))) * .55 * (1. - far * .8)));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(.08, .3, slick) + scum * .5;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = .5 * (1. - scum); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12, .13, .125), metalnessFactor);')
      .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(wN, 0.)).xyz);');
  };
  mats.water.customProgramCacheKey = () => 'ostwater';
}

const deckAt = (z, m = 0) => BRIDGES.some((b) => Math.abs(z - b.z) < b.hw + m);
/** Steel lattice between two points: a bar w wide. */
const bar = (K, a, b, w, col) => K.tube('steelGreen', a, b, w * 0.72, w * 0.72, 4, { col });

export function buildRiver(C, seed = 5) {
  const { K } = C, r = rng(seed), Y = RIVER.y, W = RIVER.water, B = RIVER.bank, FOOT = Y - 0.6;
  // ---- the water, then both banks in lengths of 8 m that follow the bend ----
  const cuts = [...PAVED, ...BRIDGES.flatMap((q) => [q.z - q.hw, q.z + q.hw])]; for (let z = -1400; z <= 1400; z += Math.abs(z) < 440 ? 8 : 40) if (!cuts.some((q) => Math.abs(q - z) < 1.5)) cuts.push(z); cuts.sort((p, q) => p - q);
  for (let i = 0; i < cuts.length - 1; i++) {
    const z = cuts[i], z1 = cuts[i + 1], mid = (z + z1) / 2, a = riverX(z), b = riverX(z1), paved = mid > PAVED[0] && mid < PAVED[1], under = deckAt(mid);
    K.quad('water', [b - B, Y, z1], [b + B, Y, z1], [a + B, Y, z], [a - B, Y, z], [0, 0, 1, 1]);
    for (const s of [-1, 1]) {
      const P = (o, y, q) => [riverX(q) + s * o, y, q], face = (mat, o0, y0, o1, y1, col, sc) => { const p = [P(o0, y0, z), P(o1, y1, z), P(o1, y1, z1), P(o0, y0, z1)], l = Math.hypot(o1 - o0, y1 - y0) / sc, uv = [z / sc, 0, z / sc, l, z1 / sc, l, z1 / sc, 0]; if (s < 0) K.quad(mat, p[0], p[1], p[2], p[3], uv, col); else K.quad(mat, p[3], p[2], p[1], p[0], [uv[6], uv[7], uv[4], uv[5], uv[2], uv[3], uv[0], uv[1]], col); };
      const t = 0.78 + r() * 0.3, d = 0.4 + r() * 0.12;
      if (paved) {
        face('quay', W + 1.2, FOOT, B - 1.1, -0.35, [t, t, t * 0.98], 3.2); if (!under) { face('concrete', B - 1.1, -0.35, B - 1.1, 0.28, [t * 0.9, t * 0.9, t * 0.88], 3); face('concrete', B - 1.1, 0.28, B + 0.3, 0.28, [t, t, t], 3); face('concrete', B + 0.3, 0.28, B + 0.3, -0.05, [t * 0.8, t * 0.8, t * 0.8], 3); }
        face('quay', W + 1.1, FOOT + 0.05, W + 2.35, Y + 0.45, [d, d * 1.04, d * 0.86], 3.2); // the dark line the water leaves
      } else { const w1 = 1.5 + r() * 1.5; face('bank', W - 1.5, FOOT, B - 4 + w1 * 0.3, -1.7, [t, t, t], 4); face('bank', B - 4 + w1 * 0.3, -1.7, B + 0.9, -0.03, [t * 1.1, t * 1.08, t], 4); }
    }
  }
  // steps down to the water, the outfalls of the drains, the railing along the top
  for (const [s, z] of [[-1, 96], [1, 74], [-1, -20], [1, -70], [-1, -104], [-1, 236], [1, 188]]) for (let i = 0; i < 15; i++) { const o = B - 0.9 - i * 0.42, y = -0.05 - i * 0.295; K.box('concrete', riverX(z) + s * o, y - 0.5, z, 0.44, 0.52, 3, { col: [0.86, 0.86, 0.84] }); }
  for (const [s, z] of [[-1, 60], [1, 8], [1, -96], [-1, -60], [1, 226], [-1, 180], [1, -206]]) { const x = riverX(z); K.tube('concrete', [x + s * (B - 2.2), -2.5, z], [x + s * (W + 2.4), -2.9, z], 0.85, 0.85, 12, { caps: true }); K.tube('room', [x + s * (W + 2.5), -2.9, z], [x + s * (W + 2.39), -2.9, z], 0.66, 0.66, 12, { caps: true, col: [0.02, 0.02, 0.02] }); K.quad('quay', ...((q) => (s > 0 ? q : q.reverse()))([[x + s * (W + 1.1), FOOT + 0.12, z - 0.5], [x + s * (W + 1.1), FOOT + 0.12, z + 0.6], [x + s * (W + 2.6), -3.15, z + 0.4], [x + s * (W + 2.6), -3.15, z - 0.4]]), [0, 0, 1, 1], [0.2, 0.21, 0.17]); }
  for (const s of [-1, 1]) for (let z = PAVED[0]; z < PAVED[1]; z += 3) {
    if (deckAt(z, 1.5) || deckAt(z + 3, 1.5) || r() < 0.05) continue; const x = riverX(z) + s * (B - 0.35), x1 = riverX(z + 3) + s * (B - 0.35), c = 0.75 + r() * 0.3, col = [0.3 * c, 0.34 * c, 0.33 * c], lean = r() < 0.06 ? (r() - 0.5) * 0.7 : 0;
    K.box('paint', x, 0.28, z, 0.09, 1.0, 0.09, { col }); for (const h of [0.62, 1.22]) K.tube('paint', [x, h, z], [x1 + lean, h - Math.abs(lean) * 0.4, z + 3], 0.03, 0.03, 4, { col });
  }
  // ---- the bridges ----
  for (const b of BRIDGES) {
    const x = riverX(b.z), E = B + 1.2, side = [b.z - b.hw, b.z + b.hw];
    if (b.kind === 'stone') { // three shallow arches between two piers, a parapet with lamp posts at its ends
      const spans = [[-E, -14.4], [-12, 12], [14.4, E]], pier = (px) => { K.box('concrete', x + px, FOOT, b.z, 2.4, -FOOT - 0.06, b.hw * 2 - 0.2, { s: 4 }); for (const s of [-1, 1]) K.tube('concrete', [x + px, FOOT, b.z + s * b.hw], [x + px, -1.6, b.z + s * b.hw], 1.5, 1.35, 10, { caps: true, s: 3 }); };
      pier(-13.2); pier(13.2);
      for (const [a, c] of spans) { const N = 14, arch = (t) => -0.95 - 3.4 * Math.abs(2 * t - 1) ** 2.4; for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 1) / N, x0 = x + a + (c - a) * t0, x1 = x + a + (c - a) * t1, y0 = arch(t0), y1 = arch(t1);
        K.quad('quay', [x0, y0, side[1]], [x1, y1, side[1]], [x1, 0.02, side[1]], [x0, 0.02, side[1]], [x0 / 3, y0 / 3, x1 / 3, y1 / 3, x1 / 3, 0, x0 / 3, 0]); K.quad('quay', [x1, y1, side[0]], [x0, y0, side[0]], [x0, 0.02, side[0]], [x1, 0.02, side[0]], [-x1 / 3, y1 / 3, -x0 / 3, y0 / 3, -x0 / 3, 0, -x1 / 3, 0]);
        K.quad('concrete', [x0, y0, side[0]], [x1, y1, side[0]], [x1, y1, side[1]], [x0, y0, side[1]], [0, 0, 1, 6], [0.5, 0.5, 0.48]); } }
      for (const s of [-1, 1]) { const z = b.z + s * (b.hw - 0.2); K.box('concrete', x, -0.15, b.z + s * (b.hw + 0.12), 2 * E, 0.3, 0.5, { no: '', s: 3 }); for (let px = -E + 1.2; px < E - 1; px += 2.4) { if (r() < 0.05) continue; K.box('concrete', x + px, 0.15, z, 2.05, 0.75, 0.16, { col: [0.86, 0.85, 0.8] }); K.box('concrete', x + px + 1.2, 0, z, 0.34, 1.02, 0.34); } K.box('concrete', x, 0.9, z, 2 * E, 0.16, 0.32, { no: '', s: 3 });
        for (const px of [-E, -13.2, 13.2, E]) { K.box('concrete', x + px, 0, z, 1.1, 1.7, 1.1, { s: 2 }); K.box('concrete', x + px, 1.7, z, 1.35, 0.18, 1.35, { no: '' }); K.tube('paint', [x + px, 1.88, z], [x + px, 5.2, z], 0.09, 0.06, 6, { col: [0.22, 0.25, 0.24] }); K.tube('paint', [x + px, 5.2, z], [x + px, 5.75, z], 0.2, 0.26, 8, { caps: true, col: [0.62, 0.62, 0.56] }); } }
    } else {
      const deck = b.kind === 'steel' ? 'steelGreen' : 'concrete'; K.box(deck, x, -1.0, b.z, 2 * E, 0.94, b.hw * 2, { no: 't', s: 4 });
      for (const px of [-14, 14]) { K.box('concrete', x + px, -1.9, b.z, 2, 0.9, b.hw * 2 - 0.6, { s: 3, no: '' }); for (const q of b.kind === 'steel' ? [-3.4, 3.4] : [-4, 0, 4]) K.tube('concrete', [x + px, FOOT, b.z + q], [x + px, -1.8, b.z + q], 0.85, 0.75, 10, { s: 3 }); }
      for (const px of [-E, E]) K.box('concrete', x + px, FOOT + 2, b.z, 1.6, -FOOT - 2.1, b.hw * 2 + 1.4, { s: 3 });
      if (b.kind === 'steel') { // two riveted lattice girders, tied together over the road
        const H = 5.4, st = 4.12, m = Math.round((2 * E) / st), top = (i) => (i <= 0 || i >= m ? 0.9 : H);
        for (const s of [-1, 1]) { const z = b.z + s * (b.hw - 0.22), X = (i) => x - E + (i * 2 * E) / m, tone = () => { const v = 0.75 + r() * 0.35; return r() < 0.14 ? [0.62 * v, 0.42 * v, 0.3 * v] : [v, v, v]; };
          for (let i = 0; i < m; i++) { bar(K, [X(i), 0.35, z], [X(i + 1), 0.35, z], 0.3, tone()); bar(K, [X(i), top(i), z], [X(i + 1), top(i + 1), z], 0.3, tone()); if (i) bar(K, [X(i), 0.35, z], [X(i), top(i), z], 0.2, tone()); if (i && i < m - 1) { const f = i < m / 2; bar(K, [X(i), f ? 0.35 : H, z], [X(i + 1), f ? H : 0.35, z], 0.15, tone()); }
            K.tube('rust', [X(i), 1.1, z - s * 0.2], [X(i + 1), 1.1, z - s * 0.2], 0.03, 0.03, 4); } }
        for (let i = 2; i < m - 1; i += 4) { const X = x - E + (i * 2 * E) / m; bar(K, [X, H, side[0] + 0.2], [X, H, side[1] - 0.2], 0.2); }
      } else for (const s of [-1, 1]) { const z = b.z + s * (b.hw - 0.2); K.box('concrete', x, 0, z, 2 * E, 0.25, 0.4, { s: 3 }); for (let px = -E; px < E; px += 2.2) { const gone = r() < 0.07; K.box('rust', x + px, 0.25, z, 0.1, 0.95, 0.1, {}); if (!gone) for (const h of [0.6, 1.16]) K.tube('rust', [x + px, h, z], [x + px + 2.2, h, z], 0.035, 0.035, 4); } }
    }
    for (const px of [-14, 14]) for (let i = 0; i < 5; i++) { const s = 0.4 + r() * 0.9; K.box(pick(r, ['concrete', 'wood', 'rust']), x + px + (r() - 0.5) * 3, Y - 0.12, b.z - b.hw - 1.6 - r() * 1.5, s * 1.8, 0.24, s * 0.5, { no: 'b' }); } // driftwood caught at the piers (the water comes from the north)
  }
  // ---- what lies on the water: a sunk barge, rowing boats, a landing stage ----
  const bargeZ = -92, bx = riverX(bargeZ) + 22; K.push(bx, Y, bargeZ, Math.PI / 2 + 0.12); hull(K, 27, 6.4, 1.3, [0.42, 0.3, 0.24], 'rust'); K.box('rust', 0, 0.35, 0, 17, 0.1, 4.6, { col: [0.35, 0.28, 0.24] }); K.box('paint', -10.2, 1.0, 0, 3.6, 2.3, 3.6, { col: [0.52, 0.5, 0.44] }); K.box('paint', -10.2, 3.3, 0, 4.1, 0.12, 4.1, { no: '', col: [0.36, 0.2, 0.16] }); for (const q of [-1.1, 0, 1.1]) K.box('glass', -8.38, 2.1, q, 0.05, 0.75, 0.8, {}); K.tube('rust', [-11, 3.4, 0], [-11, 5.6, 0], 0.05, 0.04, 5); for (let i = 0; i < 9; i++) K.box('tyre', -6 + i * 1.7 + r(), 0.4, (r() - 0.5) * 3, 1 + r() * 1.4, 0.4 + r(), 1 + r(), { col: [1.8, 1.7, 1.5] }); K.pop();
  for (const [s, z, t, sunk] of [[-1, 92, 0.2, 0], [-1, 101, -0.3, 0.32], [1, 192, 1.4, 0], [-1, -14, 0.1, 0.1], [1, -76, 0.4, 0]]) { K.push(riverX(z) + s * (W - 2.2), Y - sunk, z, Math.PI / 2 + t); hull(K, 4.4, 1.5, 0.45, pick(r, [[0.3, 0.42, 0.46], [0.42, 0.44, 0.34], [0.5, 0.34, 0.26]]), 'paint'); for (const q of [-0.8, 0.7]) K.box('wood', q, 0.22, 0, 0.3, 0.05, 1.2, { no: '' }); K.pop(); }
  for (const [s, z] of [[-1, 226], [1, 64]]) { const x = riverX(z); for (let i = 0; i < 11; i++) if (r() > 0.08) K.box('wood', x + s * (W + 1.5 - i * 0.75), Y + 0.45, z, 0.7, 0.07, 2.2, { no: '', col: [0.7, 0.68, 0.62].map((v) => v * (0.75 + r() * 0.35)) }); for (let i = 0; i < 4; i++) for (const q of [-1, 1]) K.tube('wood', [x + s * (W + 1 - i * 2.3), FOOT, z + q], [x + s * (W + 1 - i * 2.3), Y + 0.7 + r() * 0.4, z + q], 0.11, 0.1, 6); }

}
/** The shell of a boat along x, lying in the water at y = 0: l long, w wide, h above the water. */
function hull(K, l, w, h, col, mat) {
  const N = 10, half = (t) => (w / 2) * Math.min(1, (1 - Math.abs(2 * t - 1) ** (l > 10 ? 9 : 3)) + 0.06), S = Array.from({ length: N + 1 }, (_, i) => { const t = i / N; return [-l / 2 + l * t, half(t), h * (1 + 0.35 * Math.abs(2 * t - 1) ** 3)]; });
  for (let i = 0; i < N; i++) { const [x0, w0, h0] = S[i], [x1, w1, h1] = S[i + 1], dark = col.map((v) => v * 0.6);
    K.quad(mat, [x0, -0.4, w0 * 0.8], [x1, -0.4, w1 * 0.8], [x1, h1, w1], [x0, h0, w0], [x0 / 3, 0, x1 / 3, h / 2], col); K.quad(mat, [x1, -0.4, -w1 * 0.8], [x0, -0.4, -w0 * 0.8], [x0, h0, -w0], [x1, h1, -w1], [x0 / 3, 0, x1 / 3, h / 2], col);
    K.quad(mat, [x1, 0.08, w1 * 0.8], [x0, 0.08, w0 * 0.8], [x0, h0, w0 - 0.06], [x1, h1, w1 - 0.06], [0, 0, 1, 1], dark); K.quad(mat, [x0, 0.08, -w0 * 0.8], [x1, 0.08, -w1 * 0.8], [x1, h1, -w1 + 0.06], [x0, h0, -w0 + 0.06], [0, 0, 1, 1], dark); K.quad(mat, [x0, 0.08, w0 * 0.82], [x1, 0.08, w1 * 0.82], [x1, 0.08, -w1 * 0.82], [x0, 0.08, -w0 * 0.82], [0, 0, 1, 1], dark);
  }
}
