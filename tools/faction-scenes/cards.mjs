// Always in the high-quality mode of the game (hero.js draw, Bene 22.12.2026).
// BIG=1: the larger pictures of the wiki's fortification, building and strike cards (640 x 600, public/img/wiki/build).
// WIKI=1: the upright pictures of the wiki's unit cards (400 x 600, public/img/wiki/card).
// What stands behind the units: backdrops.js, four steps per faction, by the tier in the new "Classic" (Bene 30.12.2026).
// STRAT=1: the upright pictures of the strategies in the unit window (360 x 620, public/img/strat/<mode>-<faction>.webp, Bene 26.12.2026).
// cards.mjs - renders the pictures of the unit bar (public/img/card/<key>.webp): node tools/faction-scenes/cards.mjs [base url] [out dir] [keys,...]   Needs the dev server and Chrome.
import { chromium } from 'playwright-core'; import sharp from 'sharp'; import fs from 'fs'; import { fileURLToPath } from 'url'; import path from 'path';
const D = path.dirname(fileURLToPath(import.meta.url)), base = process.argv[2] || 'http://127.0.0.1:8851', WIKI = !!process.env.WIKI, BIG = !!process.env.BIG, STRAT = !!process.env.STRAT, out = process.argv[3] || path.join(D, STRAT ? '../../public/img/strat' : WIKI ? '../../public/img/wiki/card' : BIG ? '../../public/img/wiki/build' : '../../public/img/card'), only = process.argv[4]?.split(',') ?? (WIKI ? [...(await import('../../public/rt-cards.js')).WIKI_CARDS] : undefined);
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME || 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const src = fs.readFileSync(path.join(D, 'hero.js'), 'utf8').replace(/^await import\('\.\/_hero-defs.*$/gm, '').replace('\nwindow.renderScene = ', "\nawait import('./_card-defs.js');\nwindow.renderScene = ").replace(/^\uFEFF?/, "import { buildHq } from './base-hq.js'; import { parts } from './model-parts.js'; import { buildCardWorker } from './yard-crew.js'; window.__worker = buildCardWorker; import { siteModel } from './models3d.js'; import { fineJet } from './strike-fx.js'; import { buildPlane } from './gunship-fx.js'; window.__site = { siteModel, fineJet, buildPlane, buildHq, parts };\n");
const open = async () => {
  const p = await b.newPage(); p.setDefaultTimeout(60000); p.on('pageerror', (e) => console.log('ERR', e.message.slice(0, 300))); await p.addInitScript(([wiki, strat]) => { window.__size = strat ? [720, 1240] : wiki ? [600, 900] : [640, 600]; window.__wiki = wiki; window.__strat = strat; }, [WIKI, STRAT]);
  for (const [url, body, type] of [['x-scene.html', fs.readFileSync(path.join(D, 'scene.html'), 'utf8'), 'text/html'], ['_scene.js', src, 'text/javascript'], ['_card-defs.js', fs.readFileSync(path.join(D, 'card-defs.js'), 'utf8'), 'text/javascript'], ['_backdrops.js', fs.readFileSync(path.join(D, 'backdrops.js'), 'utf8'), 'text/javascript']]) await p.route((u) => u.pathname === '/' + url, (r) => r.fulfill({ contentType: type, body }));
  await p.goto(base + '/x-scene.html'); await p.waitForFunction(() => !!window.renderScene); return p;
};
const first = await open(), keys = only ?? await first.evaluate(() => window.CARD_KEYS), pages = [first, await open(), await open()];
await Promise.all(pages.map(async (p) => { for (let k = keys.shift(); k; k = keys.shift()) { try { const png = await p.evaluate((n) => window.renderScene(n), k); await sharp(Buffer.from(png.split(',')[1], 'base64')).resize(...(STRAT ? [360, 620] : WIKI ? [400, 600] : BIG ? [640, 600] : [320, 300])).webp({ quality: 78, effort: 6 }).toFile(path.join(out, k + '.webp')); } catch (e) { console.log(k, e.message.slice(0, 300)); } } }));
await b.close();
