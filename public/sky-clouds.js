// sky-clouds.js - the clouds of the sky dome (Bene 31.12.2026: "a skybox of higher quality"). One tileable noise picture, made
// once in the browser: R = the bodies of the heap clouds, G = their fine edges, B = long thin streaks high up. The dome reads it
// in its shader (day-cycle.js litSky), so the clouds are as sharp as the screen, are lit by the hour and drift with the wind.
import * as THREE from 'three';

const N = 512;
/** Value noise that repeats after (px, py) cells across the picture. */
function layer(px, py, seed) {
  const g = new Float32Array(px * py); let s = seed >>> 0;
  for (let i = 0; i < g.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; g[i] = s / 4294967296; }
  const fade = (t) => t * t * (3 - 2 * t);
  return (u, v) => {
    const x = u * px, y = v * py, x0 = Math.floor(x), y0 = Math.floor(y), fx = fade(x - x0), fy = fade(y - y0);
    const at = (i, j) => g[((j % py) + py) % py * px + ((i % px) + px) % px];
    const a = at(x0, y0), b = at(x0 + 1, y0), c = at(x0, y0 + 1), d = at(x0 + 1, y0 + 1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
}
function fbm(px, py, octaves, seed) {
  const ls = []; for (let o = 0; o < octaves; o++) ls.push(layer(px << o, py << o, seed + o * 131));
  return (u, v) => { let sum = 0, w = 0.5, all = 0; for (const l of ls) { sum += l(u, v) * w; all += w; w *= 0.55; } return sum / all; };
}

let tex = null;
export function cloudNoise() {
  if (tex) return tex;
  const data = new Uint8Array(N * N * 4), body = fbm(5, 5, 6, 7), fine = fbm(20, 20, 4, 91), streak = fbm(3, 22, 5, 233), bend = fbm(4, 4, 3, 517);
  const k = (v) => Math.max(0, Math.min(255, Math.round(((v - 0.5) * 1.7 + 0.5) * 255))); // more contrast: value noise crowds round the middle
  for (let j = 0, i = 0; j < N; j++) for (let x = 0; x < N; x++, i += 4) {
    const u = x / N, v = j / N, w = bend(u, v) - 0.5;
    data[i] = k(body(u + w * 0.08, v + w * 0.08)); data[i + 1] = k(fine(u, v)); data[i + 2] = k(streak(u, v + w * 0.16)); data[i + 3] = 255;
  }
  tex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true; tex.anisotropy = 8; tex.needsUpdate = true;
  return tex;
}
