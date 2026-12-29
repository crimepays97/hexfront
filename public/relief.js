// relief.js - real depth on walls, roofs, paving and the ground (parallax occlusion mapping): stones stand proud, joints and cracks lie deeper.
// Until V730 only the houses of the high-quality mode had it (hq-fx/facade-depth.js); since Bene 29.12.2026 the ground too, and both in the normal mode as well
// (fewer steps, only near). Looks only. The performance mode has no surfaces (hq-tex.js) and so no depth.
//   Height: no download. Once the pictures of hq-tex.js are there, a worker derives a height map from each normal map (relief-height.js); until all are
//   there everything is flat (uHqOn 0). The shaders carry the code from the start, so nothing is compiled a second time in the middle of a match.
//   Houses: hq-tex.js lets an extension edit its shader (hqExt.mod): a view vector and a sun vector in the local space of the part (vertex), and in the
//   fragment the picture position p is shifted along the view ray down to where the ray meets the height map. Ground: reliefGround() for hq-ground.js.
//   Far away the effect fades to nothing (no shimmer, no cost), at flat angles too (no stretched pictures at the edges of a house).
//   reliefTick(sun, hq)  once per frame while the depth shall show; reliefOff() hides it at once, reliefFree() gives the memory back
import * as THREE from 'three';
import { hqReady, hqBumps, hqBumpUrl, hqExt } from './hq-tex.js';
import { MATS } from './world-mats.js';
import { is2050, isFlat } from './map-theme.js';
import { N, heightFromNormals } from './relief-height.js';

/** Depth of the relief per material, as a fraction of one repeat of its picture (world-mats.js tile: a storey is 58 kit units). 0 = flat: glass, cloth, metal, smooth plaster. */
export const STRENGTH = {
  plaster: 0.015, plasterOld: 0.04, plasterCrack: 0.08, mudbrick: 0.12, sandstone: 0.12, rock: 0.1, concrete: 0.02, wallBase: 0,
  woodOld: 0.06, woodPlank: 0.06, woodNew: 0.05, woodPaint: 0.05, roofFlat: 0.012, rooftile: 0.12, paving: 0.1, sand: 0.02, straw: 0.05, bark: 0.06,
  cloth: 0, canvas: 0, rug: 0, metalPaint: 0, rust: 0, corrugated: 0, steel: 0, glass: 0, clay: 0, leather: 0, rubber: 0, leaf: 0, ash: 0, none: 0, concreteFloor: 0,
};

const f = (v) => (Number.isInteger(v) ? v + '.0' : String(v));
const need = [...new Set(MATS.flatMap((m) => (STRENGTH[m.key] > 0 ? m.layers : [])).filter((l) => l >= 0))].sort((a, b) => a - b); // pictures that get a height layer
const slot = (l) => need.indexOf(l);
const flat = new THREE.DataArrayTexture(new Uint8Array([128]), 1, 1, 1); flat.format = THREE.RedFormat; flat.needsUpdate = true; // stands in until the heights are there; never looked at
const HU = { tHqH: { value: flat }, uHqSunW: { value: new THREE.Vector3(0, 1, 0) }, uHqOn: { value: 0 }, uHqPar: { value: new THREE.Vector2() }, uHqStep: { value: new THREE.Vector2() }, uHqGnd: { value: new THREE.Vector4() }, uHqDeep: { value: new THREE.Vector3(1, 1, 1) } };
// uHqPar: distance (world units) where the depth of the houses begins to fade / is gone; uHqStep: share of the steps along the view ray, steps towards the sun;
// uHqGnd: the same distances for the ground, its steps along the view ray and towards the sun; uHqDeep: factor on the depth of sand, earth, houses. Chosen by the AI.
const LOOK = { hq: { par: [260, 900], step: [1, 4], gnd: [9, 20, 14, 4], deep: [1.3, 1.3, 1] }, normal: { par: [6, 13], step: [0.6, 2], gnd: [6, 13, 9, 2], deep: [1, 1, 0.6] } };
const HQ_PAR_TAB = `const float HQ_PD[${MATS.length}] = float[${MATS.length}](${MATS.map((m) => f(STRENGTH[m.key] || 0)).join(', ')});
const float HQ_HL[${MATS.length * 4}] = float[${MATS.length * 4}](${MATS.flatMap((m) => m.layers.map((l) => (STRENGTH[m.key] > 0 && l >= 0 ? slot(l) : -1))).map(f).join(', ')});
`;
const VERT = `vHqO = normal;
  { mat4 hqMM = modelMatrix;
    #ifdef USE_INSTANCING
    hqMM = hqMM * instanceMatrix;
    #endif
    if (uHqOn > 0.5) { mat4 hqIn = inverse(hqMM); vHqE = (hqIn * vec4(cameraPosition, 1.0)).xyz - position; vHqS = (hqIn * vec4(uHqSunW, 0.0)).xyz; } else { vHqE = vec3(0.0, 1.0, 0.0); vHqS = vHqE; } }`;
