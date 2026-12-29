// leafage.js - everything that has leaves (Bene, 29.12.2026, after a photo of a linden): a crown, a bush, a hedge or a bed is no smooth ball but a dark heart with sprays of leaves round it.
// A spray is a square of two triangles that wears a small picture of a twig with some thirty leaves; what lies between the leaves is cut out in the shader (world-plants.js windMaterial).
// So a bush of 40 triangles shows hundreds of leaves. The two pictures (large leaves for bushes and beds, small ones for crowns) are painted here once (512 x 256); nothing is loaded.
// Which corner of the picture a corner of the square wears travels with its wind number: wind + 8 * (1..4), or 5..8 for the fine picture, world-kit.js tn() takes it apart. Kit units.
import * as THREE from 'three';
import { PERF } from './perf.js';

const unit = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const mul = (c, f) => [c[0] * f, c[1] * f, c[2] * f], CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
/** Dice of their own from a place: what is drawn after a bush stands where it stood before. */
export const diceAt = (x, y, z) => { let s = (Math.imul(Math.round(x * 53) + 7, 73856093) ^ Math.imul(Math.round(y * 53) + 3, 19349663) ^ Math.imul(Math.round(z * 53) + 5, 83492791)) >>> 0; const r = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; r(); r(); return r; };

/** One spray round p: half its width s, facing about f, lit as a face with the normal n. c: its colour (linear), w: wind, fine: the picture with many small leaves (crowns). */
export function spray(k, p, f, n, s, c, w, r, fine = false) {
  f = unit(f); const t = r() * 6.283, h = Math.abs(f[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], a = unit([f[1] * h[2] - f[2] * h[1], f[2] * h[0] - f[0] * h[2], f[0] * h[1] - f[1] * h[0]]), b = [f[1] * a[2] - f[2] * a[1], f[2] * a[0] - f[0] * a[2], f[0] * a[1] - f[1] * a[0]], C = Math.cos(t) * s, S = Math.sin(t) * s;
  const q = CORNERS.map(([u, v], i) => { const e = u * C - v * S, g = u * S + v * C; let o = [p[0] + a[0] * e + b[0] * g, p[1] + a[1] * e + b[1] * g, p[2] + a[2] * e + b[2] * g]; if (k.rise) o = k.rise(o); return [o[0], o[1], o[2], w + 8 * (i + (fine ? 5 : 1))]; });
  k.tn(q[0], q[1], q[2], n, n, n, c, c, c); k.tn(q[0], q[2], q[3], n, n, n, c, c, c);
}

const O = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], OF = [[0, 2, 4], [2, 1, 4], [1, 3, 4], [3, 0, 4], [2, 0, 5], [1, 2, 5], [3, 1, 5], [0, 3, 5]];
/** A tuft of leaves in place of a ball: half axes rx, ry, rz round (x, y, z), colour c (linear). o: w wind, n how many sprays, far (few, for the distance). */
export function tuft(k, x, y, z, rx, ry, rz, c, o = {}) {
  const r = diceAt(x, y, z), R = Math.max(rx, ry, rz), w = Math.min(1, o.w || 0), small = R < 5.5, n = Math.max(3, Math.round((o.n ?? (small ? 4 : R < 10 ? 8 : R < 20 ? 13 : 20)) * (PERF.on ? 0.6 : 1))), s = small ? 1.05 : R < 10 ? 0.78 : R < 20 ? 0.62 : 0.52, g = Math.cbrt(rx * ry * rz);
  if (!small) { // the dark heart: nobody looks through the bush
    const lo = mul(c, 0.3), hi = mul(c, 0.55), q = 0.74, P = (v) => { const p = [x + v[0] * rx * q, y + v[1] * ry * q, z + v[2] * rz * q, w]; const e = k.rise ? k.rise(p) : p; return [e[0], e[1], e[2], w]; };
    for (const f of OF) { const [a, b, d] = f.map((i) => O[i]); k.tn(P(a), P(b), P(d), a, b, d, a[2] > 0 ? hi : lo, b[2] > 0 ? hi : lo, d[2] > 0 ? hi : lo); }
  }
  const t0 = r() * 6.283; for (let i = 0; i < n; i++) {
    const v = 0.94 - (1.5 * (i + 0.5)) / n, e = Math.sqrt(1 - v * v), a = t0 + i * 2.39996, d = [Math.cos(a) * e, Math.sin(a) * e, v], q = small ? 0.35 : 0.72 + r() * 0.16, sun = 0.74 + v * 0.3 + (r() - 0.5) * 0.4, warm = 1 + (r() - 0.35) * 0.3;
    spray(k, [x + d[0] * rx * q, y + d[1] * ry * q, z + d[2] * rz * q], [d[0] + (r() - 0.5) * 0.9, d[1] + (r() - 0.5) * 0.9, d[2] + 0.2 + (r() - 0.5) * 0.7], unit([d[0], d[1], d[2] * 0.8 + 0.35]), g * s * (0.85 + r() * 0.4), [c[0] * sun * warm, c[1] * sun, c[2] * sun * 0.85], w, r);
  }
}

