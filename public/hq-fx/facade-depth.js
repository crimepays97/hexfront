// hq-fx/facade-depth.js - point 12 depth on facades and roofs (docs/packages/aaa-grafik.md, docs/packages/aaa-grafik/facade-depth/).
// Walls, bricks, boards and paving look flat at a slant because the surfaces of hq-tex.js only tilt the light (bump maps). Here the stones stand
// proud and the joints lie deeper: parallax occlusion mapping on the dominant face direction of the triplanar picture, plus the sun's shadow
// that a stone throws into its joint and a faint darkening of the deep parts.
//   Height: no new download. Once, when the mode goes on, a height map is derived from the normal maps (their files again, from the cache of the browser, 512 x 512):
//   the slopes (nx/nz, ny/nz) are integrated in the Fourier domain (Frankot-Chellappa; the pictures tile, so the periodic assumption is exact).
//   One layer is built at a time, so the switch does not stall. Only the pictures of materials with a depth in STRENGTH get a layer, one channel (R8).
//   Shader: hq-tex.js lets an extension edit its shader (hqExt.mod); the code below adds a view vector and a sun vector in the local space of the part
//   (vertex) and, in the fragment, shifts the picture position p along the view ray down to where the ray meets the height map. Far away the
//   effect fades to nothing (no shimmer in the distance); at flat angles it fades too (no stretched pictures at the edges of a house).
// Off: the shader loses the extension, the height layers are freed, nothing stays.
import { register } from './index.js';
import { hqReady, hqBumps, hqExt } from '../hq-tex.js';
import { MATS, M } from '../world-mats.js';

