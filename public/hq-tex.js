// hq-tex.js - real surfaces for the buildings in the normal and the high-quality mode (R.setQuality tex, docs/packages/hq-texturen.md).
// The world is drawn without texture coordinates (vertex colours, world-kit.js), so the pictures are laid on by position: every face is
// looked at along its strongest axis (triplanar), in the object's own space, so a falling house keeps its skin. What a face is made of
// comes from the attribute aMat (world-kit.js, world-mats.js) or, for a mesh of one material, from a number per material.
// The picture only modulates: colour detail is a ratio round 1 that multiplies the vertex colour, so palette, team colours and darkened
// (flattened, burnt) things stay; bumps tilt the normal; gloss adds a highlight of the sun.
//   hqMat(m)          makes a material able to show the surfaces (aMat decides); the shader is untouched while the mode is off
//   hqMatFor(m, id)   a copy of m for meshes that are ONE material (the bases): returns the copy
//   hqSet(on, opts)   loads the pictures on first use and switches all those materials; off frees the pictures again
// Nothing is fetched and nothing changes in the shaders until hqSet(true): the performance mode pays nothing.
import { ROOM_LIGHT, HQ_LIGHT } from './rooms.js';
import * as THREE from 'three';
import { TEX, MATS, GLASS, M } from './world-mats.js';
import { tidySoon } from './tidy.js';
import { keepUniforms } from './keep-uniforms.js';

const SIZE = 1024, NSIZE = 512, DIR = '/textures/hq/', KIT = 1 / (1.15 * 0.01); // world units -> kit units (Q * WS, models3d.js)
const U = { tHqC: { value: null }, tHqN: { value: null }, uHqK: { value: KIT } };
const mats = new Set(), copies = new Map();
/** An extension of the shader (relief.js): mod(shader, attr) edits the shader of every surface material; key goes into the program key; refresh() recompiles. Null mod = nothing changes. */
export const hqExt = { mod: null, key: '', refresh() { for (const m of mats) if (m.userData.hqOn) m.needsUpdate = true; } };
let on = false, want = false, loading = null, anis = 8;

