// hq-fx/pbr.js - point 1: real materials for the unit models in the high-quality mode (docs/packages/aaa-grafik.md).
// The models are lit like chalk (MeshLambertMaterial, models3d.js mat()): no gloss, no mirror picture. While this effect is alive every mesh
// under `dyn` that wears such a material (units, their wrecks, the fallen) wears a physical copy instead: roughness, metal, clear coat and the
// sky of sky-env.js as mirror picture. The palette stays: the copy takes the same colour and the same direct and sky light, and adds only what
// a surface throws back as gloss (the diffuse share of the environment map is taken out of the shader, the hemisphere light already is that).
// A merged model is ONE material with many colours and no word about what a part is made of, so the material is read from the colour of
// every corner (table below, like hq-base.js does for the bases) and stored per corner in the attribute aPbr (roughness, metal, coat, glass).
// Normal mode: untouched. The originals stay in the cache of models3d.js; going off puts them back, frees the copies and deletes aPbr.
// Chosen by the AI (CLAUDE.md "von der KI gewählt"): every value of KIND, which colour is which material (HEX, guess()).
import { DAY_AIR } from '../day-cycle.js';
import * as THREE from 'three';
import { register } from './index.js';
import { skyEnv } from './sky-env.js';
import { unitSkin, skinned, skinless, skinlessKey } from '../unit-skin.js';
import { hqForget } from '../hq-tex.js';

