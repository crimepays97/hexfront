// unit-skin.js - real surfaces for the unit models (Bene 01.01.2027: "textures are flat, every unit looks like it's made of plastic").
// The models are drawn in plain colours per corner and have no texture coordinates, so the surface is laid on by position, as hq-tex.js does
// for the houses, from the same photos (no picture is loaded twice): weave on cloth, grain and scratches on paint and steel, tread on rubber.
// What a part is made of is read in the shader from its colour (grey = steel or rubber, brown = wood or leather, dark blue = glass, a man's
// other colours = cloth or skin, a machine's = paint). On top of the picture comes what the desert does to everything that moves in it:
// dust on what faces the sky, dust thrown up onto wheels, tracks, boots and lower hulls, and grime running down the sides.
//   unitSkin(m, soft)   makes a unit material able to show it (soft: it dresses men, not machines). Off until the surfaces are on (hq-tex.js hqSet);
//                       the performance mode pays nothing. A copy of such a material (kind-mat.js, fading, the physical copy of hq-fx/pbr.js) is dressed again.
//   SKIN.dust           colour of the dust (linear rgb), set per world
// Only looks; the rules know nothing of it. All values chosen by the AI.
import { HQ_U, hqJoin } from './hq-tex.js';
import { TEX } from './world-mats.js';
import { keepUniforms } from './keep-uniforms.js';

const L = (name) => { const i = TEX.indexOf(name); if (i < 0) throw new Error('unit-skin: no picture ' + name); return i.toFixed(1); };
export const SKIN = { dust: { value: [0.50, 0.40, 0.27] }, amount: { value: 1 } };
const SCALE = 100; // model units (one field unit of the model files) per unit of a geometry: a man is 18 tall, a tank about 70 long

