// day-cycle.js - the day over the battlefield (Bene 22.12.2026): the match starts at 6:00 with the sunrise, the time limit ends at midnight.
// Looks only: a pure function of the tick, so both players see the same hour, and the rules never read it. render3d.js applies it (daylight), world-desert.js paints the
// sky with the uniforms below. Options: "Tag und Nacht" (wf_day). Every value in here is chosen by the AI (CLAUDE.md).
import { DAY } from './day-hour.js';
import { cloudNoise } from './sky-clouds.js';
import * as THREE from 'three';

/** The hour of the day at this tick of a match. */

// hour, light colour, strength, sky light, ground light, strength of both, tint of the painted sky, glow at the horizon (added, sRGB 0..1)
const KEYS = [
  [6, '#ffb08a', 3.0, '#c8b6d8', '#8a7466', 1.15, [0.70, 0.62, 0.74], [0.36, 0.15, 0.06]],
  [7, '#ffc797', 3.5, '#e6cfd0', '#9a8064', 1.18, [0.88, 0.82, 0.86], [0.18, 0.08, 0.02]],
  [8.5, '#ffd9ab', 3.3, '#fbe6d2', '#a48760', 1.22, [0.98, 0.96, 0.97], [0.03, 0.02, 0]],
  [10, '#ffe2b4', 3.1, '#ffeccc', '#a88a5e', 1.25, [1, 1, 1], [0, 0, 0]],
  [13, '#fff6e0', 3.0, '#fff4e2', '#b09468', 1.32, [1.05, 1.03, 0.98], [0.02, 0.02, 0.01]],
  [16.5, '#ffe0ac', 3.2, '#ffe9c6', '#a88a5e', 1.24, [1, 0.98, 0.94], [0.01, 0, 0]],
  [18.5, '#ffc684', 3.7, '#f6d3b4', '#9c7c5c', 1.12, [0.96, 0.86, 0.78], [0.12, 0.05, 0]],
  [19.7, '#ff9c62', 3.6, '#c4a2b8', '#80685e', 1.05, [0.74, 0.57, 0.62], [0.36, 0.14, 0.04]],
  [20.4, '#e88468', 1.5, '#8f88b8', '#5a5058', 0.95, [0.44, 0.38, 0.52], [0.26, 0.09, 0.07]],
  [20.9, '#8a96d8', 0, '#6076c0', '#363e5c', 0.85, [0.22, 0.24, 0.40], [0.10, 0.05, 0.07]],
  [21.8, '#8fabff', 1.9, '#4466c4', '#22304e', 0.72, [0.11, 0.15, 0.28], [0.02, 0.02, 0.04]],
  [24, '#9ab4ff', 2.1, '#4064c4', '#22304e', 0.72, [0.09, 0.13, 0.25], [0.01, 0.02, 0.04]],
].map(([h, sun, int, sky, ground, amb, tint, glow]) => ({ h, sun: new THREE.Color(sun), int, sky: new THREE.Color(sky), ground: new THREE.Color(ground), amb, tint, glow }));

const mix3 = (a, b, k) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * k);
const HALF = Math.PI, RAD = Math.PI / 180, LOW = 13 * RAD; // LOW: the light never comes in flatter than this (shadows would run over half the field), the disc in the sky does

/** Direction to the sun (night: the moon). The sun rises on the left of the field, stands high at one o'clock and sets on the right. Returns [x, y, z] of length 1; min: lowest elevation in radians. */
export function skyDir(h, min = -1) {
  let el, x, z;
  if (h < DAY.moonrise) {
    const p = ((h - 5.6) / (DAY.sunset - 5.6)) * HALF; el = 62 * RAD * Math.sin(p); if (h > DAY.sunset) el = -(h - DAY.sunset) * 12 * RAD;
    x = -Math.cos(p); z = -0.35 - 0.4 * Math.max(0, Math.sin(p));
  } else { const q = (h - DAY.moonrise) / (24 - DAY.moonrise); el = (24 + 22 * q) * RAD; x = -0.9 + 0.55 * q; z = -0.75; }
  el = Math.max(min, el); const l = Math.hypot(x, z), c = Math.cos(el);
  return [(x / l) * c, Math.sin(el), (z / l) * c];
}

/** Everything the picture needs for this hour. */
export function lightAt(h) {
  let i = 0; while (i < KEYS.length - 2 && h >= KEYS[i + 1].h) i++;
  const a = KEYS[i], b = KEYS[i + 1], t = Math.min(1, Math.max(0, (h - a.h) / (b.h - a.h))), k = t * t * (3 - 2 * t);
  const night = Math.min(1, Math.max(0, (h - 20.2) / 1.6));
  return { sun: a.sun.clone().lerp(b.sun, k), int: a.int + (b.int - a.int) * k, sky: a.sky.clone().lerp(b.sky, k), ground: a.ground.clone().lerp(b.ground, k), amb: a.amb + (b.amb - a.amb) * k,
    tint: mix3(a.tint, b.tint, k), glow: mix3(a.glow, b.glow, k), night, moon: h >= DAY.moonrise, dir: skyDir(h, LOW), disc: skyDir(h) };
}

