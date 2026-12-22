// cards.mjs - renders the pictures of the unit bar (public/img/card/<key>.webp): node tools/faction-scenes/cards.mjs [base url] [out dir] [keys,...]   Needs the dev server and Chrome.
import { chromium } from 'playwright-core'; import sharp from 'sharp'; import fs from 'fs'; import { fileURLToPath } from 'url'; import path from 'path';
const D = path.dirname(fileURLToPath(import.meta.url)), base = process.argv[2] || 'http://127.0.0.1:8851', out = process.argv[3] || path.join(D, '../../public/img/card'), only = process.argv[4]?.split(',');
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME || 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const src = fs.readFileSync(path.join(D, 'scene.js'), 'utf8').replace('_scene-defs.js', '_card-defs.js').replace(/^\uFEFF?/, "import { buildCardWorker } from './yard-crew.js'; window.__worker = buildCardWorker; import { siteModel } from './models3d.js'; import { fineJet } from './strike-fx.js'; import { buildPlane } from './gunship-fx.js'; window.__site = { siteModel, fineJet, buildPlane };\n");
const open = async () => {
  const p = await b.newPage(); p.setDefaultTimeout(60000); p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 300))); await p.addInitScript(() => { window.__size = [640, 600]; });
  for (const [url, body, type] of [['x-scene.html', fs.readFileSync(path.join(D, 'scene.html'), 'utf8'), 'text/html'], ['_scene.js', src, 'text/javascript'], ['_card-defs.js', fs.readFileSync(path.join(D, 'card-defs.js'), 'utf8'), 'text/javascript']]) await p.route((u) => u.pathname === '/' + url, (r) => r.fulfill({ contentType: type, body }));
  await p.goto(base + '/x-scene.html'); await p.waitForFunction(() => !!window.renderScene); return p;
};
const first = await open(), keys = only ?? await first.evaluate(() => window.CARD_KEYS), pages = [first, await open(), await open()];
await Promise.all(pages.map(async (p) => { for (let k = keys.shift(); k; k = keys.shift()) { try { const png = await p.evaluate((n) => window.renderScene(n), k); await sharp(Buffer.from(png.split(',')[1], 'base64')).resize(320, 300).webp({ quality: 78, effort: 6 }).toFile(path.join(out, k + '.webp')); } catch (e) { console.log(k, e.message.slice(0, 300)); } } }));
await b.close();