const HEAD_V = 'varying vec3 vUsP; varying vec3 vUsO;\n';
const HEAD_F = `uniform highp sampler2DArray tHqC; uniform highp sampler2DArray tHqN; uniform mat3 normalMatrix; uniform vec3 uUsDust; uniform float uUsAmt;
varying vec3 vUsP; varying vec3 vUsO;
float usRough = 1.0, usGloss = 0.0, usGlass = 0.0, usDustK = 0.0, usChip = 0.0; vec3 usBend = vec3(0.0);
vec3 usUnpack(vec4 n, float bump) { vec2 xy = (n.xy * 2.0 - 1.0) * bump; return vec3(xy, sqrt(max(0.05, 1.0 - dot(xy, xy)))); }
`;
// kinds: 1 cloth, 2 skin, 3 paint, 4 steel, 5 rubber, 6 wood or leather, 7 glass, 8 gun metal, 9 bright (lamps, markings, team colour: left alone but for dust),
// 10 the oiled wood of a rifle in a man's hands: a dark brown more saturated than any skin or leather (the WOOD colours of model-guns.js, Bene 01.01.2027)
const COLOR_F = (soft) => `
  {
  #ifdef USE_COLOR
    vec3 usC = vColor.rgb;
  #else
    vec3 usC = diffuse;
  #endif
    vec3 usG = sqrt(max(usC, vec3(0.0))); // about the colour as the model names it
    float mx = max(usG.r, max(usG.g, usG.b)), mn = min(usG.r, min(usG.g, usG.b)), li = 0.5 * (mx + mn), ch = mx - mn, sa = ch / max(0.02, 1.0 - abs(2.0 * li - 1.0));
    float hue = ch < 0.004 ? 0.0 : mx == usG.r ? mod((usG.g - usG.b) / ch, 6.0) : mx == usG.g ? (usG.b - usG.r) / ch + 2.0 : (usG.r - usG.g) / ch + 4.0; hue /= 6.0;
    int k; bool brown = hue > 0.02 && hue < 0.14;
    if (hue > 0.45 && hue < 0.72 && sa > 0.37 && li < 0.3) k = 7; // glass is clearly blue-green (0.40 and more, measured on the linear colour); the anthracite paint of the Tigr (0.33) is not
    else if (sa < ${soft ? '0.09' : '0.13'}) k = li < 0.19 ? ${soft ? 8 : 5} : li < 0.6 ? 4 : ${soft ? 1 : 3};
    else if (sa > 0.62 && li > 0.3) k = 9;
    else if (brown && li < 0.31 && sa > 0.62) k = ${soft ? 10 : 6};
    else if (brown && li < 0.36 && sa > 0.28) k = 6;
    else k = ${soft ? '(brown && hue < 0.1 && sa > 0.24 && sa < 0.6 && li > 0.3 && li < 0.76) ? 2 : 1' : '3'};
    float lay = 0.0, tile = 1.0, bump = 0.0, det = 0.0, grey = 1.0, dustUp = 0.0, dustLow = 0.0, lowH = 1.0, runs = 0.0, pit = 1.0;
    if (k == 1) { lay = ${L('rough_linen')}; tile = 2.6; bump = 0.9; det = 0.8; usRough = 0.95; dustUp = 0.16; dustLow = 0.5; lowH = 5.5; }
    else if (k == 2) { usRough = 0.55; usGloss = 0.05; }
    else if (k == 3) { lay = ${L('green_metal_rust')}; tile = 34.0; bump = 0.55; det = 0.5; usRough = 0.62; usGloss = 0.1; dustUp = 0.24; dustLow = 0.6; lowH = 8.0; runs = 0.24; }
    else if (k == 4) { lay = ${L('rusty_metal_sheet')}; tile = 22.0; bump = 0.6; det = 0.55; usRough = 0.42; usGloss = 0.55; dustUp = 0.2; dustLow = 0.5; lowH = 8.0; runs = 0.15; }
    else if (k == 5) { lay = ${L('rubberized_track')}; tile = 9.0; bump = 1.0; det = 0.7; usRough = 0.85; usGloss = 0.04; dustUp = 0.16; dustLow = 0.4; lowH = 9.0; }
    else if (k == 6) { lay = ${soft ? L('brown_leather') : L('weathered_brown_planks')}; tile = ${soft ? '5.0' : '12.0'}; bump = 0.9; det = 0.75; grey = 0.0; usRough = ${soft ? '0.6' : '0.85'}; usGloss = ${soft ? '0.1' : '0.0'}; dustUp = 0.25; dustLow = 0.6; lowH = 6.0; }
    else if (k == 7) { usGlass = 1.0; usRough = 0.1; usGloss = 1.0; dustUp = 0.16; dustLow = 0.3; lowH = 6.0; }
    else if (k == 8) { lay = ${L('rusty_metal_sheet')}; tile = 7.0; bump = 0.35; det = 0.3; usRough = 0.4; usGloss = 0.45; dustUp = 0.1; }
    else if (k == 10) { lay = ${L('weathered_brown_planks')}; tile = 5.0; bump = 0.6; det = 0.85; grey = 0.0; usRough = 0.5; usGloss = 0.16; dustUp = 0.08; }
    else { dustUp = 0.25; dustLow = 0.5; lowH = 7.0; }
    vec3 no = normalize(vUsO), pm = vUsP * ${SCALE.toFixed(1)};
    float soil = textureLod(tHqC, vec3(pm.xz * 0.021 + pm.y * 0.013, ${L('rough_plaster_broken')}), 1.0).g; soil = clamp(soil * soil * 4.0, 0.0, 2.0); // soft blotches a hand or two wide: nothing weathers evenly
    if (lay > 0.0) {
      vec3 w = pow(abs(no), vec3(6.0)); w /= (w.x + w.y + w.z);
      vec3 p = pm / tile, gx = dFdx(p), gy = dFdy(p);
      vec4 c = vec4(0.0), n = vec4(0.0); vec3 tn = vec3(0.0); float ws = 0.0;
      if (w.x > 0.03) { vec4 q = textureGrad(tHqN, vec3(p.zy, lay), gx.zy, gy.zy); c += textureGrad(tHqC, vec3(p.zy, lay), gx.zy, gy.zy) * w.x; n += q * w.x; vec3 t = usUnpack(q, bump); tn += vec3(t.xy + no.zy, abs(t.z) * no.x).zyx * w.x; ws += w.x; }
      if (w.y > 0.03) { vec4 q = textureGrad(tHqN, vec3(p.xz, lay), gx.xz, gy.xz); c += textureGrad(tHqC, vec3(p.xz, lay), gx.xz, gy.xz) * w.y; n += q * w.y; vec3 t = usUnpack(q, bump); tn += vec3(t.xy + no.xz, abs(t.z) * no.y).xzy * w.y; ws += w.y; }
      if (w.z > 0.03) { vec4 q = textureGrad(tHqN, vec3(p.xy, lay), gx.xy, gy.xy); c += textureGrad(tHqC, vec3(p.xy, lay), gx.xy, gy.xy) * w.z; n += q * w.z; vec3 t = usUnpack(q, bump); tn += vec3(t.xy + no.xy, abs(t.z) * no.z) * w.z; ws += w.z; }
      c /= ws; n /= ws;
      vec3 ratio = c.rgb * c.rgb * 4.0; float rl = dot(ratio, vec3(0.3, 0.59, 0.11));
      ratio = mix(ratio, vec3(rl), grey);
      diffuseColor.rgb *= max(vec3(0.3), mix(vec3(1.0), ratio, det));
      usBend = normalize(tn) - no;
      usRough = clamp(usRough + (n.b - 0.5) * 0.5, 0.3, 1.0); // not smoother: a mirror-smooth grain sparkled white over a whole dark wall that faced the sun (the stern of the Tigr)
      pit = clamp(1.6 - rl * 0.9, 0.35, 1.5); // dust gathers in what lies deeper: the tread of a tyre, the weave, the scratches
      if (k == 8) { float rub = smoothstep(0.6, 1.0, rl) * smoothstep(0.95, 1.4, soil); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.2, 0.21, 0.22), rub * 0.4); usGloss = mix(usGloss, 0.8, rub); } // the blueing rubbed down to bare steel where hands and slings wear it; kept faint: black armour and webbing are this kind too
      if (k == 10) diffuseColor.rgb *= 1.35; // the photo is grey old timber: keep the warm oiled tone of the model
      if (k == 3) { usChip = smoothstep(0.62, 0.42, rl) * smoothstep(0.9, 1.25, soil); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.12, 0.09), usChip * 0.8); } // paint chipped down to the primer and the first rust
    }
    diffuseColor.rgb *= mix(1.0, 0.72 + 0.28 * soil, k == 9 || k == 2 ? 0.25 : 0.7); // sun-bleached and grimy patches
    float side = 1.0 - smoothstep(0.3, 0.8, abs(no.y));
    if (runs > 0.0) { vec2 sp = abs(no.x) > abs(no.z) ? pm.zy : pm.xy; float run = textureLod(tHqC, vec3(sp.x / 7.0, sp.y / 90.0 + 0.2, ${L('rough_plaster_broken')}), 0.0).g; diffuseColor.rgb *= 1.0 - smoothstep(0.5, 0.34, run) * side * runs; } // rain and oil have run down the sides
    float up = smoothstep(0.3, 0.95, no.y), low = smoothstep(lowH, lowH * 0.12, pm.y + (soil - 1.0) * lowH * 0.35);
    usDustK = clamp((up * dustUp * (0.3 + 0.7 * soil) + low * dustLow * (0.5 + 0.5 * soil) * (0.45 + 0.55 * max(side, up))) * pit * uUsAmt, 0.0, 0.8);
    float dl = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11));
    diffuseColor.rgb = mix(diffuseColor.rgb, uUsDust * (0.8 + 0.5 * dl) * (0.8 + 0.2 * soil), usDustK);
    usRough = mix(usRough, 1.0, usDustK); usGloss *= 1.0 - usDustK; usGlass *= 1.0 - usDustK * 0.7;
  }
#include <alphamap_fragment>`; // after everything that paints the part (the camouflage of model-level-veh.js)
const NORMAL_F = `#include <normal_fragment_maps>
  normal = normalize(normal + normalMatrix * usBend * (1.0 - usDustK * 0.6));
`;
// the plain (Lambert) material: a highlight of the sun; glass mirrors a bit of sky at flat angles. The physical copy of the HQ mode takes roughness and metal instead.
const OPAQUE_F = `
  #if NUM_DIR_LIGHTS > 0
  if (usGloss > 0.0) {
    vec3 usL = directionalLights[0].direction, usE = normalize(vViewPosition), usH = normalize(usL + usE);
    float a2 = usRough * usRough, sh = 2.0 / max(0.0004, a2 * a2) - 2.0, nl = max(dot(normal, usL), 0.0), nh = max(dot(normal, usH), 0.0);
    vec3 f0 = mix(vec3(0.04), diffuseColor.rgb, usGloss * (1.0 - usGlass));
    float usSh = 1.0;
    #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
      DirectionalLightShadow usS = directionalLightShadows[0];
      usSh = receiveShadow ? getShadow(directionalShadowMap[0], usS.shadowMapSize, usS.shadowIntensity, usS.shadowBias, usS.shadowRadius, vDirectionalShadowCoord[0]) : 1.0;
    #endif
    outgoingLight += directionalLights[0].color * f0 * min(usGlass > 0.3 ? 6.0 : 0.45, usGloss * nl * (sh + 8.0) * 0.0398 * pow(nh, sh)) * usSh; // only glass may glint
    if (usGlass > 0.3) { float fr = pow(1.0 - max(dot(normal, usE), 0.0), 3.0); outgoingLight += vec3(0.42, 0.52, 0.62) * (0.015 + 0.28 * fr) * usGlass; }
  }
  #endif
  #include <opaque_fragment>`;
