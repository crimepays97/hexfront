// hq-tex.js - real surfaces for the buildings in the high-quality mode (HQ.on, docs/packages/hq-texturen.md).
// The world is drawn without texture coordinates (vertex colours, world-kit.js), so the pictures are laid on by position: every face is
// looked at along its strongest axis (triplanar), in the object's own space, so a falling house keeps its skin. What a face is made of
// comes from the attribute aMat (world-kit.js, world-mats.js) or, for a mesh of one material, from a number per material.
// The picture only modulates: colour detail is a ratio round 1 that multiplies the vertex colour, so palette, team colours and darkened
// (flattened, burnt) things stay; bumps tilt the normal; gloss adds a highlight of the sun.
//   hqMat(m)          makes a material able to show the surfaces (aMat decides); the shader is untouched while the mode is off
//   hqMatFor(m, id)   a copy of m for meshes that are ONE material (the bases): returns the copy
//   hqSet(on, opts)   loads the pictures on first use and switches all those materials; off frees the pictures again
// Nothing is fetched and nothing changes in the shaders until hqSet(true): the normal and the performance mode pay nothing.
import * as THREE from 'three';
import { TEX, MATS, GLASS } from './world-mats.js';

const SIZE = 1024, DIR = '/textures/hq/', KIT = 1 / (1.15 * 0.01); // world units -> kit units (Q * WS, models3d.js)
const U = { tHqC: { value: null }, tHqN: { value: null }, uHqK: { value: KIT } };
const mats = new Set(), copies = new Map();
let on = false, want = false, loading = null, anis = 8;

