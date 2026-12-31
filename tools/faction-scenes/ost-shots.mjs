// ost-shots.mjs - action pictures on Vostokgorod (Bene 31.12.2026): node tools/faction-scenes/ost-shots.mjs [base url] [out dir] [names,...]
// Opens the style probe "Ost" (ost-lab.html), puts the scenes of ost-scenes.js into it and saves each as 2560 x 1440 webp. Needs the dev server and Chrome. Dev only.
import { chromium } from 'playwright-core'; import sharp from 'sharp'; import fs from 'fs'; import { fileURLToPath } from 'url'; import path from 'path';
const D = path.dirname(fileURLToPath(import.meta.url)), base = process.argv[2] || 'http://127.0.0.1:8791', out = process.argv[3] || path.join(D, '../../entwuerfe-karten/vostokgorod-action'), want = (process.argv[4] || '').split(',').filter(Boolean), small = !!process.env.SMALL;
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await (await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: small ? 1 : 2 })).newPage(); p.setDefaultTimeout(120000);
p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 300))); p.on('console', (m) => { if (m.type() === 'error' && !/404/.test(m.text())) console.log('LOG', m.text().slice(0, 400)); });
await p.goto(base + '/api/auth/fake?name=Ada'); await p.goto(base + '/ost-lab.html?shot=1'); await p.waitForFunction(() => window.__ostReady && window.__ost?.fx, null, { timeout: 120000 }); await p.waitForTimeout(1500);
await p.addScriptTag({ type: 'module', content: fs.readFileSync(path.join(D, 'ost-lib.js'), 'utf8') }); await p.waitForFunction(() => !!window.__shot);
await p.addScriptTag({ type: 'module', content: fs.readFileSync(path.join(D, 'ost-scenes.js'), 'utf8') }); await p.waitForFunction(() => !!window.__scenes);
const names = want.length ? want : await p.evaluate(() => Object.keys(window.__scenes));
for (const n of names) {
  const wait = await p.evaluate((n) => { window.__shot.clear(); return window.__scenes[n]() ?? 0; }, n); // a scene returns how long its explosions need before the picture (ms)
  await p.waitForTimeout(wait || 1200);
  const png = await p.screenshot({ type: 'png' });
  await (small ? sharp(png).jpeg({ quality: 78 }).toFile(path.join(out, n + '.jpg')) : sharp(png).webp({ quality: 88 }).toFile(path.join(out, n + '.webp')));
  console.log('ok', n);
}
await b.close();
