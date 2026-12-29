// sim-edge.js - where the simulation ends (Bene, 29.12.2026, after the floor of Toribash): the land round the field stays as it is, behind it the world runs out in steps, tile by tile,
// into the plain grid of a measuring table: first the colours go, then the things. Looks only. render3d.js applySkin lays it over the surroundings of the theme that is on.
import * as THREE from 'three';

/** In units of the field group (100 field units): from: how far out the land stays whole, step: how deep one of the five steps is, tile: the side of a tile. */
export const EDGE = { from: 70, step: 7, tile: 4, steps: 5 };
/** The table of each theme: its floor and its lines. */
const TABLE = { desert: [0xc9bca3, 0xece3d0], terra: [0xb4c2cc, 0xdfe9ef], y2050: [0xb4c2cc, 0xdfe9ef], flat: [0xe9ebed, 0xc9d0d7] };
const U = { uSimB: { value: new THREE.Vector4(1, 1, 1, 1) }, uSimG: { value: new THREE.Color() }, uSimL: { value: new THREE.Color() }, uSimH: { value: new THREE.Color() } }; // uSimB: half length, half width, scale of the field group; uSimH: the haze by day

const f = (v) => v.toFixed(2), OUT = EDGE.from + EDGE.step * EDGE.steps;
const PARS_V = `#ifdef USE_FOG
 varying float vFogDepth; varying vec3 vSimW;
#endif`;
const VERT = `#ifdef USE_FOG
 vFogDepth = -mvPosition.z; vSimW = (vec4(mvPosition.xyz - viewMatrix[3].xyz, 0.0) * viewMatrix).xyz / uSimB.z;
#endif`;
const PARS_F = `#ifdef USE_FOG
 varying float vFogDepth; varying vec3 vSimW; uniform vec3 fogColor, uSimG, uSimL, uSimH; uniform float fogNear, fogFar; uniform vec4 uSimB;
 #ifdef SIM_GROUND
 #define SIM_LOW 1.0
 #else
 #define SIM_LOW step(vSimW.y, 0.35)
 #endif
 float simD(vec2 p) { return length(max(abs(p) - uSimB.xy, 0.0)); }
#endif`;
const FRAG = `#ifdef USE_FOG
 vec2 simW = fwidth(vSimW.xz); float simR = simD(vSimW.xz);
 #ifdef SIM_FLAT
 gl_FragColor.a *= 1.0 - smoothstep(0.5, 5.0, simR);
 #endif
 #if !defined(SIM_CLEAR) && !defined(SIM_KEEP)
 #ifdef SIM_GROUND
 #define SIM_CUT 0.35
 #else
 #define SIM_CUT 4.5
 #endif
 if (simR > 4.0 && vSimW.y > SIM_CUT) { /* a hill or a wood between the eye and the field gives the view free: does the sight through this point end on the field? */
   vec3 eye = cameraPosition / uSimB.z; if (eye.y > vSimW.y) { float seen = simD((eye + (vSimW - eye) * (eye.y / (eye.y - vSimW.y))).xz); if (seen < 3.0 && fract(sin(dot(floor(gl_FragCoord.xy), vec2(12.9898, 78.233))) * 43758.5453) >= seen / 3.0) discard; }
 }
 #endif
 if (simR > ${f(EDGE.from - EDGE.tile * 2)}) {
   vec2 p = vSimW.xz, cell = floor(p / ${f(EDGE.tile)}); float dice = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453); /* one tile goes a little before the next */
   float lv = clamp(floor((simD((cell + 0.5) * ${f(EDGE.tile)}) - ${f(EDGE.from)}) / ${f(EDGE.step)} + 0.5 + (dice - 0.5) * 1.2), 0.0, ${f(EDGE.steps)}) / ${f(EDGE.steps)};
   if (lv > 0.0) {
     vec3 day = fogColor / max(uSimH, vec3(0.05)); /* the table takes the light of the hour */ float air = dot(day, vec3(0.3333)); day = mix(vec3(air), day, 0.3); float ground = SIM_LOW, grey = dot(gl_FragColor.rgb, vec3(0.3, 0.59, 0.11)); vec3 g = uSimG * day, l = uSimL * day;
     #ifdef SIM_CLEAR
       gl_FragColor.a *= 1.0 - lv; /* shades of clouds and the like just go */
     #else
       if (ground < 0.5 && lv > 0.75) discard;
       vec2 a = abs(fract(p / ${f(EDGE.tile)} - 0.5) - 0.5) * ${f(EDGE.tile)}, b = abs(fract(p / ${f(EDGE.tile * 5)} - 0.5) - 0.5) * ${f(EDGE.tile * 5)};
       a = 1.0 - smoothstep(simW * 0.4, simW * 1.2 + 0.02, a); b = 1.0 - smoothstep(simW * 0.6, simW * 1.4 + 0.05, b);
       float far = max(simW.x, simW.y), ln = max(max(a.x, a.y) * 0.4 * (1.0 - smoothstep(0.1, 0.45, far)), max(b.x, b.y) * mix(0.8, 0.35, smoothstep(0.05, 0.3, far)) * (1.0 - smoothstep(0.8, 2.5, far)));
       vec3 clay = mix(gl_FragColor.rgb, g * (0.5 + grey / max(air, 0.05)), min(1.0, lv * 1.4)); /* without its colours, light and shade stay */
       gl_FragColor.rgb = mix(mix(clay, mix(g, l, ln), ground * lv), fogColor, smoothstep(${f(OUT + 10)}, ${f(OUT + 230)}, simR));
     #endif
   }
 }
 gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, vFogDepth));
#endif`;