const FRAG = `{
    float hqD = HQ_PD[hqM] * uHqDeep.z, hqHL = HQ_HL[hqM * 4 + hqV];
    float wmax = max(w.x, max(w.y, w.z));
    float dist = length(vViewPosition);
    float fade = (1.0 - smoothstep(uHqPar.x, uHqPar.y, dist)) * smoothstep(0.55, 0.9, wmax);
    if (uHqOn > 0.5 && hqD > 0.0 && hqHL >= 0.0 && fade > 0.01) {
      vec3 e = vHqE; float el = length(e);
      int ax = (w.x > w.y && w.x > w.z) ? 0 : (w.y > w.z ? 1 : 2);
      float sg = (ax == 0 ? e.x : (ax == 1 ? e.y : e.z)) < 0.0 ? -1.0 : 1.0; // the side the eye is on: also right on faces that are seen from behind (double-sided parts)
      float en = (ax == 0 ? e.x : (ax == 1 ? e.y : e.z)) * sg, cosv = en / el;
      fade *= smoothstep(0.07, 0.3, cosv);
      if (fade > 0.01) {
        vec2 uv0 = ax == 0 ? p.zy : (ax == 1 ? p.xz : p.xy), gu = ax == 0 ? gx.zy : (ax == 1 ? gx.xz : gx.xy), gv = ax == 0 ? gy.zy : (ax == 1 ? gy.xz : gy.xy);
        vec2 et = ax == 0 ? e.zy : (ax == 1 ? e.xz : e.xy);
        float dd = hqD * fade;
        vec2 duv = -et / max(en, 0.2 * el) * dd;
        float nS = uHqStep.x * mix(8.0, 16.0, clamp((1.0 - cosv) * 1.7, 0.0, 1.0)) * mix(1.0, 0.55, smoothstep(uHqPar.x, uHqPar.y, dist));
        float stepT = 1.0 / nS, t = 0.0, tHit = 1.0;
        for (int i = 0; i < 16; i++) {
          if (float(i) >= nS) break;
          float tn = (float(i) + 1.0) * stepT;
          if (textureGrad(tHqH, vec3(uv0 + duv * tn, hqHL), gu, gv).r - (1.0 - tn) >= 0.0) { // the ray is under the surface: look for the crossing between t and tn
            float lo = t, hi = tn;
            for (int k = 0; k < 3; k++) { float mid = 0.5 * (lo + hi); if (textureGrad(tHqH, vec3(uv0 + duv * mid, hqHL), gu, gv).r - (1.0 - mid) >= 0.0) hi = mid; else lo = mid; }
            tHit = 0.5 * (lo + hi); break;
          }
          t = tn;
        }
        vec2 uvH = uv0 + duv * tHit;
        if (ax == 0) p.zy = uvH; else if (ax == 1) p.xz = uvH; else p.xy = uvH;
        // the sun: a stone throws its shadow into the joint beside it (4 steps up the sun's ray from the hit point)
        vec3 L = normalize(vHqS); float ln = (ax == 0 ? L.x : (ax == 1 ? L.y : L.z)) * sg;
        float occ = 0.0;
        if (ln > 0.06 && uHqStep.y > 0.5) {
          vec2 lt = ax == 0 ? L.zy : (ax == 1 ? L.xz : L.xy), dl = lt / max(ln, 0.4) * hqD * fade; // (a sun at a flat angle to the face: its ray is not followed further than 2.5 times the depth)
          float h0 = 1.0 - tHit;
          for (int k = 1; k <= 4; k++) {
            if (float(k) > uHqStep.y) break;
            float fk = float(k) / uHqStep.y, rayH = h0 + (1.0 - h0) * fk;
            float hh = textureGrad(tHqH, vec3(uvH + dl * ((1.0 - h0) * fk), hqHL), gu, gv).r;
            occ = max(occ, clamp((hh - rayH) * 7.0, 0.0, 1.0));
          }
        }
        float cav = clamp((textureLod(tHqH, vec3(uvH, hqHL), 3.0).r - (1.0 - tHit)) * 3.0, 0.0, 1.0); // deeper than the surroundings: a joint, a pit
        diffuseColor.rgb *= (1.0 - 0.6 * occ * fade) * (1.0 - 0.75 * cav * fade); // shadowed joints, hollows darker
      }
    }
  }
  /*HQ_PX*/`;
