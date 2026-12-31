// ost/post.js - how the picture of the style probe "Ost" is put together: the world is drawn into its own picture with its depth; the clouds (volume.js) into
// a second, smaller one that knows that depth; then one pass joins them: the dark where things meet (creases, under cars and balconies), the air of a wet
// November (thicker near the ground, a little brighter towards the hidden sun), an overcast sky, and a plain film look: muted colours, soft corners, grain.
import * as THREE from 'three';
import { noise3d, createVolumes } from './volume.js';
import { LOOK, glf } from './look.js';

/** unit: scene units a metre (1 in the style probe; the game draws the world smaller, ost-world.js). Every length in here is in metres. */
export function createPost(renderer, scene, cam, { sun, air, unit = 1 }) {
  const mk = (w, h, o) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, ...o });
  const depth = new THREE.DepthTexture(4, 4); depth.type = THREE.UnsignedIntType; depth.minFilter = depth.magFilter = THREE.NearestFilter;
  const rtS = mk(4, 4, { samples: 4, depthTexture: depth }), rtV = mk(4, 4, { depthBuffer: false });
  const fog = new THREE.Vector4(...LOOK.fog, 0), fogCol = new THREE.Color(air).multiplyScalar(0.92);
  const shared = { tNoise: { value: noise3d(64) }, tDepth: { value: depth }, uProjInv: { value: new THREE.Matrix4() }, uRes: { value: new THREE.Vector2(4, 4) }, uTime: { value: 0 }, uFrame: { value: 0 },
    uSun: { value: sun.clone() }, uSunCol: { value: new THREE.Color(1.5, 1.32, 1.12) }, uAmb: { value: new THREE.Color(0.66, 0.7, 0.75) }, uWind: { value: new THREE.Vector3(0.9, 0, -0.42).normalize() }, uFogCol: { value: fogCol }, uFog: { value: fog }, uOrg: { value: new THREE.Vector3() }, uUnit: { value: unit } }; // uOrg, uUnit: where the metres of the clouds begin in this world and how long one is (volume.js)
  const volumes = createVolumes(shared);
  const U = { tScene: { value: rtS.texture }, tDepth: { value: depth }, tVol: { value: rtV.texture }, uVol: { value: new THREE.Vector4(1, 1, 1, 1) }, uProjInv: shared.uProjInv, uProj: { value: new THREE.Matrix4() }, uCamW: { value: new THREE.Matrix4() }, uTime: shared.uTime, uSun: shared.uSun, uFogCol: shared.uFogCol, uFog: shared.uFog, uPx: { value: new THREE.Vector2(1, 1) }, uUnit: shared.uUnit, uExp: { value: 1.0 }, uFlash: { value: 0 } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `
precision highp float; varying vec2 vUv;
uniform sampler2D tScene, tDepth, tVol; uniform mat4 uProjInv, uProj, uCamW; uniform float uTime, uExp, uFlash, uUnit; uniform vec3 uSun, uFogCol; uniform vec4 uFog, uVol; uniform vec2 uPx;
vec3 vpos(vec2 uv){ float d = texture2D(tDepth, uv).r; vec4 v = uProjInv * vec4(uv * 2. - 1., d * 2. - 1., 1.); return v.xyz / v.w / uUnit; }
float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1., 0.)), f.x), mix(h1(i + vec2(0., 1.)), h1(i + 1.), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * vn(p); p = p * 2.03 + 7.1; a *= .5; } return s; }
void main(){
  float d = texture2D(tDepth, vUv).r; vec3 P = vpos(vUv); vec3 col = texture2D(tScene, vUv).rgb; bool sky = d > .99999;
  vec3 W = (uCamW * vec4(P * uUnit, 1.)).xyz / uUnit, cp = uCamW[3].xyz / uUnit, rd = normalize(W - cp); float L = sky ? 6000. : length(P);
  if (sky) { float up = max(rd.y, 0.); vec2 sp = rd.xz / (up + .12); float c = fbm(sp * 1.3 + uTime * .004), c2 = fbm(sp * 3.1 - uTime * .006 + 3.);
    col = mix(vec3(.66, .68, .69), vec3(.46, .49, .53), smoothstep(.0, .6, up)) * (.72 + .5 * c) * (.9 + .2 * c2); col += vec3(.22, .19, .14) * pow(max(dot(rd, uSun), 0.), 6.) * (.5 + c); }
  else {
    // where things meet it is darker: a few looks into the neighbourhood of the point
    vec3 N = normalize(cross(dFdx(P), dFdy(P))); float ang = h1(gl_FragCoord.xy) * 6.283, occ = 0.; float rad = 1.5; vec3 T = normalize(cross(N, abs(N.y) > .9 ? vec3(1., 0., 0.) : vec3(0., 1., 0.))), B = cross(N, T);
    for (int i = 0; i < 10; i++) { float fi = float(i), a = ang + fi * 2.399, r = sqrt((fi + .5) / 10.), z = sqrt(1. - r * r * .8); vec3 S = P + (T * cos(a) * r + B * sin(a) * r + N * z * .7) * rad * (.3 + .7 * (fi + 1.) / 10.);
      vec4 c = uProj * vec4(S * uUnit, 1.); vec2 su = c.xy / c.w * .5 + .5; float sz = vpos(su).z; occ += step(S.z + .06, sz) * smoothstep(0., 1., rad * 1.6 / max(abs(P.z - sz), .001)); }
    float ao = 1. - occ / 10.; col *= mix(1., mix(.3, 1., ao * ao), smoothstep(700., 250., L));
  }
  // the air
  float y0 = max(cp.y, 0.), dy = rd.y, k = uFog.y; float y1 = max(y0 + dy * L, 0.); float tau = uFog.z * L + uFog.x * (abs(dy) > 1e-4 ? (exp(-k * y0) - exp(-k * y1)) / (k * dy) : L * exp(-k * y0)); /* both heights at or above the ground: no number runs out of range, however high the eye is */ float f = 1. - exp(-max(tau, 0.));
  vec3 fc = uFogCol * (1. + .28 * pow(max(dot(rd, uSun), 0.), 3.)); col = mix(col, fc, sky ? min(f, 1. - .55 * smoothstep(.02, .5, rd.y)) : f);
  vec4 v = texture2D(tVol, min(vUv * uVol.xy, uVol.zw)); col = col * (1. - v.a) + v.rgb;
  col *= uExp * ${glf(LOOK.exposure)} * (1. + uFlash);
  col = (col * (2.51 * col + .03)) / (col * (2.43 * col + .59) + .14);
  vec2 q = vUv - .5; col *= 1. - dot(q, q) * .5; col += (h1(gl_FragCoord.xy + fract(uTime) * 91.) - .5) * .028;
  col = pow(clamp(col, 0., 1.), vec3(1. / 2.2)); // the film look, on the picture as the eye sees it: colour, a little cool in the shadows and warm in the lights, contrast
  float lum = dot(col, vec3(.2126, .7152, .0722)); col = mix(vec3(lum), col, ${glf(LOOK.sat)}); col *= mix(vec3(.975, 1., 1.03), vec3(1.025, 1., .965), smoothstep(.25, .75, lum)); col = (col - ${glf(LOOK.pivot)}) * ${glf(LOOK.contrast)} + ${glf(LOOK.pivot)};
  gl_FragColor = vec4(clamp(col, 0., 1.), 1.);
}` });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat), qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); qs.add(quad); quad.frustumCulled = false;
  let frame = 0, part = 1; const keep = new THREE.Color();
  /** How finely the clouds are drawn: at half the size of the picture, coarser while many of them fill it (soft things; nobody sees it in the smoke of a battle, but the battle stays fluid). */
  function volSize() {
    const load = volumes.plan(cam), want = load > 150 ? 0.5 : load > 70 ? 0.7 : 1; if (want < part || load < (part < 0.6 ? 110 : 50)) part = want;
    const w = Math.max(1, Math.round(rtV.width * part)), h = Math.max(1, Math.round(rtV.height * part)); rtV.viewport.set(0, 0, w, h); shared.uRes.value.set(w, h); U.uVol.value.set(w / rtV.width, h / rtV.height, (w - 0.5) / rtV.width, (h - 0.5) / rtV.height);
  }
  return { volumes, shared, U, fog, ready: false,
    /** Builds the two shaders of the picture ahead of time (the game); `ready` turns true when they are done. */
    warm() { return (this.warming ??= (async () => { const rt = renderer.getRenderTarget(); renderer.setRenderTarget(null); const a = renderer.compileAsync(qs, qc); renderer.setRenderTarget(rtV); const b = renderer.compileAsync(volumes.scene, cam); renderer.setRenderTarget(rt); await Promise.all([a, b]).catch(() => {}); this.ready = true; })()); },
    resize(w, h, pr) { const W = Math.round(w * pr), H = Math.round(h * pr); rtS.setSize(W, H); rtV.setSize(Math.round(W / 2), Math.round(H / 2)); shared.uRes.value.set(Math.round(W / 2), Math.round(H / 2)); U.uPx.value.set(1 / W, 1 / H); },
    render(t) {
      cam.updateMatrixWorld(); shared.uProjInv.value.copy(cam.projectionMatrixInverse); U.uProj.value.copy(cam.projectionMatrix); U.uCamW.value.copy(cam.matrixWorld); shared.uTime.value = t; shared.uFrame.value = frame++ % 16;
      volSize(); renderer.setRenderTarget(rtS); renderer.render(scene, cam);
      renderer.setRenderTarget(rtV); renderer.getClearColor(keep); const ka = renderer.getClearAlpha(); renderer.setClearColor(0x000000, 0); renderer.clear(); volumes.root.position.copy(shared.uOrg.value); volumes.root.scale.setScalar(shared.uUnit.value); if (volumes.list.length) renderer.render(volumes.scene, cam); renderer.setClearColor(keep, ka);
      renderer.setRenderTarget(null); renderer.render(qs, qc);
    } };
}