const f = (v) => (Number.isInteger(v) ? v + '.0' : String(v));
const arr = (name, pick) => `const float ${name}[${MATS.length}] = float[${MATS.length}](${MATS.map((m) => f(pick(m))).join(', ')});`;
const HEAD_V = (attr) => `varying vec3 vHqP; varying vec3 vHqO; ${attr ? 'attribute float aMat; varying float vHqM;' : ''}\n`;
const HEAD_F = (attr) => `uniform highp sampler2DArray tHqC; uniform highp sampler2DArray tHqN; uniform mat3 normalMatrix; uniform float uHqK; varying vec3 vHqP; varying vec3 vHqO;
${attr ? 'varying float vHqM;' : 'uniform float uHqM;'}
${arr('HQ_LAYER', (m) => m.layer)} ${arr('HQ_TILE', (m) => 1 / m.tile)} ${arr('HQ_BUMP', (m) => m.bump)}
${arr('HQ_DET', (m) => m.detail)} ${arr('HQ_GLOSS', (m) => m.gloss)} ${arr('HQ_ROUGH', (m) => m.rough)}
float hqRough = 1.0, hqGloss = 0.0, hqIsGlass = 0.0;
vec3 hqUnpack(vec4 n, float bump) { vec2 xy = (n.xy * 2.0 - 1.0) * bump; return vec3(xy, sqrt(max(0.05, 1.0 - dot(xy, xy)))); }
`;
// colour: the picture holds colour / its own mean (with the shading of its hollows), square-root packed (0.5 = 1.0, 1.0 = 4.0)
const COLOR_F = (attr) => `#include <color_fragment>
  int hqM = int(${attr ? 'vHqM' : 'uHqM'} + 0.5);
  vec3 hqNo = normalize(vHqO), hqNew = hqNo;
  if (hqM == ${GLASS}) { hqIsGlass = 1.0; hqRough = 0.12; hqGloss = 1.0; }
  else if (hqM > 0) {
    float L = HQ_LAYER[hqM], bump = HQ_BUMP[hqM];
    vec3 w = pow(abs(hqNo), vec3(8.0)); w /= (w.x + w.y + w.z);
    vec3 p = vHqP * (uHqK * HQ_TILE[hqM]);
    vec3 gx = dFdx(p), gy = dFdy(p); // the slopes are taken here, outside the branches, so the mip level is right on every pixel
    vec4 c = vec4(0.0), n = vec4(0.0); vec3 tn = vec3(0.0); float big = 0.0, ws = 0.0;
    if (w.x > 0.02) { vec4 q = textureGrad(tHqN, vec3(p.zy, L), gx.zy, gy.zy); c += textureGrad(tHqC, vec3(p.zy, L), gx.zy, gy.zy) * w.x; n += q * w.x; vec3 t = hqUnpack(q, bump); tn += vec3(t.xy + hqNo.zy, abs(t.z) * hqNo.x).zyx * w.x; big += textureGrad(tHqC, vec3(p.zy * 0.137 + 0.31, L), gx.zy * 0.137, gy.zy * 0.137).g * w.x; ws += w.x; }
    if (w.y > 0.02) { vec4 q = textureGrad(tHqN, vec3(p.xz, L), gx.xz, gy.xz); c += textureGrad(tHqC, vec3(p.xz, L), gx.xz, gy.xz) * w.y; n += q * w.y; vec3 t = hqUnpack(q, bump); tn += vec3(t.xy + hqNo.xz, abs(t.z) * hqNo.y).xzy * w.y; big += textureGrad(tHqC, vec3(p.xz * 0.137 + 0.31, L), gx.xz * 0.137, gy.xz * 0.137).g * w.y; ws += w.y; }
    if (w.z > 0.02) { vec4 q = textureGrad(tHqN, vec3(p.xy, L), gx.xy, gy.xy); c += textureGrad(tHqC, vec3(p.xy, L), gx.xy, gy.xy) * w.z; n += q * w.z; vec3 t = hqUnpack(q, bump); tn += vec3(t.xy + hqNo.xy, abs(t.z) * hqNo.z) * w.z; big += textureGrad(tHqC, vec3(p.xy * 0.137 + 0.31, L), gx.xy * 0.137, gy.xy * 0.137).g * w.z; ws += w.z; }
    c /= ws; n /= ws; big /= ws;
    vec3 ratio = c.rgb * c.rgb * 4.0;
    ratio *= mix(1.0, big * big * 4.0, 0.3); // the same picture seven times larger, faint: no two stretches of a wall look alike
    diffuseColor.rgb *= mix(vec3(1.0), ratio, HQ_DET[hqM]);
    hqNew = normalize(tn);
    hqRough = clamp(n.b + HQ_ROUGH[hqM], 0.08, 1.0); hqGloss = HQ_GLOSS[hqM];
  }
`;
const NORMAL_F = `#include <normal_fragment_maps>
  { vec3 hqV = normalize(normalMatrix * hqNew);
    #ifdef DOUBLE_SIDED
      hqV *= faceDirection;
    #endif
    normal = hqV; }
`;
// gloss: a highlight of the sun (normalised Blinn-Phong); glass also mirrors a bit of sky at flat angles
const OPAQUE_F = `
  #if NUM_DIR_LIGHTS > 0
  if (hqGloss > 0.0) {
    vec3 hqL = directionalLights[0].direction, hqE = normalize(vViewPosition), hqH = normalize(hqL + hqE);
    float a2 = hqRough * hqRough, sh = 2.0 / max(0.0004, a2 * a2) - 2.0, nl = max(dot(normal, hqL), 0.0), nh = max(dot(normal, hqH), 0.0);
    vec3 f0 = mix(vec3(0.04), diffuseColor.rgb, hqGloss * (1.0 - hqIsGlass));
    float hqSh = 1.0;
    #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
      DirectionalLightShadow hqS = directionalLightShadows[0];
      hqSh = receiveShadow ? getShadow(directionalShadowMap[0], hqS.shadowMapSize, hqS.shadowIntensity, hqS.shadowBias, hqS.shadowRadius, vDirectionalShadowCoord[0]) : 1.0;
    #endif
    outgoingLight += directionalLights[0].color * f0 * (hqGloss * nl * (sh + 8.0) * 0.0398 * pow(nh, sh)) * hqSh;
    if (hqIsGlass > 0.5) { float fr = pow(1.0 - max(dot(normal, hqE), 0.0), 3.0); outgoingLight += vec3(0.42, 0.52, 0.62) * (0.015 + 0.28 * fr); }
  }
  #endif
  #include <opaque_fragment>`;