let pic = null;
/** The picture of a spray. Red: how light the leaf is; green: leaf (1) or gap (0). */
export function leafPicture() {
  if (pic) return pic;
  const N = 256, B = document.createElement('canvas'); B.width = N * 2; B.height = N; const c = B.getContext('2d'); let s = 9; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  c.fillStyle = 'rgb(120,0,0)'; c.fillRect(0, 0, N * 2, N);
  const leaf = (x, y, a, l, v) => { // heart-shaped at the foot, a point in front, one half lighter than the other
    const col = (f) => `rgb(${Math.round(Math.max(30, Math.min(255, v * f)))},255,0)`, wd = l * 0.42;
    c.save(); c.translate(x, y); c.rotate(a);
    for (const e of [-1, 1]) { c.fillStyle = col(e < 0 ? 0.86 : 1.1); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-l * 0.12, e * wd * 0.9, l * 0.3, e * wd * 1.35, l * 0.62, e * wd * 0.7); c.quadraticCurveTo(l * 0.84, e * wd * 0.36, l, 0); c.closePath(); c.fill(); }
    c.strokeStyle = col(0.72); c.lineWidth = l * 0.035; c.beginPath(); c.moveTo(0, 0); c.lineTo(l * 0.9, 0); c.stroke(); c.restore();
  };
  c.save(); c.translate(N / 2, N / 2); c.strokeStyle = 'rgb(60,255,0)'; c.lineWidth = 2.4; const twigs = []; for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283 + r() * 0.5, l = N * (0.3 + r() * 0.08); twigs.push([a, l]); c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * l, Math.sin(a) * l); c.stroke(); }
  for (const deep of [0, 1]) for (const [a, l] of twigs) for (let j = 0; j < 5; j++) { const t = 0.2 + j * 0.19 + r() * 0.06, e = j % 2 ? 1 : -1, q = N * (0.115 + r() * 0.05); leaf(Math.cos(a) * l * t, Math.sin(a) * l * t, a + (j === 4 ? 0 : e * (0.6 + r() * 0.7)) + deep * e * -1.5, q, (deep ? 165 : 105) + r() * 75); }
  c.restore(); c.save(); c.translate(N * 1.5, N / 2); const n = 120; // the fine one: small leaves in clumps with sky between them, thinning out towards the rim
  for (let i = 0; i < n; i++) { const t = i * 2.39996, e = Math.sqrt((i + 0.5) / n), clump = Math.sin(t * 3 + e * 9) * Math.sin(e * 13 + 1.7); if (e > 0.35 && clump < -0.22 + (e > 0.8 ? 0.35 : 0)) continue; const x = Math.cos(t) * e * N * 0.42 + (r() - 0.5) * 9, y = Math.sin(t) * e * N * 0.42 + (r() - 0.5) * 9; leaf(x, y, t + (r() - 0.5) * 2.4, N * (0.075 + r() * 0.035), 70 + r() * 165); }
  c.restore();
  pic = new THREE.CanvasTexture(B); pic.colorSpace = THREE.NoColorSpace; pic.anisotropy = 4; return pic;
}
export const LEAF_V = `
 { float c = aWind.y > 999.0 ? 0.0 : floor(aWind.y / 100.0 + 0.0001), h = c > 4.5 ? 1.0 : 0.0; c -= h * 4.0; vLeaf = c < 0.5 ? vec3(0.0) : vec3(((c > 1.5 && c < 3.5 ? 1.0 : 0.0) + h) * 0.5, c > 2.5 ? 1.0 : 0.0, 1.0); }\n`;
/** The gaps between the leaves. Far away the picture blurs: the cut then gives way, so that a crown does not thin out. */
export const LEAF_F = `
  { vec2 lx = dFdx(vLeaf.xy), ly = dFdy(vLeaf.xy);
    if (vLeaf.z > 0.5) { vec4 lt = textureGrad(tLeaf, vLeaf.xy, lx, ly); float ll = log2(max(1.0, 256.0 * max(length(lx * vec2(2.0, 1.0)), length(ly * vec2(2.0, 1.0))))); if (lt.g < mix(0.5, 0.26, clamp(ll * 0.2, 0.0, 1.0))) discard;
      vec3 le = cross(dFdx(vViewPosition), dFdy(vViewPosition)); if (abs(dot(normalize(le), normalize(vViewPosition))) < 0.2) discard; /* seen on its edge a spray is only a streak */ diffuseColor.rgb *= 0.45 + 1.05 * lt.r; } }
`;

let depth = null;
/** The shadow of a tree has gaps too: for the shadow map of meshes with sprays (null: the shape has none). */
export function leafDepth(g) {
  const a = g?.attributes.aWind; if (!a) return undefined; let any = false; for (let i = 0; i < a.count && !any; i += 3) any = a.getY(i) >= 100 && a.getY(i) < 1000; if (!any) return undefined;
  if (!depth) { depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); depth.onBeforeCompile = (sh) => { sh.uniforms.tLeaf = { value: leafPicture() }; sh.vertexShader = 'attribute vec2 aWind; varying vec3 vLeaf;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + LEAF_V); sh.fragmentShader = 'varying vec3 vLeaf; uniform sampler2D tLeaf;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n if (vLeaf.z > 0.5 && textureLod(tLeaf, vLeaf.xy, 2.0).g < 0.45) discard;'); }; depth.customProgramCacheKey = () => 'leafdepth'; }
  return depth;
}