// ---------- the table: what a surface is like ----------
//             roughness  metal  coat   glass    coat = clear lacquer on top (0..1), glass = mirror strength of a pane (0..1)
const KIND = {
  cloth:   [0.96, 0.00, 0.00, 0.0], // uniforms, canvas, sandbags, skin, earth: dull
  wood:    [0.86, 0.00, 0.00, 0.0],
  rubber:  [0.90, 0.00, 0.00, 0.0], // tyres, black trim, dark recesses
  paint:   [0.60, 0.00, 0.15, 0.0], // army paint: silk-matt, a faint coat
  lacquer: [0.40, 0.00, 0.40, 0.0], // civilian cars (white pickup, black SUV, ambulance): glossy clear coat
  steel:   [0.40, 0.85, 0.00, 0.0], // bare steel, aluminium: mirrors its surroundings darkly
  gun:     [0.44, 0.75, 0.00, 0.0], // blued gun metal
  chrome:  [0.14, 1.00, 0.00, 0.0],
  brass:   [0.30, 1.00, 0.00, 0.0], // brass, gold
  track:   [0.66, 0.55, 0.00, 0.0], // worn track links
  rust:    [0.88, 0.25, 0.00, 0.0],
  glass:   [0.05, 0.00, 0.00, 1.0], // windscreens, canopies, periscopes, sights
  lamp:    [0.18, 0.00, 0.60, 0.3], // lenses of lamps
  char:    [0.97, 0.00, 0.00, 0.0], // burnt-out wrecks: soot
};
const GLASS_F0 = 0.1; // how much a pane mirrors when looked at straight on (real glass 0.04; a little raised: the cabin behind it is not modelled; 0.3 turned black windscreens into a flat light-blue sheet, 19.12.2026)
const DULL = 0.2; // share of the gloss (sun highlight and mirror picture) that dull paint, cloth and rubber keep (mirroring the bright sky over dark olive would only grey it); metal, glass and lacquer keep all
const COAT_ENV = 0.3; // what the clear coat adds to the mirror share of the paint (0.4 coat = 0.12 on top of DULL): dark lacquer shows gloss, not a blue sheet
const TINT = 0.25, TINT_MG = 0.55, ENV_MG = 0.7; // TINT_MG / ENV_MG: the same for metal and glass (they keep more of the sky, but not all: steel rails were light blue)
const _tint_doc = 0; // how much of the colour of the sky the mirror picture keeps on paint, rubber and cloth (metal and glass keep all): gloss, not a colour shift; black stays black
const COAT_ROUGH = 0.12, ENV = 1.0; // roughness of the clear coat; strength of the mirror picture
// sRGB colours as the models name them (model-*.js): what they are made of. Anything not listed goes through guess() below.
const HEX = {
  glass: '0a0d10 14181c 16242c 16323f 1a3340 1b323f 1d2428 1d2a33 1d2c33 26323a 2d5a70 31434a 7fa9b8 86a9b4 1d3a46 232c33 34464c bfe0d8 2d4a58 22313d 7fa8b8 2f6f8a 3f8a5a 3d6b3f c9932e',
  lamp: 'f2eac4 ffd98a ffe7b0 e8e1c0 efe8c4 ffe2a0 f2f0e4 f5f2dc d98a2a',
  rubber: '131314 1c1c1d 1d1e1f 202022 242426 222224 232325 1c1c1e 36363a 37373a 38383b 252628 2f3134',
  steel: '60666a 6b7076 7b7f80 8a8d8d 8d949a 4a5257 565c60 5b6064 5d6163 92948f 8a8f92 8d9396 6d767b 8f8f88 3b4144 58595a 5b6065 3a3d40 93a1ad b9c4cd 4a5864 8f9597 cfd3d4 c8ccd0 a4a49a',
  gun: '2f3436 1d1f21 14171a',
  chrome: 'c9ced4 aeb2b0',
  brass: 'b08d3c d0a548 d8b13a d9b13a d9b441 dba534 e8c040 b9a53a d9b72f d8b53a',
  track: '35302c 3a332d 3a352d 3a342c 544a40 564a3d',
  rust: '59402a 5a3d27 5d4a2e 6b4128 6e4429 6f4527 7a4a2b 7a4a2c 8a4b2a 7a4a28 5a3520 5a3823 94603a 8d4a2a',
  lacquer: 'eceeeb f7f8f6 c9cdca 1b1c1e 101114 1f2126 e6e1cf dcd6bd ddd3ae e6dcc0 e6e1d6 e8e6da eef2f5 a3271c 9c1f18 c1272d c2a25a 8f753c',
  paint: '3d3a37 6d7266 8b9180 585d52 6a705f 7d8174 9da28f 7d8074 8a8d86 bcbcb3 c3c7c4 9aa1a6 cfd4d3 8c9294 6b685f 4e4b45 7f7a6c 454c47 1d2124 2a3034 3a403c 2c312e d9dcd8 c9cdc8 9b928a 776e67 b9a67e',
  cloth: '8c8663 6f6a4a 6c694d 6e6a4e a8946a b6a37a b8a47a 9c8a62 a08c64 c9b78e 5b6240 464d31 2a2522 a98c60 927750',
  wood: '4a2a16 8a5a32 b08a42 8a6a3c 8a5a2e 6b512c 76603b 5d4a2d 1d170f 9a6a35 6d4824 3b2a1c',
  char: '1d1a18 2b2522 3a2a20',
};
const BY_HEX = new Map(Object.entries(HEX).flatMap(([k, v]) => v.split(' ').map((h) => [h, k])));
const SOFT_KEEP = new Set(['steel', 'gun', 'chrome', 'brass', 'glass', 'rubber', 'wood', 'cloth', 'char']); // on a man everything else is cloth
const _c = new THREE.Color(), _h = {};
/** The material of a part of this colour (sRGB hex without #). soft: the part belongs to a figure (uniform, skin, kit), not to a machine. */
export function guess(hex, soft) {
  let k = BY_HEX.get(hex);
  if (k === undefined) {
    _c.set('#' + hex).getHSL(_h); const { h, s, l } = _h;
    if (!soft && h > 0.45 && h < 0.7 && s > 0.2 && s < 0.5 && l < 0.27) k = 'glass'; // not on a man: jeans and dark suits shone like lacquer (Bene 02.01.2027); his goggles are named in HEX
    else if (s < 0.12) k = l < 0.2 ? 'rubber' : l < (soft ? 0.3 : 0.62) ? 'steel' : 'paint'; // a man's light grey is a snow suit // black trim, bare metal, light paint
    else if (s > 0.6) k = 'paint'; // team colours, warning paint
    else if (h > 0.03 && h < 0.135) k = l < 0.42 ? 'wood' : 'cloth'; // browns and sand tones: wood, leather, bags, earth, skin
    else k = 'paint'; // olive, khaki and the muted team shades on a machine
  }
  if (soft && !SOFT_KEEP.has(k)) k = k === 'track' || k === 'rust' ? 'gun' : 'cloth';
  return k;
}