// ---------- the sky: uniforms of the dome (world-desert.js) ----------
const SUN0 = new THREE.Vector3(-13, 11, -6).normalize(); // without the cycle the sun stands where the light of the desert look comes from (render3d.js)
export const SKYU = { uTint: { value: new THREE.Vector3(1, 1, 1) }, uGlow: { value: new THREE.Vector3() }, uSunD: { value: SUN0.clone() }, uSunC: { value: new THREE.Vector3(1, 0.984, 0.914) }, uSunK: { value: 1 }, uMoon: { value: 0 }, uNight: { value: 0 }, uGlare: { value: 0 }, uFlash: { value: 0 }, uFlashC: { value: new THREE.Vector3(1, 1, 1) }, uTime: { value: 0 }, uClouds: { value: null } };
/** How bright the air is, 0..1 as a colour (1 = the look without the cycle): for things that are drawn without light (fog of war, mirror pictures). */
export const DAY_AIR = { value: new THREE.Vector3(1, 1, 1) };

/** The colour a painted sky colour (sRGB hex) has at the horizon in this light: the haze, so the plain fades into the sky without a line. */
export function hazeOf(hex, l, out = new THREE.Color()) {
  const c = new THREE.Color(hex).getRGB({}, THREE.SRGBColorSpace), f = (v, i) => Math.min(1, v * l.tint[i] + l.glow[i]);
  return out.setRGB(f(c.r, 0), f(c.g, 1), f(c.b, 2), THREE.SRGBColorSpace);
}
export function setSky(l) {
  if (!l) { SKYU.uTint.value.set(1, 1, 1); SKYU.uGlow.value.set(0, 0, 0); SKYU.uSunD.value.copy(SUN0); SKYU.uSunC.value.set(1, 0.984, 0.914); SKYU.uSunK.value = 1; SKYU.uMoon.value = 0; SKYU.uNight.value = 0; DAY_AIR.value.set(1, 1, 1); return; }
  SKYU.uTint.value.fromArray(l.tint); SKYU.uGlow.value.fromArray(l.glow); SKYU.uSunD.value.fromArray(l.disc); SKYU.uMoon.value = l.moon ? 1 : 0; SKYU.uNight.value = l.night;
  const c = l.sun.getRGB({}, THREE.SRGBColorSpace); SKYU.uSunC.value.set(...(l.moon ? [0.9, 0.93, 1] : [0.45 + c.r * 0.55, 0.25 + c.g * 0.75, 0.1 + c.b * 0.9])); SKYU.uSunK.value = l.moon ? Math.min(1, l.int / 1.5) : 1;
  DAY_AIR.value.set(...l.tint.map((v, i) => Math.min(1, Math.max([0.3, 0.34, 0.46][i], v + l.glow[i] * 0.35))));
}

