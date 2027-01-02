// The ground of the field in the high-quality mode (Ben 18.12.2026: sand and lanes look blurred and plain next to the houses).
// The ground is one painted picture over the whole field (half a pixel per field unit): its colours stay, and in this mode the pictures the houses
// already use are laid over it by position: gravelly sand everywhere, cracked packed earth where the painting is dark (the trodden lanes, the
// soft dark base of the town), each in two sizes so no repeat shows, with their bumps tilting the light. Nothing is fetched for it.
// While the mode is off the shader is the one it was before. The values are chosen by the AI (CLAUDE.md).
import { TEX } from './world-mats.js';
import { hqUniforms, hqReady } from './hq-tex.js';
import { is2050 } from './map-theme.js';
import { reliefGround } from './relief.js';
import { keepUniforms } from './keep-uniforms.js';

const SAND = TEX.indexOf('gravelly_sand'), EARTH = TEX.indexOf('dry_ground_01');
const FINE = 7.0, WIDE = 1.9; // pictures per world unit, small and large lay
const DEPTH = [0.003, 0.0028]; // sand, earth: how deep the relief goes, world units (a storey of a house is 0.67). About two hundredths of a picture: deeper, and the cracks smear into streaks
const AMT = 0.85, BUMP = 0.55; // how much of the picture's light and dark, how strongly the bumps tilt the light

/** m: the material of the ground (after detailize, which gives the world position vDW). Returns tick(): call once per frame. */
export function hqGround(m) {
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey ? m.customProgramCacheKey() : '';
  let on = false; const soft = { value: 1 }; // how much of the pictures shows: little in the style 2050, whose ground is smooth
  const dress = (sh, r) => {
    if (prev) prev(sh, r);
    if (!on) return;
    sh.uniforms.uHqSoft = soft; sh.uniforms.tHqC = hqUniforms.tHqC; sh.uniforms.tHqN = hqUniforms.tHqN;
    // each spot reads only the pictures it shows (sand, or earth, or both where they meet): the ground fills most of the screen
    sh.fragmentShader = `uniform float uHqSoft; uniform highp sampler2DArray tHqC; uniform highp sampler2DArray tHqN; vec3 hqgN = vec3(0.0, 0.0, 1.0);
      vec3 hqgC(vec2 p, float l, vec2 dx, vec2 dy) { vec3 c = textureGrad(tHqC, vec3(p, l), dx, dy).rgb * 2.0; return c * c; } // colour / its own mean, square-root packed (hq-tex.js)\n` + reliefGround(sh, { sand: SAND, earth: EARTH, scale: [FINE, FINE * 0.8], depth: DEPTH }) + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      { vec2 p = vDW.xz, gx = dFdx(p), gy = dFdy(p); float lum = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));
        float e = 1.0 - smoothstep(0.2, 0.34, lum); // the painting is dark there: trodden earth
        float hqgS; p += reliefShift(p, e, gx, gy, cameraPosition - vDW, uHqSoft, hqgS); // relief.js: down to where the view ray meets the ground
        vec2 pf = p * ${FINE.toFixed(2)}, pe = vec2(p.y, -p.x) * ${(FINE * 0.8).toFixed(2)} + 0.17, n = vec2(0.5);
        vec3 sand = vec3(1.0), earth = vec3(1.0);
        if (e < 0.995) { sand = hqgC(pf, ${SAND}.0, gx * ${FINE.toFixed(2)}, gy * ${FINE.toFixed(2)}); n = textureGrad(tHqN, vec3(pf, ${SAND}.0), gx * ${FINE.toFixed(2)}, gy * ${FINE.toFixed(2)}).xy; }
        if (e > 0.005) { earth = hqgC(pe, ${EARTH}.0, gx.yx * ${(FINE * 0.8).toFixed(2)}, gy.yx * ${(FINE * 0.8).toFixed(2)}); n = mix(n, textureGrad(tHqN, vec3(pe, ${EARTH}.0), gx.yx * ${(FINE * 0.8).toFixed(2)}, gy.yx * ${(FINE * 0.8).toFixed(2)}).xy, e); }
        vec3 wide = hqgC(p * ${WIDE.toFixed(2)} + 0.31, ${SAND}.0, gx * ${WIDE.toFixed(2)}, gy * ${WIDE.toFixed(2)}); // the same picture laid large breaks the repeat
        diffuseColor.rgb *= mix(vec3(1.0), mix(sand, earth, e) * mix(vec3(1.0), wide, 0.45), ${AMT.toFixed(2)} * uHqSoft) * hqgS;
        n = n * 2.0 - 1.0; hqgN = normalize(vec3(n * ${BUMP.toFixed(2)} * uHqSoft, 1.0)); }`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      normal = normalize(normal + (viewMatrix * vec4(hqgN.x, 0.0, hqgN.y, 0.0)).xyz);`);
  };
  m.onBeforeCompile = (sh, r) => { dress(sh, r); keepUniforms(m, sh); };
  m.customProgramCacheKey = () => key + (on ? 'hqg' : '');
  m.userData.hqTry = (v) => { on = v; m.needsUpdate = true; }; // to build the shader before it is asked for (render3d.js warmSurfaces)
  return () => { soft.value = is2050() ? 0.4 : 1; const v = hqReady(); if (v !== on) { on = v; m.needsUpdate = true; } };
}