// ---------- the material ----------
// The share of the environment map that would light the surface diffusely is cut out: hemisphere light and sun already light it exactly as
// they light the Lambert original, so only gloss is added and nothing gets brighter overall.
const MAPS_SRC = THREE.ShaderChunk.lights_fragment_maps, MAPS = MAPS_SRC.replace('iblIrradiance += getIBLIrradiance( geometryNormal );', '');
if (MAPS === MAPS_SRC) console.warn('hq-fx pbr: lights_fragment_maps of this three.js has another text, the sky lights the units twice');
function patch(m, sh) {
  const vc = !!m.userData.pbrV;
  if (vc) sh.vertexShader = 'attribute vec4 aPbr; varying vec4 vPbr;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPbr = aPbr;');
  else sh.uniforms.uPbr = { value: new THREE.Vector4(...KIND[m.userData.pbrK || 'cloth']) };
  sh.uniforms.uAir = DAY_AIR; // the mirrored sky darkens with the evening (day-cycle.js)
  sh.fragmentShader = 'uniform vec3 uAir;\n' + (vc ? 'varying vec4 vPbr;\n' : 'uniform vec4 uPbr;\n#define vPbr uPbr\n') + sh.fragmentShader
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(vPbr.x, 0.04, 1.0);')
    .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = clamp(vPbr.y, 0.0, 1.0);')
    .replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>
 material.specularColor = mix(material.specularColor, vec3(${GLASS_F0.toFixed(2)}), clamp(vPbr.w, 0.0, 1.0));
 float hqMG = clamp(max(vPbr.y, vPbr.w), 0.0, 1.0);
 float hqEnv = clamp(mix(${DULL.toFixed(2)}, ${ENV_MG.toFixed(2)}, hqMG) + vPbr.z * ${COAT_ENV.toFixed(2)}, 0.0, 1.0);
 material.specularColor *= hqEnv; material.specularF90 *= hqEnv;
 #ifdef USE_CLEARCOAT
 material.clearcoat *= clamp(vPbr.z, 0.0, 1.0);
 #endif`)
    .replace('#include <lights_fragment_maps>', MAPS + `
 #if defined( RE_IndirectSpecular )
 radiance = mix(vec3(dot(radiance, vec3(0.2126, 0.7152, 0.0722))), radiance, mix(${TINT.toFixed(2)}, ${TINT_MG.toFixed(2)}, hqMG)) * hqEnv * uAir * uAir;
 #ifdef USE_CLEARCOAT
 clearcoatRadiance = mix(vec3(dot(clearcoatRadiance, vec3(0.2126, 0.7152, 0.0722))), clearcoatRadiance, mix(${TINT.toFixed(2)}, ${TINT_MG.toFixed(2)}, hqMG)) * hqEnv * uAir * uAir;
 #endif
 #endif`)
    .replace('#include <opaque_fragment>', ' outgoingLight = min(max(outgoingLight, vec3(0.0)), vec3(24.0));\n#include <opaque_fragment>'); // half-float picture: never negative, never endless
}
/** The physical copy of a model material. A subclass, so that clone() (render3d.js unitFade, the cockpit view) gives the same kind again:
 *  the shader patch travels with every copy, and whoever sets onBeforeCompile on a copy adds to the patch instead of replacing it. */
class UnitPbrMaterial extends THREE.MeshPhysicalMaterial {
  constructor(p) { super(p); this.isHqPbr = true; }
  clone() { const c = super.clone(); if (this._pbrMore) { c._pbrMore = this._pbrMore; c._pbrKey = this._pbrKey; } return c; } // the camouflage of a unit of level II or III stays on while it fades
}
Object.defineProperty(UnitPbrMaterial.prototype, 'onBeforeCompile', { configurable: true,
  get() { if (!this._pbrHook) { const m = this; this._pbrHook = (sh, r) => { patch(m, sh); if (m._pbrMore) m._pbrMore(sh, r); }; this._pbrHook.pbrHook = true; } return this._pbrHook; },
  set(fn) { if (fn && !fn.pbrHook) this._pbrMore = fn; } });
Object.defineProperty(UnitPbrMaterial.prototype, 'customProgramCacheKey', { configurable: true,
  get() { if (!this._pbrKeyFn) { const m = this; this._pbrKeyFn = () => 'hqpbr' + (m.userData.pbrV ? 'V' : 'U') + (m._pbrKey ? '|' + m._pbrKey.call(m) : m._pbrMore ? '|' + m._pbrMore.toString() : ''); this._pbrKeyFn.pbrHook = true; } return this._pbrKeyFn; },
  set(fn) { if (fn && !fn.pbrHook) this._pbrKey = fn; } });