/** Puts sun, moon, stars and the colour of the hour over the painted dome. */
export function litSky(m) {
  m.onBeforeCompile = (sh) => {
    SKYU.uClouds.value ??= cloudNoise();
    Object.assign(sh.uniforms, SKYU);
    sh.vertexShader = sh.vertexShader.replace('void main() {', 'varying vec3 vSky;\nvoid main() { vSky = position;');
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', `varying vec3 vSky; uniform vec3 uTint, uGlow, uSunD, uSunC; uniform float uSunK, uMoon, uNight, uGlare, uFlash, uTime; uniform vec3 uFlashC; uniform sampler2D uClouds;
float skyHash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
void main() {`).replace('#include <map_fragment>', `#include <map_fragment>
  { vec3 d = normalize(vSky), c = pow(max(diffuseColor.rgb, 0.0), vec3(1.0 / 2.2)); float el = degrees(asin(clamp(d.y, -1.0, 1.0))), a = degrees(acos(clamp(dot(d, uSunD), -1.0, 1.0)));
    float up = smoothstep(-0.2, 2.5, el), day = 1.0 - uMoon; // nothing of the halo below the horizon: there the haze has to meet the plain in one colour
    c = c * uTint + uGlow * exp(-max(el, 0.0) / 9.0);
    float toSun = max(dot(d, uSunD), 0.0);
    c += uSunC * pow(toSun, 6.0) * exp(-max(el, 0.0) / 11.0) * 0.16 * uSunK * (1.0 - uMoon) * smoothstep(-0.2, 1.5, el); // the air near the sun is warmer, most of all low down
    if (uNight > 0.01 && el > 0.5) { float band = exp(-pow(dot(d, normalize(vec3(0.55, 0.62, -0.56))) / 0.16, 2.0)); // the milky way
      vec2 q = vec2(atan(d.z, d.x) * 0.9549, d.y * 2.0); c += vec3(0.20, 0.23, 0.34) * band * smoothstep(0.25, 0.85, texture2D(uClouds, q).r) * uNight * smoothstep(0.5, 8.0, el); }
    if (uNight > 0.01 && el > 0.5) { vec3 g = d * 190.0, id = floor(g); float s = skyHash(id), r = length(fract(g) - 0.5); c += vec3(0.85, 0.9, 1.0) * step(0.9965, s) * smoothstep(0.42, 0.05, r) * (0.4 + 0.6 * fract(s * 7919.0)) * (0.82 + 0.18 * sin(uTime * 2.3 + s * 4000.0)) * uNight * smoothstep(0.3, 3.5, el); }
    float w = up * uSunK, halo = 0.16 * max(0.0, 1.0 - a / 57.0) + 0.22 * max(0.0, 1.0 - a / 27.0) + 0.5 * max(0.0, 1.0 - a / 9.8);
    c = mix(c, uSunC, min(1.0, halo) * w * mix(0.45, 1.0, day));
    float disc = 1.0 - smoothstep(1.7, 1.95, a);
    vec3 face = uSunC * mix(1.0 - 0.16 * smoothstep(0.35, 0.65, skyHash(floor(d * 60.0))) * 0.5, 1.0, day);
    c = mix(c, face, disc * w);
    if (el > 0.0) { // the clouds: the camera sees only the lowest degrees of the sky, so they are laid round the horizon (round, height), flat banks low and streaks above
      vec3 light = clamp(uTint * 1.08 + uGlow * 1.2, 0.0, 1.0);
      vec3 bright = mix(vec3(1.0, 0.99, 0.96), uSunC, mix(0.55, 0.2, smoothstep(2.0, 20.0, el))) * light;
      vec3 shade = mix(c, vec3(0.42, 0.43, 0.62) * uTint, 0.72);
      float turn = atan(d.z, d.x) / 6.2831853, high = pow(el, 0.8), wind = uTime * 0.0006;
      vec2 q = vec2(turn * 5.0 + wind, high * 0.19);
      vec2 qx = vec2(dFdx(turn), 0.0), qy = vec2(dFdy(turn), 0.0); qx.x -= floor(qx.x + 0.5); qy.x -= floor(qy.x + 0.5); // no seam where the angle jumps back
      qx = vec2(qx.x * 5.0, dFdx(high) * 0.19); qy = vec2(qy.x * 5.0, dFdy(high) * 0.19);
      vec2 hq = vec2(q.x * 0.6 + wind * 0.7 + high * 0.05, high * 0.16 + 0.37); // high streaks
      float streaks = smoothstep(0.46, 0.9, textureGrad(uClouds, hq, qx * 0.6, qy * 0.6).b);
      c = mix(c, mix(bright, vec3(1.0), 0.3 * day), streaks * 0.75 * smoothstep(1.0, 3.5, el) * (1.0 - smoothstep(20.0, 40.0, el)));
      float fine = textureGrad(uClouds, q * 2.0, qx * 2.0, qy * 2.0).g - 0.5, cover = textureGrad(uClouds, vec2(turn * 2.0 + wind * 0.4, 0.71 + high * 0.03), qx * 0.4, qy * 0.4).r;
      float shape = textureGrad(uClouds, q, qx, qy).r + fine * 0.38 + (cover - 0.5) * 0.6, thick = smoothstep(0.47, 0.64, shape);
      vec2 nq = q + vec2((fract(atan(uSunD.z, uSunD.x) / 6.2831853 - turn + 0.5) - 0.5) * 0.12, 0.045); // a step towards the sun: the side of the sun, or above
      float nearer = textureGrad(uClouds, nq, qx, qy).r + (textureGrad(uClouds, nq * 2.0, qx * 2.0, qy * 2.0).g - 0.5) * 0.38 + (cover - 0.5) * 0.6;
      float lit = clamp(0.55 + (shape - nearer) * 3.6 - thick * 0.08, 0.0, 1.0);
      vec3 cl = mix(shade, bright, lit) + uSunC * pow(toSun, 9.0) * (1.0 - thick) * 0.7 * uSunK * mix(0.35, 1.0, day); // thin edges glow against the sun
      cl = mix(cl, c, exp(-el / 1.3) * 0.5); // far clouds sink into the haze
      c = mix(c, cl, thick * 0.94 * smoothstep(0.25, 1.3, el) * (1.0 - smoothstep(14.0, 30.0, el))); }
    c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0 * smoothstep(0.0, 1.0, el); // no steps in the soft colours
    c = mix(c, c * vec3(0.30, 0.17, 0.10) + vec3(0.40, 0.15, 0.02) * exp(-max(el, 0.0) / 14.0), uGlare * 0.92); // the atom bomb: the sky goes dark over an orange horizon
    c = mix(c, uFlashC, uFlash * 0.94); // ... and at first the flash outshines it
    diffuseColor.rgb = pow(clamp(c, 0.0, 1.0), vec3(2.2)); }`);
  };
  return m;
}