const mod = (sh, attr) => {
  sh.uniforms.tHqH = HU.tHqH; sh.uniforms.uHqSunW = HU.uHqSunW; sh.uniforms.uHqPar = HU.uHqPar; sh.uniforms.uHqOn = HU.uHqOn; sh.uniforms.uHqStep = HU.uHqStep; sh.uniforms.uHqDeep = HU.uHqDeep;
  sh.vertexShader = 'varying vec3 vHqE; varying vec3 vHqS; uniform vec3 uHqSunW; uniform float uHqOn;\n' + sh.vertexShader.replace('vHqO = normal;', VERT);
  sh.fragmentShader = 'varying vec3 vHqE; varying vec3 vHqS; uniform vec3 uHqSunW; uniform vec2 uHqPar; uniform float uHqOn; uniform vec2 uHqStep; uniform vec3 uHqDeep; uniform highp sampler2DArray tHqH;\n' + HQ_PAR_TAB + sh.fragmentShader.replace('/*HQ_PX*/', FRAG);
};
hqExt.key = '|fd'; hqExt.mod = mod;

const gs = (l) => f(slot(l));
/** The ground (hq-ground.js). GLSL: vec2 reliefShift(p, e, gx, gy, out shade) - how far the spot p (world x, z) moves along the view ray, and how much light is left there.
 *  sand, earth: pictures (index in TEX) with a height layer; ps(p), pe(p): how their coordinates follow from p; scale: pictures per world unit; depth: world units. */
export function reliefGround(sh, { sand, earth, scale: [ss, se], depth: [ds, de] }) {
  for (const k of ['tHqH', 'uHqSunW', 'uHqOn', 'uHqGnd', 'uHqDeep']) sh.uniforms[k] = HU[k];
  return `uniform highp sampler2DArray tHqH; uniform vec3 uHqSunW; uniform float uHqOn; uniform vec4 uHqGnd; uniform vec3 uHqDeep;
    float reliefH(vec2 p, bool er, vec2 gx, vec2 gy) { return er ? textureGrad(tHqH, vec3(vec2(p.y, -p.x) * ${f(se)} + 0.17, ${gs(earth)}), vec2(gx.y, -gx.x) * ${f(se)}, vec2(gy.y, -gy.x) * ${f(se)}).r : textureGrad(tHqH, vec3(p * ${f(ss)}, ${gs(sand)}), gx * ${f(ss)}, gy * ${f(ss)}).r; }
    vec2 reliefShift(vec2 p, float e, vec2 gx, vec2 gy, vec3 eye, float soft, out float shade) {
      shade = 1.0; float el = length(eye), fade = (1.0 - smoothstep(uHqGnd.x, uHqGnd.y, el)) * smoothstep(0.05, 0.25, eye.y / el) * soft * smoothstep(0.02, 0.2, abs(e - 0.5)); // flat where sand turns into earth: there the two height maps would not meet
      if (uHqOn < 0.5 || fade < 0.02) return vec2(0.0);
      bool er = e > 0.5; float D = (er ? ${f(de)} * uHqDeep.y : ${f(ds)} * uHqDeep.x) * fade, t = 0.0, hit = 1.0;
      vec2 d = -eye.xz / max(eye.y, 0.25 * el) * D;
      for (int i = 1; i <= 16; i++) {
        if (float(i) > uHqGnd.z) break;
        float tn = float(i) / uHqGnd.z;
        if (reliefH(p + d * tn, er, gx, gy) >= 1.0 - tn) { float lo = t, hi = tn; for (int k = 0; k < 3; k++) { float m = 0.5 * (lo + hi); if (reliefH(p + d * m, er, gx, gy) >= 1.0 - m) hi = m; else lo = m; } hit = 0.5 * (lo + hi); break; }
        t = tn;
      }
      vec2 q = p + d * hit, s = uHqSunW.xz / max(uHqSunW.y, 0.35) * D; float occ = 0.0;
      for (int k = 1; k <= 4; k++) { if (float(k) > uHqGnd.w) break; float a = float(k) / uHqGnd.w * 0.8; occ = max(occ, clamp((reliefH(q + s * hit * a, er, gx, gy) - (1.0 - hit * (1.0 - a))) * 5.0, 0.0, 1.0)); }
      float round = er ? textureLod(tHqH, vec3(vec2(q.y, -q.x) * ${f(se)} + 0.17, ${gs(earth)}), 4.0).r : textureLod(tHqH, vec3(q * ${f(ss)}, ${gs(sand)}), 4.0).r;
      float cav = clamp((round - (1.0 - hit)) * 2.6, 0.0, 1.0); // deeper than its surroundings: a crack, a pit; a wide shallow dip is not, else the road gets blotches
      shade = (1.0 - 0.3 * occ * fade) * (1.0 - 0.6 * cav * fade); // the sun does not reach into a crack
      return d * hit;
    }\n`;
}