/** Depth of the relief per material, as a fraction of one repeat of its picture (world-mats.js tile: a storey is 58 kit units). 0 = flat: glass, cloth, metal, smooth plaster. */
export const STRENGTH = {
  plaster: 0.015, plasterOld: 0.04, plasterCrack: 0.08, mudbrick: 0.12, sandstone: 0.12, rock: 0.1, concrete: 0.02, wallBase: 0,
  woodOld: 0.06, woodPlank: 0.06, woodNew: 0.05, woodPaint: 0.05, roofFlat: 0.012, rooftile: 0.12, paving: 0.1, sand: 0.02, straw: 0.05, bark: 0.06,
  cloth: 0, canvas: 0, rug: 0, metalPaint: 0, rust: 0, corrugated: 0, steel: 0, glass: 0, clay: 0, leather: 0, rubber: 0, leaf: 0, ash: 0, none: 0, concreteFloor: 0,
};
const N = 512, LOG = 9;
const rev = new Uint16Array(N); for (let i = 1; i < N; i++) rev[i] = (rev[i >> 1] >> 1) | ((i & 1) << (LOG - 1));
const cs = new Float32Array(N / 2), sn = new Float32Array(N / 2); for (let k = 0; k < N / 2; k++) { cs[k] = Math.cos(2 * Math.PI * k / N); sn[k] = -Math.sin(2 * Math.PI * k / N); }
function fft1(re, im, inv) {
  for (let i = 0; i < N; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= N; len <<= 1) {
    const half = len >> 1, step = N / len;
    for (let i = 0; i < N; i += len) for (let j = 0, k = 0; j < half; j++, k += step) {
      const wr = cs[k], wi = inv ? -sn[k] : sn[k], a = i + j, b = a + half, xr = re[b] * wr - im[b] * wi, xi = re[b] * wi + im[b] * wr;
      re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
    }
  }
}
const tr = new Float32Array(N), ti = new Float32Array(N);
function fft2(re, im, inv) {
  for (let r = 0; r < N; r++) { const o = r * N; for (let c = 0; c < N; c++) { tr[c] = re[o + c]; ti[c] = im[o + c]; } fft1(tr, ti, inv); for (let c = 0; c < N; c++) { re[o + c] = tr[c]; im[o + c] = ti[c]; } }
  for (let c = 0; c < N; c++) { for (let r = 0; r < N; r++) { tr[r] = re[r * N + c]; ti[r] = im[r * N + c]; } fft1(tr, ti, inv); for (let r = 0; r < N; r++) { re[r * N + c] = tr[r]; im[r * N + c] = ti[r]; } }
}
const HP_K0 = 4; // cycles per repeat
const SX = -1, SY = -1; // normal maps of Poly Haven (the files are the "dx" kind: y points down the picture): dh/dcol = SX * nx/nz, dh/drow = SY * ny/nz (checked against the colour pictures: test/hq-facade.mjs sign)
const Zr = new Float32Array(N * N), Zi = new Float32Array(N * N);
/** Height 0..255 (one byte per pixel) from the 512 x 512 RGBA normal map at data[off ...]. Exported for the test. */
export function heightFromNormals(data, off, out, sx = SX, sy = SY) {
  for (let i = 0; i < N * N; i++) {
    const nx = data[off + i * 4] / 127.5 - 1, ny = data[off + i * 4 + 1] / 127.5 - 1, nz = Math.max(0.25, data[off + i * 4 + 2] / 127.5 - 1);
    Zr[i] = sx * nx / nz; Zi[i] = sy * ny / nz; // z = gx + i gy
  }
  fft2(Zr, Zi, false);
  const Hr = new Float32Array(N * N), Hi = new Float32Array(N * N);
  for (let b = 0; b < N; b++) {
    const kb = b < N / 2 ? b : b - N, bb = (N - b) % N;
    for (let a = 0; a < N; a++) {
      const ka = a < N / 2 ? a : a - N, aa = (N - a) % N, k2 = ka * ka + kb * kb, i = b * N + a, j = bb * N + aa;
      if (k2 === 0) continue;
      const zr = Zr[i], zi = Zi[i], pr = Zr[j], pi = Zi[j];
      const gxr = (zr + pr) / 2, gxi = (zi - pi) / 2, gyr = (zi + pi) / 2, gyi = -(zr - pr) / 2;
      const nr = ka * gxr + kb * gyr, ni = ka * gxi + kb * gyi; // kx * Gx + ky * Gy
      const hp = k2 / (k2 + HP_K0 * HP_K0); // high-pass: only features smaller than about 1/HP_K0 of a repeat are relief, the slow undulation of a picture is not
      Hr[i] = hp * ni / k2; Hi[i] = -hp * nr / k2; // H = -i (kx Gx + ky Gy) / k^2
    }
  }
  fft2(Hr, Hi, true);
  let mean = 0; for (let i = 0; i < N * N; i++) mean += Hr[i]; mean /= N * N;
  let v = 0; for (let i = 0; i < N * N; i++) { const d = Hr[i] - mean; v += d * d; } const sd = Math.sqrt(v / (N * N)) || 1;
  for (let i = 0; i < N * N; i++) out[i] = Math.max(0, Math.min(255, Math.round(127.5 + (Hr[i] - mean) / (2.4 * sd) * 127.5)));
  return out;
}

const f = (v) => (Number.isInteger(v) ? v + '.0' : String(v));
const need = [...new Set(MATS.flatMap((m) => (STRENGTH[m.key] > 0 ? m.layers : [])).filter((l) => l >= 0))].sort((a, b) => a - b); // pictures that get a height layer
const slot = (l) => need.indexOf(l);
const HU = { tHqH: { value: null }, uHqSunW: { value: null }, uHqPar: { value: null } }; // uHqPar: x = distance where the depth is at full strength, y = distance where it is gone
const HQ_PAR_TAB = `const float HQ_PD[${MATS.length}] = float[${MATS.length}](${MATS.map((m) => f(STRENGTH[m.key] || 0)).join(', ')});
const float HQ_HL[${MATS.length * 4}] = float[${MATS.length * 4}](${MATS.flatMap((m) => m.layers.map((l) => (STRENGTH[m.key] > 0 && l >= 0 ? slot(l) : -1))).map(f).join(', ')});
`;
const VERT = `vHqO = normal;
  { mat4 hqMM = modelMatrix;
    #ifdef USE_INSTANCING
    hqMM = hqMM * instanceMatrix;
    #endif
    mat4 hqIn = inverse(hqMM); vHqE = (hqIn * vec4(cameraPosition, 1.0)).xyz - position; vHqS = (hqIn * vec4(uHqSunW, 0.0)).xyz; }`;