const f = (v) => (Number.isInteger(v) ? v + '.0' : String(v));
const arr = (name, pick) => `const float ${name}[${MATS.length}] = float[${MATS.length}](${MATS.map((m) => f(pick(m))).join(', ')});`;
const HEAD_V = (attr) => `varying vec3 vHqP; varying vec3 vHqO; ${attr ? 'attribute float aMat; attribute float aLay; varying float vHqM; varying float vHqL;' : ''}\n`;
const HEAD_F = (attr) => `uniform highp sampler2DArray tHqC; uniform highp sampler2DArray tHqN; uniform mat3 normalMatrix; uniform float uHqK; varying vec3 vHqP; varying vec3 vHqO;
${attr ? 'varying float vHqM; varying float vHqL;' : 'uniform float uHqM; const float vHqL = 0.0;'}
const float HQ_LAYER[${MATS.length * 4}] = float[${MATS.length * 4}](${MATS.flatMap((m) => m.layers).map(f).join(', ')});
${arr('HQ_WALL', (m) => m.wall)} ${arr('HQ_GREY', (m) => m.grey)} ${arr('HQ_TILE', (m) => 1 / m.tile)} ${arr('HQ_BUMP', (m) => m.bump)}
const float HQ_DET[${MATS.length * 4}] = float[${MATS.length * 4}](${MATS.flatMap((m) => m.details).map(f).join(', ')}); ${arr('HQ_GLOSS', (m) => m.gloss)} ${arr('HQ_ROUGH', (m) => m.rough)}
float hqRough = 1.0, hqGloss = 0.0, hqIsGlass = 0.0, hqLamp = 0.0;
const float HQ_VTILE[4] = float[4](1.0, 1.3, 0.82, 1.12); // a variant also lays its picture larger or smaller
const vec3 HQ_VTINT[4] = vec3[4](vec3(1.0), vec3(1.05, 1.0, 0.93), vec3(0.95, 0.97, 1.0), vec3(0.97, 0.93, 0.88)); // and tints walls and roofs a little
vec3 hqUnpack(vec4 n, float bump) { vec2 xy = (n.xy * 2.0 - 1.0) * bump; return vec3(xy, sqrt(max(0.05, 1.0 - dot(xy, xy)))); }
`;
// colour: the picture holds colour / its own mean (with the shading of its hollows), square-root packed (0.5 = 1.0, 1.0 = 4.0)
const COLOR_F = (attr) => `#include <color_fragment>
  int hqRaw = int(${attr ? 'vHqM' : 'uHqM'} + 0.5), hqM = hqRaw & 63, hqV = hqRaw >> 6;
  vec3 hqNo = normalize(vHqO), hqNew = hqNo;
  #ifdef USE_COLOR
  if (hqM == 0 && vColor.r > 0.9 && vColor.g > 0.72 && vColor.b < 0.78) hqLamp = 1.0; // the lit panes of lanterns and lamps
  #endif
  if (hqM == ${GLASS}) { hqIsGlass = 1.0; hqRough = 0.12; hqGloss = 1.0; }
  else if (hqM == ${M.smooth}) { hqRough = 0.42; hqGloss = 0.1; }
  else if (hqM == ${M.leaf2}) { hqRough = 0.6; hqGloss = 0.05; }
  else if (hqM > 0) {
    float L = HQ_LAYER[hqM * 4 + hqV], bump = HQ_BUMP[hqM];
    vec3 w = pow(abs(hqNo), vec3(8.0)); w /= (w.x + w.y + w.z);
    vec3 pk = vHqP * uHqK, p = pk * (HQ_TILE[hqM] / HQ_VTILE[hqV]) + float(hqV) * 0.37; // pk: kit units, from the foot of the thing
    vec3 gx = dFdx(p), gy = dFdy(p); // the slopes are taken here, outside the branches, so the mip level is right on every pixel
    /*HQ_PX*/ vec4 c = vec4(0.0), n = vec4(0.0); vec3 tn = vec3(0.0); float big = 0.0, ws = 0.0;
    if (w.x > 0.02) { vec4 q = textureGrad(tHqN, vec3(p.zy, L), gx.zy, gy.zy); c += textureGrad(tHqC, vec3(p.zy, L), gx.zy, gy.zy) * w.x; n += q * w.x; vec3 t = hqUnpack(q, bump); tn += vec3(t.xy + hqNo.zy, abs(t.z) * hqNo.x).zyx * w.x; big += textureGrad(tHqC, vec3(p.zy * 0.137 + 0.31, L), gx.zy * 0.137, gy.zy * 0.137).g * w.x; ws += w.x; }
    if (w.y > 0.02) { vec4 q = textureGrad(tHqN, vec3(p.xz, L), gx.xz, gy.xz); c += textureGrad(tHqC, vec3(p.xz, L), gx.xz, gy.xz) * w.y; n += q * w.y; vec3 t = hqUnpack(q, bump); tn += vec3(t.xy + hqNo.xz, abs(t.z) * hqNo.y).xzy * w.y; big += textureGrad(tHqC, vec3(p.xz * 0.137 + 0.31, L), gx.xz * 0.137, gy.xz * 0.137).g * w.y; ws += w.y; }
    if (w.z > 0.02) { vec4 q = textureGrad(tHqN, vec3(p.xy, L), gx.xy, gy.xy); c += textureGrad(tHqC, vec3(p.xy, L), gx.xy, gy.xy) * w.z; n += q * w.z; vec3 t = hqUnpack(q, bump); tn += vec3(t.xy + hqNo.xy, abs(t.z) * hqNo.z) * w.z; big += textureGrad(tHqC, vec3(p.xy * 0.137 + 0.31, L), gx.xy * 0.137, gy.xy * 0.137).g * w.z; ws += w.z; }
    c /= ws; n /= ws; big /= ws;
    vec3 ratio = c.rgb * c.rgb * 4.0;
    ratio *= mix(1.0, big * big * 4.0, 0.3); // the same picture seven times larger, faint: no two stretches of a wall look alike
    if (HQ_GREY[hqM] > 0.5) ratio = vec3(dot(ratio, vec3(0.3, 0.59, 0.11))); // cloth: weave and dirt as light and dark only, the colour is the cloth's own
    float hqDet = HQ_DET[hqM * 4 + hqV];
    #ifdef HQ_FLAT
      hqDet *= 1.5; // the cloths that mark who holds a house: the weave shows clearly, as light and dark of the team colour
    #endif
    diffuseColor.rgb *= max(vec3(0.25), mix(vec3(1.0), ratio, hqDet)); // per variant: every picture of a material shows the same strength (world-mats.js EVEN)
    if (HQ_WALL[hqM] > 0.5) { // a wall weathers: dirt thrown up at its foot, runs of rain and dust down its face, tops bleached by the sun
      float side = 1.0 - smoothstep(0.35, 0.8, abs(hqNo.y)), soft = big * big * 4.0;
      float foot = smoothstep(20.0, 2.0, pk.y + (soft - 1.0) * 26.0) * side;
      vec2 sp = abs(hqNo.x) > abs(hqNo.z) ? vec2(pk.z, pk.y) : vec2(pk.x, pk.y);
      float run = textureLod(tHqC, vec3(sp.x / 31.0, sp.y / 420.0 + 0.2, L), 1.0).g; run = smoothstep(0.5, 0.36, run) * side;
      float wash = textureLod(tHqC, vec3(sp / 240.0 + float(hqV) * 0.21, ${f(TEX.indexOf('rough_plaster_broken'))}), 3.0).g; wash = wash * wash * 4.0; // one soft blotching over the whole wall of a house, the same picture for the wall and its patches: it ties them together
      diffuseColor.rgb *= 1.0 + (wash - 1.0) * 0.45 * side;
      diffuseColor.rgb *= mix(vec3(1.0), vec3(0.72, 0.68, 0.62), foot * 0.6) * (1.0 - run * 0.2) * (1.0 + 0.1 * smoothstep(0.7, 1.0, hqNo.y)) * HQ_VTINT[hqV];
    }
    else if (hqM == ${M.roofFlat}) diffuseColor.rgb *= HQ_VTINT[hqV] * (hqV == 3 ? 1.1 : hqV == 1 ? 0.92 : 1.0); // roofs differ from house to house as well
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
  #ifdef USE_COLOR
  if (hqLamp > 0.5) outgoingLight = max(outgoingLight, vColor.rgb * 1.1 + vec3(0.08, 0.04, 0.0)); // a lamp shines by itself: as bright in the shade as in the sun
  #endif
  #include <opaque_fragment>`;

