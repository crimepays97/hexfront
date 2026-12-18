// hq-textures.mjs - turns the downloaded surface pictures (Poly Haven, CC0, docs/lizenzen-texturen.md) into the two files per surface that
// public/hq-tex.js loads in the high-quality mode:
//   <name>_c.webp   colour detail: colour / mean colour of the picture, times the shading of its hollows (AO), square-root packed (128 = 1.0)
//   <name>_n.jpg    R, G = the normal (x, y; y up), B = roughness; 4:4:4, so the channels do not bleed into each other
// Both are turned upside down, because the game reads row 0 as the bottom of the picture.
//   node tools/hq-textures.mjs fetch <dir>     downloads <name>_diff_1k.jpg, _nor_gl_1k.jpg, _arm_1k.jpg of every surface into <dir> (about 50 MB)
//   node tools/hq-textures.mjs build <dir>     writes public/textures/hq/ from <dir>
//   node tools/hq-textures.mjs fake            writes stand-ins made of noise (development only, never committed)
// The source pictures are not kept in the repo; `fetch` brings them back.
import sharp from 'sharp';
import { mkdirSync, existsSync, writeFileSync, statSync } from 'node:fs';
import { TEX } from '../public/world-mats.js';

const SIZE = 1024, OUT = new URL('../public/textures/hq/', import.meta.url), mode = process.argv[2], dir = process.argv[3];
const MAPS = { diff: 'Diffuse', nor_gl: 'nor_gl', arm: 'arm' };
const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
const LIN = Float32Array.from({ length: 256 }, (_, i) => lin(i));
const raw = (file, ch) => sharp(file).resize(SIZE, SIZE, { fit: 'fill' }).flip().removeAlpha().toColourspace(ch === 1 ? 'b-w' : 'srgb').raw().toBuffer();
const save = async (name, c, n) => {
  mkdirSync(OUT, { recursive: true });
  await sharp(c, { raw: { width: SIZE, height: SIZE, channels: 3 } }).webp({ quality: 86, effort: 6 }).toFile(new URL(name + '_c.webp', OUT).pathname.slice(1));
  await sharp(n, { raw: { width: SIZE, height: SIZE, channels: 3 } }).jpeg({ quality: 90, chromaSubsampling: '4:4:4', mozjpeg: true }).toFile(new URL(name + '_n.jpg', OUT).pathname.slice(1));
};
const size = (name) => statSync(new URL(name, OUT)).size;
const built = (name) => existsSync(new URL(name + '_c.webp', OUT)) && existsSync(new URL(name + '_n.jpg', OUT)); // fetch and build skip what is already in public/textures/hq

if (mode === 'fetch') {
  mkdirSync(dir, { recursive: true }); let total = 0;
  for (const name of TEX) {
    if (built(name)) continue;
    const files = await (await fetch('https://api.polyhaven.com/files/' + name)).json();
    for (const [short, key] of Object.entries(MAPS)) {
      const f = files[key]?.['1k']?.jpg, to = `${dir}/${name}_${short}_1k.jpg`; if (!f) throw new Error(name + ': no ' + key);
      if (!existsSync(to)) writeFileSync(to, Buffer.from(await (await fetch(f.url)).arrayBuffer()));
      total += f.size;
    }
    console.log(name);
  }
  console.log('done', (total / 1048576).toFixed(1), 'MB');
} else if (mode === 'build') {
  let total = 0;
  for (const name of TEX) {
    if (built(name) && !existsSync(`${dir}/${name}_diff_1k.jpg`)) { total += size(name + '_c.webp') + size(name + '_n.jpg'); continue; }
    const [d, nr, arm] = await Promise.all([raw(`${dir}/${name}_diff_1k.jpg`), raw(`${dir}/${name}_nor_gl_1k.jpg`), raw(`${dir}/${name}_arm_1k.jpg`)]);
    const px = SIZE * SIZE, mean = [0, 0, 0];
    for (let i = 0; i < px; i++) for (let k = 0; k < 3; k++) mean[k] += LIN[d[i * 3 + k]];
    for (let k = 0; k < 3; k++) mean[k] = Math.max(1e-4, mean[k] / px);
    let aoMean = 0; for (let i = 0; i < px; i++) aoMean += arm[i * 3] / 255; aoMean /= px;
    const c = Buffer.alloc(px * 3), n = Buffer.alloc(px * 3);
    for (let i = 0; i < px; i++) {
      const ao = 1 + (arm[i * 3] / 255 / aoMean - 1) * 0.6; // the hollows a little darker, the mean stays 1
      for (let k = 0; k < 3; k++) c[i * 3 + k] = Math.max(0, Math.min(255, Math.round(Math.sqrt((LIN[d[i * 3 + k]] / mean[k]) * ao / 4) * 255)));
      n[i * 3] = nr[i * 3]; n[i * 3 + 1] = nr[i * 3 + 1]; n[i * 3 + 2] = arm[i * 3 + 1]; // green stays: after the flip of the rows, up in the picture is up on the wall
    }
    await save(name, c, n); total += size(name + '_c.webp') + size(name + '_n.jpg');
    console.log(name.padEnd(30), (size(name + '_c.webp') / 1024).toFixed(0).padStart(5), 'kB', (size(name + '_n.jpg') / 1024).toFixed(0).padStart(5), 'kB');
  }
  console.log('total', (total / 1048576).toFixed(1), 'MB in public/textures/hq');
} else if (mode === 'fake') {
  TEX.forEach(async (name, li) => {
    let s = 1234 + li * 77; const r = () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
    const G = 16 + (li % 5) * 12, g = Float32Array.from({ length: G * G }, r), at = (x, y) => g[((y % G + G) % G) * G + ((x % G + G) % G)];
    const h = new Float32Array(SIZE * SIZE);
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const fx = x / SIZE * G, fy = y / SIZE * G, x0 = Math.floor(fx), y0 = Math.floor(fy), u = fx - x0, v = fy - y0, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v); h[y * SIZE + x] = (at(x0, y0) * (1 - su) + at(x0 + 1, y0) * su) * (1 - sv) + (at(x0, y0 + 1) * (1 - su) + at(x0 + 1, y0 + 1) * su) * sv + (r() - 0.5) * 0.12; }
    const c = Buffer.alloc(SIZE * SIZE * 3), n = Buffer.alloc(SIZE * SIZE * 3), H = (x, y) => h[((y + SIZE) % SIZE) * SIZE + ((x + SIZE) % SIZE)];
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) { const i = (y * SIZE + x) * 3, v = 0.6 + H(x, y) * 0.8; c[i] = c[i + 1] = c[i + 2] = Math.round(Math.sqrt(v / 4) * 255); n[i] = Math.max(0, Math.min(255, 128 + (H(x - 1, y) - H(x + 1, y)) * 900)); n[i + 1] = Math.max(0, Math.min(255, 128 + (H(x, y - 1) - H(x, y + 1)) * 900)); n[i + 2] = 200; }
    await save(name, c, n);
  });
} else console.log('usage: node tools/hq-textures.mjs fetch <dir> | build <dir> | fake');