const FRAG = `{
    float hqD = HQ_PD[hqM], hqHL = HQ_HL[hqM * 4 + hqV];
    float wmax = max(w.x, max(w.y, w.z));
    float dist = length(vViewPosition);
    float fade = (1.0 - smoothstep(uHqPar.x, uHqPar.y, dist)) * smoothstep(0.55, 0.9, wmax);
    if (hqD > 0.0 && hqHL >= 0.0 && fade > 0.01) {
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
        float nS = mix(8.0, 16.0, clamp((1.0 - cosv) * 1.7, 0.0, 1.0)) * mix(1.0, 0.55, smoothstep(uHqPar.x, uHqPar.y, dist));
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
        if (ln > 0.06) {
          vec2 lt = ax == 0 ? L.zy : (ax == 1 ? L.xz : L.xy), dl = lt / max(ln, 0.4) * hqD * fade; // (a sun at a flat angle to the face: its ray is not followed further than 2.5 times the depth)
          float h0 = 1.0 - tHit;
          for (int k = 1; k <= 4; k++) {
            float fk = float(k) * 0.25, rayH = h0 + (1.0 - h0) * fk;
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
  sh.uniforms.tHqH = HU.tHqH; sh.uniforms.uHqSunW = HU.uHqSunW; sh.uniforms.uHqPar = HU.uHqPar;
  sh.vertexShader = 'varying vec3 vHqE; varying vec3 vHqS; uniform vec3 uHqSunW;\n' + sh.vertexShader.replace('vHqO = normal;', VERT);
  sh.fragmentShader = 'varying vec3 vHqE; varying vec3 vHqS; uniform vec3 uHqSunW; uniform vec2 uHqPar; uniform highp sampler2DArray tHqH;\n' + HQ_PAR_TAB + sh.fragmentShader.replace('/*HQ_PX*/', FRAG);
};

register('facade-depth', {
  skins: ['desert'],
  cost: 0.5, // ms, median in the close views (0.1 in the overview), 10 agents on the GPU at once (node test/hq-facade.mjs cost)
  init(ctx) {
    const T = ctx.THREE;
    HU.uHqSunW.value = new T.Vector3(0, 1, 0); HU.uHqPar.value = new T.Vector2(260, 900);
    return { T, ctx, next: 0, data: null, tex: null, on: false, busy: false };
  },
  update(s) {
    const T = s.T, sun = s.ctx.sun;
    HU.uHqSunW.value.copy(sun.position).sub(sun.target.position).normalize();
    if (s.on) return;
    if (!hqReady() || s.busy) return; // the pictures are still on their way
    if (!s.tex) {
      s.data = new Uint8Array(need.length * N * N); s.out = new Uint8Array(N * N);
      s.tex = new T.DataArrayTexture(s.data, N, N, need.length); s.tex.format = T.RedFormat; s.tex.type = T.UnsignedByteType;
      s.tex.wrapS = s.tex.wrapT = T.RepeatWrapping; s.tex.minFilter = T.LinearMipmapLinearFilter; s.tex.magFilter = T.LinearFilter; s.tex.generateMipmaps = true; s.tex.unpackAlignment = 1; s.tex.colorSpace = T.NoColorSpace;
    }
    if (s.next < need.length) { // one layer at a time, from its file: the stack of hq-tex.js leaves the memory as soon as the graphics card has it
      s.busy = true;
      hqBumps(need[s.next]).then((px) => { if (!s.data) return; heightFromNormals(px, 0, s.out); s.data.set(s.out, s.next * N * N); s.next++; s.busy = false; }, (err) => console.error('hq-fx facade-depth', err)); // no file: the walls stay flat
      return;
    }
    s.tex.needsUpdate = true; HU.tHqH.value = s.tex; hqExt.key = '|fd'; hqExt.mod = mod; hqExt.refresh(); s.on = true;
  },
  dispose(s) {
    if (hqExt.mod === mod) { hqExt.mod = null; hqExt.key = ''; hqExt.refresh(); }
    if (s.tex) s.tex.dispose(); HU.tHqH.value = null; s.tex = s.data = s.out = null;
  },
});
export const HEIGHT_LAYERS = need.length, HEIGHT_MB = +(need.length * N * N * 4 / 3 / 1048576).toFixed(1);