let job = 0, state = 0, worker = null; // state: 0 nothing, 1 heights are being worked out, 2 there
async function build() {
  const me = ++job, data = new Uint8Array(need.length * N * N), put = (i, out) => data.set(out, i * N * N); state = 1;
  try {
    await new Promise((done, fail) => {
      worker = new Worker(new URL('./relief-worker.js', import.meta.url), { type: 'module' }); let n = 0;
      worker.onmessage = ({ data: { i, out } }) => { put(i, out); if (++n === need.length) done(); }; worker.onerror = (e) => { e.preventDefault?.(); fail(new Error(e.message || 'worker')); };
      worker.postMessage({ urls: need.map((l) => new URL(hqBumpUrl(l), location.href).href) });
    });
  } catch (err) { // no worker in this browser: here, one picture at a time
    console.warn('relief: ' + err.message); const out = new Uint8Array(N * N);
    try { for (let i = 0; i < need.length && me === job; i++) { put(i, heightFromNormals(await hqBumps(need[i]), 0, out)); await new Promise((r) => setTimeout(r, 60)); } } catch (e) { console.error('relief', e); return; } // no file: everything stays flat
  }
  if (me !== job) return;
  worker?.terminate(); worker = null;
  const t = new THREE.DataArrayTexture(data, N, N, need.length); t.format = THREE.RedFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.unpackAlignment = 1; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true;
  t.onUpdate = () => { t.image.data = null; t.onUpdate = null; }; HU.tHqH.value = t; state = 2;
}
export const RELIEF = { off: false, get ready() { return state === 2; }, get on() { return HU.uHqOn.value > 0; }, u: HU }; // off: switched off for tests
export function reliefTick(sun, hq) {
  if (!hqReady()) { if (state) reliefFree(); return; }
  if (is2050() || isFlat()) { reliefOff(); return; } // smooth walls and lawns: nothing to see there, so nothing to pay
  if (!state) build();
  const l = hq ? LOOK.hq : LOOK.normal; HU.uHqPar.value.fromArray(l.par); HU.uHqStep.value.fromArray(l.step); HU.uHqGnd.value.fromArray(l.gnd); HU.uHqDeep.value.fromArray(l.deep);
  HU.uHqSunW.value.copy(sun.position).sub(sun.target.position).normalize(); HU.uHqOn.value = state === 2 && !RELIEF.off ? 1 : 0;
}
export function reliefOff() { HU.uHqOn.value = 0; }
export function reliefFree() { reliefOff(); job++; state = 0; worker?.terminate(); worker = null; if (HU.tHqH.value !== flat) { HU.tHqH.value.dispose(); HU.tHqH.value = flat; } }
export const HEIGHT_LAYERS = need.length, HEIGHT_MB = +(need.length * N * N * 4 / 3 / 1048576).toFixed(1);