function wrap(m, attr) {
  const before = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = (sh, r) => {
    if (before) before(sh, r);
    if (!m.userData.hqOn) return;
    sh.uniforms.tHqC = U.tHqC; sh.uniforms.tHqN = U.tHqN; sh.uniforms.uHqK = U.uHqK;
    if (!attr) sh.uniforms.uHqM = { value: m.userData.hqId };
    sh.vertexShader = HEAD_V(attr) + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vHqP = position; vHqO = normal; ${attr ? 'vHqM = aMat;' : ''}`);
    sh.fragmentShader = HEAD_F(attr) + sh.fragmentShader.replace('#include <color_fragment>', COLOR_F(attr)).replace('#include <normal_fragment_maps>', NORMAL_F).replace('#include <opaque_fragment>', OPAQUE_F);
  };
  m.customProgramCacheKey = () => (key ? key.call(m) : '') + (m.userData.hqOn ? (attr ? '|hqA' : '|hqU' + m.userData.hqId) : '');
  mats.add(m);
  if (on) { m.userData.hqOn = true; m.needsUpdate = true; }
  return m;
}
/** A material whose geometries carry aMat (everything built with the world kit). */
export const hqMat = (m) => wrap(m, true);
/** The high-quality copy of a one-material material (bases): the same material, drawn as `id` (world-mats.js M). */
export function hqMatFor(m, id) {
  const k = m.uuid + ':' + id; let c = copies.get(k);
  if (!c) { c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.userData = { ...m.userData, hqId: id, hqOf: m }; wrap(c, false); copies.set(k, c); }
  return c;
}
/** The high-quality copy of a vertex-coloured material whose geometries were given aMat afterwards (hq-base.js). */
export function hqMatAttr(m) {
  const k = m.uuid + ':a'; let c = copies.get(k);
  if (!c) { c = m.clone(); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; c.userData = { ...m.userData, hqOf: m }; wrap(c, true); copies.set(k, c); }
  return c;
}
export const hqReady = () => on;

async function pixels(url) {
  const res = await fetch(url); if (!res.ok) throw new Error(url + ' ' + res.status);
  const bmp = await createImageBitmap(await res.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const cv = new OffscreenCanvas(SIZE, SIZE), g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(bmp, 0, 0, SIZE, SIZE); bmp.close();
  return g.getImageData(0, 0, SIZE, SIZE).data;
}
async function load() {
  const n = TEX.length, px = SIZE * SIZE * 4, C = new Uint8Array(n * px), N = new Uint8Array(n * px);
  await Promise.all(TEX.map(async (name, i) => { const [c, nn] = await Promise.all([pixels(DIR + name + '_c.webp'), pixels(DIR + name + '_n.jpg')]); C.set(c, i * px); N.set(nn, i * px); }));
  const mk = (data) => { const t = new THREE.DataArrayTexture(data, SIZE, SIZE, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = anis; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t; };
  return [mk(C), mk(N)];
}
const apply = (v) => { on = v; for (const m of mats) if (!!m.userData.hqOn !== v) { m.userData.hqOn = v; m.needsUpdate = true; } };
/** Switches the surfaces on or off. on: the pictures are fetched once (about 30 files), then all materials change together; off: at once, and the pictures are freed.
 *  Returns a promise that settles when the switch is done. opts.anisotropy: the filter of the pictures (the renderer's maximum). */
export function hqSet(v, opts = {}) {
  want = !!v; if (opts.anisotropy) anis = opts.anisotropy;
  if (!want) { apply(false); for (const k of ['tHqC', 'tHqN']) { if (U[k].value) U[k].value.dispose(); U[k].value = null; } return Promise.resolve(false); }
  if (on) return Promise.resolve(true);
  loading ??= load().then(([c, n]) => { loading = null; if (!want) { c.dispose(); n.dispose(); return false; } U.tHqC.value = c; U.tHqN.value = n; apply(true); return true; }, (e) => { loading = null; console.warn('hq textures: ' + e.message); return false; });
  return loading;
}
/** Megabytes the pictures take on the graphics card while the mode is on (with their mipmaps). */
export const hqMemory = () => (U.tHqC.value ? Math.round(2 * TEX.length * SIZE * SIZE * 4 * 1.334 / 1048576) : 0);
