// render.mjs - renders the four pictures behind the faction cards without copying anything into public/: node tools/faction-scenes/render.mjs <base url> [out dir] [aegis,cartel,...]
// Needs the dev server (the models come from there) and Chrome. Prints where each unit lands (fractions of the picture) and warns when one is cut off.
import { chromium } from 'playwright-core'; import sharp from 'sharp'; import fs from 'fs'; import { fileURLToPath } from 'url'; import path from 'path';
const D = path.dirname(fileURLToPath(import.meta.url)), base = process.argv[2] || 'http://127.0.0.1:8851', out = process.argv[3] || path.join(D, '../../public/img/faction');
const read = (f) => fs.readFileSync(path.join(D, f), 'utf8').replace(/^\uFEFF/, ''); // hero.js: always the high-quality mode (Bene 22.12.2026)
const b = await chromium.launch({ executablePath: process.env.CHROME || 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
await Promise.all((process.argv[4]?.split(',') ?? ['aegis', 'cartel', 'krasny', 'freedom']).map(async (k) => {
  const p = await b.newPage(); p.setDefaultTimeout(60000); await p.addInitScript(() => { window.__size = [900, 1374]; }); p.on('pageerror', (e) => console.log('ERR', k, e.message.slice(0, 300)));
  for (const [url, body, type] of [['x-scene.html', read('scene.html'), 'text/html'], ['_scene.js', read('hero.js').replace(/^await import\('\.\/_hero-defs.*$/gm, '').replace('\nwindow.renderScene = ', "\nawait import('./_scene-defs.js');\nwindow.renderScene = ").replace(/^\uFEFF?/, "import { buildHq } from './base-hq.js'; import { parts } from './model-parts.js'; window.__site = { buildHq, parts };\n"), 'text/javascript'], ['_scene-defs.js', read('scene-defs.js'), 'text/javascript']]) await p.route((u) => u.pathname === '/' + url, (q) => q.fulfill({ contentType: type, body }));
  await p.goto(base + '/x-scene.html'); await p.waitForFunction(() => !!window.renderScene);
  const png = await p.evaluate((n) => window.renderScene(n), k), rep = await p.evaluate(() => window.__report);
  for (const l of rep) { const [, x0, x1, y0, y1] = l.match(/x (-?[\d.]+)-(-?[\d.]+) y (-?[\d.]+)-(-?[\d.]+)/).map(Number); console.log(k, l, x0 < 0.07 || x1 > 0.93 || y0 < 0.005 || y1 > 0.48 ? '  <-- abgeschnitten oder unter dem Text' : ''); }
  await sharp(Buffer.from(png.split(',')[1], 'base64')).webp({ quality: 70, effort: 6 }).toFile(path.join(out, k + '.webp'));
}));
await b.close();
