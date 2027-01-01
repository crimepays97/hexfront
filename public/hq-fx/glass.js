// hq-fx/glass.js - point 11: glass mirrors the sky (docs/packages/aaa-grafik.md).
// Two kinds of glass, two places:
//   glass of the units (windscreens, canopies, periscopes): part of the physical unit material, pbr.js (row `glass` of its table, GLASS_F0).
//       One mesh is one shader, so two effects cannot both own it; with pbr switched off the unit glass is plain again.
//   glass of the world (windows and shop fronts of the houses, panes of the base buildings): this file. hq-tex.js already knows in its
//       shader which pixel is glass (material number GLASS, the flag hqIsGlass) and gives it a sun highlight and a fixed sky tint. Here every
//       material hq-tex.js has switched on gets one more step at the end of its shader: on glass pixels the fixed tint is replaced by the real
//       sky of sky-env.js in the mirrored direction (SKY_GLSL, sharp, no texture), stronger at flat angles, and the pane itself turns a little
//       darker, as a room behind glass looks from outside. hq-tex.js is not changed: its hook stays and is called first.
// A pane on a wall mirrors what lies in front of the house; seen from above that is the street. So the mirrored direction is lifted towards
// the horizon (LIFT): the pane shows the bright band of sky over the roofs opposite, as a window does for someone standing in the street.
// Off: every hook is taken away again and the materials compile as hq-tex.js made them.
import { DAY_AIR } from '../day-cycle.js';
import { register } from './index.js';
import { SKY_GLSL } from './sky-env.js';
import { GLASS } from '../world-mats.js';
import { keepUniforms } from '../keep-uniforms.js';

// chosen by the AI: mirror strength straight on, how much of the lit pane colour stays, how far the mirrored direction is lifted, strength of the mirror picture
const F0 = 0.1, KEEP = 0.55, LIFT = 0.9, UP = 0.1, GAIN = 0.35, GREY = 0.45; // GREY: how much of the pane's own colour and of the sky's colour is taken out (window blue was over-saturated, 19.12.2026)
const f = (v) => v.toFixed(3);
const FAKE = /[ \t]*if \(hqIsGlass > 0\.5\) \{ float fr = [^\n]*\n/; // the fixed sky tint of hq-tex.js: replaced, if its text is still the one known here (else both add up, a little brighter)
const BLOCK = `
  if (hqIsGlass > 0.5) {
    vec3 hqgE = normalize(vViewPosition), hqgNn = normalize(normal);
    float hqgC = clamp(dot(hqgNn, hqgE), 0.0, 1.0), hqgF = ${f(F0)} + ${f(1 - F0)} * pow(1.0 - hqgC, 5.0);
    vec3 hqgR = inverseTransformDirection(reflect(-hqgE, hqgNn), viewMatrix);
    hqgR.y = mix(hqgR.y, abs(hqgR.y), ${f(LIFT)}) + ${f(UP)};
    vec3 hqgP = max(outgoingLight, vec3(0.0)), hqgS = min(hqSkyColor(hqgR), vec3(4.0)) * uAir * uAir;
    hqgP = mix(hqgP, vec3(dot(hqgP, vec3(0.2126, 0.7152, 0.0722))), ${f(GREY)});
    hqgS = mix(hqgS, vec3(dot(hqgS, vec3(0.2126, 0.7152, 0.0722))), ${f(GREY)});
    outgoingLight = hqgP * ${f(KEEP)} + hqgS * (hqgF * ${f(GAIN)});
  }
#include <opaque_fragment>`;

function hook(s, m) {
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey;
  s.hooked.set(m, { prev, key });
  m.addEventListener?.('forget', () => s.hooked.delete(m));
  const dress = (sh, r) => {
    prev.call(m, sh, r);
    if (!m.userData.hqOn || !sh.fragmentShader.includes('hqIsGlass') || sh.fragmentShader.includes('hqSkyColor')) return; // only while hq-tex.js has its own step in the shader
    sh.uniforms.uAir = DAY_AIR; // the mirrored sky darkens with the evening (day-cycle.js)
    sh.fragmentShader = 'uniform vec3 uAir;\n' + SKY_GLSL + sh.fragmentShader.replace(FAKE, '').replace('#include <opaque_fragment>', BLOCK);
  };
  m.onBeforeCompile = (sh, r) => { dress(sh, r); keepUniforms(m, sh); };
  m.customProgramCacheKey = () => key.call(m) + (m.userData.hqOn ? '|hqgl' : '');
  m.userData.hqGlass = true; m.needsUpdate = true;
}
/** Every material hq-tex.js has switched on and that can show glass: the ones whose faces carry their material (aMat), and the one-material copies that are glass. */
function find(s) {
  s.ctx.scene.traverse((o) => {
    if (!o.isMesh) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (!m || m.userData.hqOn !== true || s.hooked.has(m) || typeof m.onBeforeCompile !== 'function') continue;
      if (m.userData.hqId !== undefined && m.userData.hqId !== GLASS) continue;
      if (m.userData.usk === m.uuid) continue; // a unit (unit-skin.js): its panes mirror through its own step
      hook(s, m);
    }
  });
}

register('glass', {
  skins: ['desert'],
  cost: 0.1, // ms per frame at 1600 x 900 (node test/hq-fx.mjs cost glass, 18.12.2026): a few lines on glass pixels only
  init(ctx) { const s = { ctx, hooked: new Map(), n: 0 }; find(s); return s; },
  update(s) { if (++s.n % 45 === 0) find(s); }, // houses and bases are built and rebuilt while the game runs, and the pictures of hq-tex.js arrive late
  dispose(s) {
    for (const [m, h] of s.hooked) { m.onBeforeCompile = h.prev; m.customProgramCacheKey = h.key; delete m.userData.hqGlass; m.dispose(); m.needsUpdate = true; } // dispose(): the program with the mirror step is let go at once, also of panes that are not in view (they compile again when drawn)
    s.hooked.clear();
  },
});
