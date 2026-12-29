// relief-height.js - a height map out of a normal map (relief.js, relief-worker.js). Pure numbers: no three.js, no page, so it also runs in a worker.
// The slopes (nx/nz, ny/nz) are integrated in the Fourier domain (Frankot-Chellappa; the pictures tile, so the periodic assumption is exact).
export const N = 512; // pixels a side of a height layer
const LOG = 9;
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
