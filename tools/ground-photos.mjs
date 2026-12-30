// ground-photos.mjs - makes the pictures of the painted ground (public/textures/ground) from photos and height maps of Poly Haven (CC0, docs/lizenzen-texturen.md).
//   node tools/ground-photos.mjs <folder with <photo>_d.jpg and <photo>_h.jpg>
// Every photo is brought to the brightness and colour of GROUNDS (`tone`, map-ground.js) and gets a little light from the upper left out of its height map.
import fs from 'node:fs';
import sharp from 'sharp';
import { GROUNDS } from '../public/map-ground.js';

const from = process.argv[2], to = new URL('../public/textures/ground/', import.meta.url), S = 1024, T = 160;
if (!from) throw new Error('folder with the photos?');
fs.mkdirSync(new URL('small/', to), { recursive: true });
let sum = 0; const queue = [...GROUNDS];
await Promise.all([0, 1, 2, 3].map(async () => {
  for (let g; (g = queue.shift());) {
    const c = await sharp(`${from}/${g.photo}_d.jpg`).resize(S, S).removeAlpha().raw().toBuffer(), h = await sharp(`${from}/${g.photo}_h.jpg`).resize(S, S).greyscale().raw().toBuffer(), n = S * S, tone = [1, 3, 5].map((i) => parseInt(g.tone.slice(i, i + 2), 16)), mean = [0, 0, 0];
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) mean[j] += c[i * 3 + j] / n;
    let hm = 0, hs = 0; for (let i = 0; i < n; i++) hm += h[i] / n; for (let i = 0; i < n; i++) hs += (h[i] - hm) ** 2 / n; hs = Math.max(4, Math.sqrt(hs));
    const out = Buffer.alloc(n * 3), at = (x, y) => h[((y + S) % S) * S + ((x + S) % S)] / hs;
    for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) {
      const slope = at(x - 2, y) - at(x + 2, y) + at(x, y - 2) - at(x, y + 2), k = Math.max(0.6, Math.min(1.4, 1 - slope * 0.16 * g.bump));
      for (let j = 0; j < 3; j++) out[i * 3 + j] = Math.max(0, Math.min(255, tone[j] * Math.pow(Math.max(1, c[i * 3 + j]) / mean[j], g.contrast) * k));
    }
    const pic = sharp(out, { raw: { width: S, height: S, channels: 3 } }), info = await pic.clone().webp({ quality: 78, effort: 6 }).toFile(new URL(g.key + '.webp', to).pathname.replace(/^\/([A-Z]:)/, '$1')); sum += info.size;
    await pic.clone().extract({ left: 0, top: 0, width: 640, height: 640 }).resize(T, T).webp({ quality: 80 }).toFile(new URL('small/' + g.key + '.webp', to).pathname.replace(/^\/([A-Z]:)/, '$1'));
  }
}));
console.log(GROUNDS.length + ' pictures, ' + (sum / 1e6).toFixed(1) + ' MB');