function lay(m) {
  if (!m?.fog || m.isShaderMaterial || m.userData.simEdge) return; m.userData.simEdge = true;
  const old = m.onBeforeCompile, key = m.customProgramCacheKey, clear = m.transparent, land = !!m.userData.simGround, keep = m.userData.simKeep ? '#define SIM_KEEP\n' : m.userData.simFlat ? '#define SIM_FLAT\n' : '';
  m.onBeforeCompile = (sh, r) => {
    old?.call(m, sh, r); Object.assign(sh.uniforms, U);
    sh.vertexShader = 'uniform vec4 uSimB;\n' + sh.vertexShader.replace('#include <fog_pars_vertex>', PARS_V).replace('#include <fog_vertex>', VERT);
    sh.fragmentShader = (clear ? '#define SIM_CLEAR\n' : '') + (land ? '#define SIM_GROUND\n' : '') + keep + sh.fragmentShader.replace('#include <fog_pars_fragment>', PARS_F).replace('#include <fog_fragment>', FRAG);
  };
  m.customProgramCacheKey = () => (key ? key.call(m) : '') + '|sim' + (clear ? 'c' : '') + (land ? 'g' : '') + keep.length; m.needsUpdate = true;
}
/** What stands behind the last step is never seen: its triangles go, so that it costs nothing and leaves no shade in the high quality mode. */
function cut(o, hx, hz) {
  const g = o.geometry, p = g.attributes.position, v = new THREE.Vector3(), lim = OUT, d = (i) => { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); return v.y < 0.35 ? 0 : Math.hypot(Math.max(Math.abs(v.x) - hx, 0), Math.max(Math.abs(v.z) - hz, 0)); };
  const n = g.index ? g.index.count : p.count, at = g.index ? (i) => g.index.getX(i) : (i) => i, keep = []; for (let i = 0; i < n; i += 3) { const a = at(i), b = at(i + 1), c = at(i + 2); if (Math.min(d(a), d(b), d(c)) < lim) keep.push(a, b, c); }
  if (keep.length < n) g.setIndex(keep);
}
/** env: the surroundings of a theme, just built and not yet hung up; hx, hz: half the size of what is played on; scale: of the field group; haze: the colour of the air by day. */
export function simEdge(env, { hx, hz, scale, haze, theme }) {
  const [g, l] = TABLE[theme] || TABLE.desert, { uSimB, uSimH } = U; uSimB.value.set(hx, hz, scale, 0); uSimH.value.set(haze); U.uSimG.value.set(g); U.uSimL.value.set(l);
  env.updateMatrixWorld(true); const m4 = new THREE.Matrix4(), v = new THREE.Vector3();
  env.traverse((o) => {
    if (!(o.isMesh || o.isPoints) || o.renderOrder < 0) return; if (o.material.userData?.horizon) { o.visible = false; return; } // what stood on the horizon has no place on the table
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) lay(m);
    if (o.isInstancedMesh) { let far = o.count > 0; for (let i = 0; i < o.count && far; i++) { o.getMatrixAt(i, m4); v.setFromMatrixPosition(m4.premultiply(o.matrixWorld)); far = Math.hypot(Math.max(Math.abs(v.x) - hx, 0), Math.max(Math.abs(v.z) - hz, 0)) > OUT + 60; } if (far) o.visible = false; } // the hills on the horizon
    else if (o.isMesh && !o.isSkinnedMesh && o.geometry.attributes.position.count < 400000 && o.geometry.type === 'BufferGeometry') cut(o, hx, hz);
  });
}