const PHYS_F = ` roughnessFactor = clamp(mix(roughnessFactor + (usRough - 0.6) * 0.5, 1.0, usDustK), 0.05, 1.0);
 metalnessFactor = clamp(mix(metalnessFactor, 0.7, usChip * 0.6) * (1.0 - usDustK), 0.0, 1.0);
#include <lights_physical_fragment>`;

const raw = (m) => (m.isHqPbr ? m._pbrMore : m.onBeforeCompile), rawKey = (m) => (m.isHqPbr ? m._pbrKey : m.customProgramCacheKey);
/** The hook a material had before it was dressed (for a copy that is dressed anew). */
export const skinless = (m) => { const h = raw(m); return h?.usRaw !== undefined ? h.usRaw : h; };
export const skinlessKey = (m) => { const h = rawKey(m); return h?.usRaw !== undefined ? h.usRaw : h; };

/** Is m itself dressed? (A plain clone() carries the mark of its original along, without the step.) */
export const skinned = (m) => !!m && m.userData.usk === m.uuid;
/** Makes a material of the unit models able to show real surfaces. Safe to call again for the same material. */
export function unitSkin(m, soft = m.userData.usSoft) {
  if (!m || skinned(m)) return m;
  const before = skinless(m) || null, key = skinlessKey(m) || null;
  m.userData.usk = m.uuid; m.userData.usSoft = soft ? 1 : 0;
  const dress = (sh, r) => {
    if (before) before.call(m, sh, r);
    if (m.userData.hqOn && !sh.vertexShader.includes('varying vec3 vUsP')) {
      sh.uniforms.tHqC = HQ_U.tHqC; sh.uniforms.tHqN = HQ_U.tHqN; sh.uniforms.uUsDust = SKIN.dust; sh.uniforms.uUsAmt = SKIN.amount;
      sh.vertexShader = HEAD_V + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vUsP = position; vUsO = normal;');
      sh.fragmentShader = HEAD_F + sh.fragmentShader.replace('#include <alphamap_fragment>', COLOR_F(!!m.userData.usSoft)).replace('#include <normal_fragment_maps>', NORMAL_F);
      sh.fragmentShader = m.isMeshPhysicalMaterial || m.isMeshStandardMaterial ? sh.fragmentShader.replace('#include <lights_physical_fragment>', PHYS_F) : sh.fragmentShader.replace('#include <opaque_fragment>', OPAQUE_F);
    }
    keepUniforms(m, sh);
  };
  dress.usRaw = before;
  const keyFn = () => (key ? key.call(m) : '') + (m.userData.hqOn ? '|usk' + m.userData.usSoft : '');
  keyFn.usRaw = key;
  m.onBeforeCompile = dress; m.customProgramCacheKey = keyFn;
  hqJoin(m);
  return m;
}
/** A copy of a dressed material (clone() leaves the hooks behind and copies the marks): dressed like its original, with the original's own hook below. */
export function skinCopy(from, to) {
  if (!skinned(from)) return to;
  const h = skinless(from), k = skinlessKey(from);
  delete to.userData.usk; delete to.userData.hqOn;
  if (h) to.onBeforeCompile = h; if (k) to.customProgramCacheKey = k;
  return unitSkin(to, from.userData.usSoft);
}
const bares = new WeakMap();
/** Everything under root in materials without the photos, for a canvas of its own (card-model.js): the photos live in the graphics memory of the big canvas only. In a small one they
 *  were black, and every surface fell to about a third of its light (Bene 01.01.2027: "the lighting of the models in the info window is wrong"). The models of the field keep theirs. */
export function bareModel(root) {
  const bare = (m) => {
    if (!skinned(m)) return m;
    let c = bares.get(m);
    if (!c) { c = new m.constructor().copy(m); c.userData = { ...m.userData }; delete c.userData.usk; delete c.userData.hqOn; const h = skinless(m), k = skinlessKey(m); if (h) c.onBeforeCompile = h; if (k) c.customProgramCacheKey = k; bares.set(m, c); }
    return c;
  };
  root.traverse((o) => { if (o.material) o.material = Array.isArray(o.material) ? o.material.map(bare) : bare(o.material); });
  return root;
}
