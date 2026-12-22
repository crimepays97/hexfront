// show-new.mjs - renders main menu scenes from hero-defs*.js and encodes them like show-webp.mjs (4K original -> 1600 px, quality 52): node tools/faction-scenes/show-new.mjs [base url] [out dir] [names,...]
// Needs the dev server (the models come from there) and Chrome.
import { chromium } from 'playwright-core'; import sharp from 'sharp'; import fs from 'fs'; import { fileURLToPath } from 'url'; import path from 'path';
const D = path.dirname(fileURLToPath(import.meta.url)), base = process.argv[2] || 'http://127.0.0.1:8851', out = process.argv[3] || path.join(D, '../../public/img/show'), names = (process.argv[4] || 'cartel11,cartel12,freedom11').split(',');
const read = (f) => fs.readFileSync(path.join(D, f), 'utf8').replace(/^\uFEFF/, '');
const hero = "import { buildHq } from './base-hq.js'; import { parts } from './model-parts.js'; window.__site = { buildHq, parts };\n" + read('hero.js');
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME || 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage(); p.setDefaultTimeout(90000); p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 400)));
const files = { '/x-hero.html': [read('hero.html'), 'text/html'], '/_hero.js': [hero, 'text/javascript'] }; for (const n of ['', '2', '3', '4']) files[`/_hero-defs${n}.js`] = [read(`hero-defs${n}.js`), 'text/javascript'];
await p.route((u) => u.pathname in files, (r) => { const [body, contentType] = files[new URL(r.request().url()).pathname]; return r.fulfill({ body, contentType }); });
await p.goto(base + '/x-hero.html'); await p.waitForFunction(() => !!window.renderScene);
for (const n of names) { try { const jpg = await p.evaluate((k) => window.renderScene(k, 3840, 2160, 0.95), n); const o = await sharp(Buffer.from(jpg.split(',')[1], 'base64')).resize({ width: 1600, kernel: 'lanczos3' }).webp({ quality: 52, effort: 6, smartSubsample: true }).toFile(path.join(out, n + '.webp')); console.log(n, Math.round(o.size / 1024) + ' KB'); } catch (e) { console.log(n, e.message.slice(0, 500)); } }
await b.close();