const CHAR_HEX = new Set(HEX.char.split(' '));
/** Is m a material of the unit models (models3d.js mat() and its per-kind copies, or the soot of buildWreck)? */
const isSource = (m) => m && m.isMeshLambertMaterial && !m.transparent && (skinned(m) ? true : !m.map && m.userData.hqOn === undefined) && m.userData.hqOf === undefined && m.userData.hqId === undefined
  && (m.userData.src !== undefined || (!m.vertexColors && CHAR_HEX.has(m.color.getHexString())));

function copyOf(s, m) {
  let r = s.recs.get(m.uuid);
  if (!r) {
    const vc = !!m.vertexColors, k = vc ? null : guess(String(m.userData.src && m.userData.src !== 'vc' ? m.userData.src : '#' + m.color.getHexString()).replace('#', '').toLowerCase(), false);
    const c = new UnitPbrMaterial({ color: m.color, vertexColors: vc, side: m.side, fog: m.fog, flatShading: m.flatShading, envMap: s.env, envMapIntensity: ENV,
      map: m.map, roughness: 0.6, metalness: 0, clearcoat: vc || KIND[k][2] > 0 ? 1 : 0, clearcoatRoughness: COAT_ROUGH });
    c.name = m.name; c.userData = { pbr: m.uuid, pbrV: vc, pbrK: k, src: m.userData.src };
    const fl = s.ctx.following(), q = fl && fl.dbl && fl.dbl.find((x) => x[0] === m); // the original is drawn from both sides just now (cockpit view): the copy too, and both go back together
    if (q) { c.side = THREE.DoubleSide; fl.dbl.push([c, q[1]]); }
    if (m.userData.camo || m.userData.glow) { c.onBeforeCompile = skinless(m); c.customProgramCacheKey = skinlessKey(m); } // the camouflage of level II and III (model-level-veh.js)
    if (skinned(m)) unitSkin(c, m.userData.usSoft); // the surfaces of unit-skin.js: here they also steer roughness and metal
    s.recs.set(m.uuid, r = { orig: m, copy: c });
  }
  return r;
}
function tag(s, g, soft) { // roughness, metal, coat and glass of every corner, from its colour (once per geometry)
  if (g.attributes.aPbr) return;
  const col = g.attributes.color, n = col.count, a = new Uint8Array(n * 4), memo = s.memo[soft ? 1 : 0];
  let lr = -1, lg = -1, lb = -1, v = null;
  for (let i = 0; i < n; i++) {
    const r = col.getX(i), gg = col.getY(i), b = col.getZ(i);
    if (r !== lr || gg !== lg || b !== lb) {
      lr = r; lg = gg; lb = b;
      const hex = _c.setRGB(r, gg, b).getHexString(); v = memo.get(hex);
      if (!v) { v = KIND[guess(hex, soft)].map((x) => Math.round(x * 255)); memo.set(hex, v); }
    }
    a[i * 4] = v[0]; a[i * 4 + 1] = v[1]; a[i * 4 + 2] = v[2]; a[i * 4 + 3] = v[3];
  }
  g.setAttribute('aPbr', new THREE.BufferAttribute(a, 4, true));
  s.geos.set(g, []); g.addEventListener('dispose', s.onGeo);
}
function swap(s, o, soft) {
  const m = o.material;
  if (!m || Array.isArray(m) || m.isHqPbr || !isSource(m)) return;
  if (m.vertexColors) { if (!o.geometry.attributes.color) return; tag(s, o.geometry, soft || o.isSkinnedMesh); const l = s.geos.get(o.geometry); if (l) l.push(o); }
  else s.loose.add(o);
  o.material = copyOf(s, m).copy; s.meshes.add(o);
}
const walk = (s, root, soft) => root.traverse((o) => { if (o.isMesh) swap(s, o, soft); });
function unit(s, u, e) {
  const soft = u.t === 'sol';
  if (soft) s.soft.add(e.group);
  walk(s, e.group, soft);
  if (e.dyn) for (const v of Object.values(e.dyn)) if (v && v.isObject3D && !v.parent) walk(s, v, soft); // a body that is not hung in just now (the near or the far body of a soldier)
  if (e.fm) for (const f of e.fm) { // fading out of the fog: the see-through copy and the material it goes back to
    if (!isSource(f[1])) continue;
    const r = copyOf(s, f[1]), o = f[0];
    if (f[1].vertexColors) { if (!o.geometry.attributes.color) continue; tag(s, o.geometry, soft || o.isSkinnedMesh); }
    const c = r.copy.clone(); c.transparent = true; c.depthWrite = false; c.userData.o0 = f[2].userData.o0; c.opacity = f[2].opacity;
    if (o.material === f[2]) o.material = c; f[2].dispose(); f[1] = r.copy; f[2] = c; s.meshes.add(o);
  }
}
/** New units at once; everything under dyn (wrecks, the fallen, bodies that changed) when `all` is set. */
function sweep(s, all) {
  for (const [u, e] of s.ctx.units()) if (all || !s.seen.has(e)) { s.seen.add(e); if (!u.ghost) unit(s, u, e); }
  if (!all) return;
  for (const c of s.ctx.dyn.children) if (!s.soft.has(c)) walk(s, c, false);
  for (const o of s.loose) { let p = o; while (p.parent) p = p.parent; if (p !== s.ctx.scene) { const m = o.material, r = m && m.isHqPbr ? s.recs.get(m.userData.pbr) : null; if (r) o.material = r.orig; s.loose.delete(o); s.meshes.delete(o); } } // a wreck that was cleared away: forget its plates
}