const FLAT_FINE = 0.3; // the weave on flags, banners and roof awnings lies coarser than on the cloth of the houses (about two pictures across a flag): there the threads are thinner than a pixel and the cloth looked plain
function wrap(m, attr) {
  const had = m.onBeforeCompile, before = had?.hqRaw ?? had, key = m.customProgramCacheKey; // hqRaw: a copy of a material that wears the surfaces already gets them once, not twice (the shader failed and the part was not drawn, 26.12.2026)
  const dress = (sh, r) => {
    if (before) before(sh, r);
    if (!m.userData.hqOn || sh.vertexShader.includes('varying vec3 vHqP')) return;
    sh.uniforms.tHqC = U.tHqC; sh.uniforms.tHqN = U.tHqN; sh.uniforms.uHqK = U.uHqK;
    if (!attr) sh.uniforms.uHqM = { value: m.userData.hqId };
    const inst = !!m.userData.hqInst; // a copy for parked units drawn by instancing (base-units.js): their turn has to reach the normal of the grain
    sh.vertexShader = HEAD_V(attr) + (inst ? '#define HQ_TURN\nvarying mat3 vHqI;\n' : '') + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vHqP = position; vHqO = normal;${inst ? `\n #ifdef USE_INSTANCING\n vHqI = mat3(instanceMatrix);\n #else\n vHqI = mat3(1.0);\n #endif\n` : ''}${m.userData.hqFlat ? `
 #ifdef USE_INSTANCING
 vHqP = position * vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)) * ${FLAT_FINE.toFixed(1)}; // flags, banners, roof awnings: the weave has one size whatever the size of the cloth (FLAT_FINE)
 #endif
` : ''} ${attr ? `vHqM = aMat; vHqL = aLay;
 if (aLay > 4.5) transformed = vec3(0.0); // patches that differ from their face in tone only (repaired plaster, mended roof decks: ly(5), ly(6) in world-house.js) are not drawn at all in this mode: with a picture on both they read as one see-through picture over another (Ben 18.12.2026: must be gone for sure)
 else if (aLay > 0.5) { // thin pieces on a face (world-kit.js ly): each layer is lifted off it, more the farther the camera is, as far as the depth buffer needs to tell them apart (at most 2 kit units a layer)
   float hqS = length(modelMatrix[0].xyz), hqD = distance(cameraPosition, (modelMatrix * vec4(position, 1.0)).xyz);
   transformed += normalize(normal) * aLay * clamp(hqD * hqD * 9e-7, 0.006, 0.023) / hqS; }` : ''}`);
    sh.fragmentShader = (m.userData.hqFlat ? '#define HQ_FLAT\n' : '') + (inst ? 'varying mat3 vHqI;\n' : '') + HEAD_F(attr) + sh.fragmentShader.replace('#include <color_fragment>', COLOR_F(attr)).replace('#include <normal_fragment_maps>', m.userData.hqFlat ? '#include <normal_fragment_maps>' : inst ? NORMAL_F.replace('normalMatrix * hqNew', 'normalMatrix * (vHqI * hqNew)') : NORMAL_F).replace('#include <opaque_fragment>', OPAQUE_F);
    if (hqExt.mod) hqExt.mod(sh, attr);
  };
  m.onBeforeCompile = (sh, r) => { dress(sh, r); keepUniforms(m, sh); };
  m.onBeforeCompile.hqRaw = before;
  m.customProgramCacheKey = () => (key ? key.call(m) : '') + (m.userData.hqOn ? (attr ? '|hqA' : '|hqU' + m.userData.hqId + (m.userData.hqFlat ? 'f' : '')) : '') + (m.userData.hqOn && m.userData.hqInst ? 'i' : '') + (m.userData.hqOn && hqExt.mod ? hqExt.key : '');
  mats.add(m);
  if (on) { m.userData.hqOn = true; m.needsUpdate = true; }
  return m;
}
/** For materials that are gone for good (those of a town that is taken down), not for a mere dispose() of the program: they leave the lists, here and in whoever
 *  listens to 'forget' (hq-fx/glass.js). The lists held every town ever built, with all its houses, for as long as the page was open (26.12.2026). */
export function hqForget(...list) { for (const m of list) { mats.delete(m); for (const [k, c] of copies) if (c === m) copies.delete(k); m.dispatchEvent?.({ type: 'forget' }); } }
/** A material whose geometries carry aMat (everything built with the world kit). */
export const hqMat = (m) => wrap(m, true);
/** The pictures, for a shader step of its own that shows them (unit-skin.js), and the list of materials that are switched with them. */
export const HQ_U = U;
export function hqJoin(m) { mats.add(m); m.userData.hqOn = on; if (on) m.needsUpdate = true; return m; }
/** The high-quality copy of a one-material material (bases): the same material, drawn as `id` (world-mats.js M). */
/** The hooks of m for its copy c. A material of the unit models (unit-skin.js) hands on what lay below its own step: a base wears the surfaces of the houses, not both (both in one shader do not compile). */
function bare(c, m) {
  const h = m.onBeforeCompile, k = m.customProgramCacheKey;
  if (h?.usRaw === undefined) { c.onBeforeCompile = h; c.customProgramCacheKey = k; return; }
  if (h.usRaw) c.onBeforeCompile = h.usRaw; if (k?.usRaw) c.customProgramCacheKey = k.usRaw;
}
export function hqMatFor(m, id, inst = false) { // inst: for an instanced mesh
  const k = m.uuid + ':' + id + (inst ? ':i' : ''); let c = copies.get(k);
  if (!c) { c = m.clone(); bare(c, m); c.userData = { ...m.userData, usk: undefined, hqId: id, hqOf: m, hqInst: inst }; wrap(c, false); copies.set(k, c); }
  return c;
}
/** The high-quality copy of a vertex-coloured material whose geometries were given aMat afterwards (hq-base.js). */
export function hqMatAttr(m, inst = false) {
  const k = m.uuid + ':a' + (inst ? ':i' : ''); let c = copies.get(k);
  if (!c) { c = m.clone(); bare(c, m); c.userData = { ...m.userData, usk: undefined, hqOf: m, hqInst: inst }; wrap(c, true); copies.set(k, c); }
  return c;
}
/** A weave for an instanced cloth material (the flags of the houses): changed in place, its colour and its own normals stay. */
export function hqCloth(m) { m.userData.hqId = M.cloth; m.userData.hqFlat = true; return wrap(m, false); }
export const hqReady = () => on;
/** The two picture stacks, for a shader that lays them itself (hq-ground.js). Their values are null while the mode is off. */
export const hqUniforms = U;
/** What was last asked for (hqSet): on, even while the pictures are still on their way. */
export const hqWanted = () => want;
let loaded = 0, failed = '';
/** For developers, one line in the console (window.__hq): is the mode on, how many pictures are on the graphics card, how many materials of the
 *  scene wear them, and the last error. Read only. */
export const hqState = () => ({ on, wanted: want, bilderGeladen: on ? loaded : 0, materialienMitBild: [...mats].filter((m) => m.userData.hqOn).length, speicherMB: hqMemory(), fehler: failed });
if (typeof window !== 'undefined') Object.defineProperty(window, '__hq', { get: hqState, configurable: true });

async function pixels(url, SIZE) {
  const res = await fetch(url); if (!res.ok) throw new Error(url + ' ' + res.status);
  const bmp = await createImageBitmap(await res.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' });
  const cv = new OffscreenCanvas(SIZE, SIZE), g = cv.getContext('2d', { willReadFrequently: true }); g.drawImage(bmp, 0, 0, SIZE, SIZE); bmp.close();
  return g.getImageData(0, 0, SIZE, SIZE).data;
}
/** The bumps of one picture (512 x 512, RGBA), read from its file: the stack itself is only on the graphics card (relief.js). */
export const hqBumpUrl = (i) => DIR + TEX[i] + '_n.jpg', hqBumps = (i) => pixels(hqBumpUrl(i), NSIZE);
async function load() {
  const n = TEX.length, px = SIZE * SIZE * 4, npx = NSIZE * NSIZE * 4, C = new Uint8Array(n * px), N = new Uint8Array(n * npx); // colour detail at full size, bumps and roughness at half: 42 pictures stay under 300 MB
  let next = 0; // four at a time: all 42 at once held about 400 MB of unpacked pictures beside the two stacks
  await Promise.all([0, 1, 2, 3].map(async () => { while (next < n) { const i = next++; C.set(await pixels(DIR + TEX[i] + '_c.webp', SIZE), i * px); N.set(await hqBumps(i), i * npx); } }));
  const mk = (data, size) => { const t = new THREE.DataArrayTexture(data, size, size, n); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = anis; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; /* the graphics card has it now: about 200 MB (a lost context reloads the page, render3d.js) */ return t; };
  return [mk(C, SIZE), mk(N, NSIZE)];
}
const apply = (v) => { on = v; ROOM_LIGHT.value = v ? HQ_LIGHT : 1; for (const m of mats) if (!!m.userData.hqOn !== v) { m.userData.hqOn = v; m.needsUpdate = true; } };
/** Switches the surfaces on or off. on: the pictures are fetched once (about 30 files), then all materials change together; off: at once, and the pictures are freed.
 *  Returns a promise that settles when the switch is done. opts.warm(materials, put): builds their shaders before they change. opts.anisotropy: the filter of the pictures (the renderer's maximum). */
export function hqSet(v, opts = {}) {
  want = !!v; if (opts.anisotropy) anis = opts.anisotropy;
  if (!want) { apply(false); for (const k of ['tHqC', 'tHqN']) { if (U[k].value) U[k].value.dispose(); U[k].value = null; } return Promise.resolve(false); }
  if (on) return Promise.resolve(true);
  loading ??= load().then(async ([c, n]) => {
    if (!want) { loading = null; c.dispose(); n.dispose(); return false; }
    U.tHqC.value = c; U.tHqN.value = n; loaded = TEX.length; failed = '';
    if (opts.warm) await opts.warm(mats, (m, v) => { m.userData.hqOn = v; m.needsUpdate = true; }); // their shaders are built first, then all change together without a halt (render3d.js)
    loading = null; if (!want) return false; if (U.tHqC.value !== c) return hqSet(true, opts); // switched off meanwhile (and on again): those pictures are gone
    apply(true); tidySoon(); return true; }, (e) => { loading = null; failed = e.message; console.warn('hq textures: ' + e.message); return false; });
  return loading;
}
/** Megabytes the pictures take on the graphics card while the mode is on (with their mipmaps). */
export const hqMemory = () => (U.tHqC.value ? Math.round(TEX.length * (SIZE * SIZE + NSIZE * NSIZE) * 4 * 1.334 / 1048576) : 0);