register('pbr', {
  skins: ['desert'],
  cost: 0.4, // ms per frame at 1600 x 900 (node test/hq-fx.mjs cost pbr, 18.12.2026, under load of 7 sessions: three runs 1.3, 0.3, -1.2 = noise; the serial re-measure is due); see docs/packages/aaa-grafik/pbr/numbers.json
  init(ctx) {
    const s = { ctx, recs: new Map() /* uuid of the original -> { orig, copy } */, meshes: new Set(), loose: new Set() /* one-colour meshes: no geometry of their own to watch */, geos: new Map() /* tagged geometry -> its meshes */, seen: new WeakSet(), soft: new WeakSet(), env: skyEnv(), n: 0, memo: [new Map(), new Map()] };
    s.onGeo = (ev) => { const g = ev.target, ms = s.geos.get(g); if (ms) for (const o of ms) s.meshes.delete(o); s.geos.delete(g); g.removeEventListener('dispose', s.onGeo); };
    sweep(s, true);
    return s;
  },
  update(s) {
    const env = skyEnv();
    if (env !== s.env) { s.env = env; for (const r of s.recs.values()) { r.copy.envMap = env; r.copy.needsUpdate = true; } } // sky-env.js was switched while this effect is alive
    sweep(s, ++s.n % 20 === 0);
  },
  dispose(s) {
    const fl = s.ctx.following();
    for (const [, e] of s.ctx.units()) if (e.fm) for (const f of e.fm) { // a unit fading out of the fog wears see-through copies (render3d.js unitFade): give it copies of the original again
      const r = f[1] && f[1].isHqPbr ? s.recs.get(f[1].userData.pbr) : null; if (!r) continue;
      const c = r.orig.clone(); c.transparent = true; c.depthWrite = false; c.userData.o0 = f[2].userData.o0; c.opacity = f[2].opacity;
      if (f[0].material === f[2]) f[0].material = c; f[2].dispose(); f[1] = r.orig; f[2] = c;
    }
    for (const o of s.meshes) { const m = o.material, r = m && m.isHqPbr ? s.recs.get(m.userData.pbr) : null; if (r && m === r.copy) o.material = r.orig; }
    if (fl && fl.dbl) for (const q of [...fl.dbl]) { const r = q[0].isHqPbr ? s.recs.get(q[0].userData.pbr) : null; if (r && !fl.dbl.some((x) => x[0] === r.orig)) { fl.dbl.push([r.orig, r.orig.side]); r.orig.side = THREE.DoubleSide; r.orig.needsUpdate = true; } } // the camera sits inside a unit: its materials are drawn from both sides until it leaves
    for (const r of s.recs.values()) { hqForget(r.copy); r.copy.dispose(); }
    for (const g of s.geos.keys()) { g.deleteAttribute('aPbr'); g.removeEventListener('dispose', s.onGeo); }
    s.recs.clear(); s.meshes.clear(); s.loose.clear(); s.geos.clear();
  },
});
