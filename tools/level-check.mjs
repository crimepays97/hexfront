// level-check.mjs - units rise to level II and III in a real match of the new "Classic" (pictures of the golden wave and of the new models, script errors).
// Needs the running dev server.   node tools/level-check.mjs <dir>      Env: BASE_URL, FACTION, KEYS (unit cards), HQ=1 (high graphics)
import { chromium } from 'playwright-core'; import fs from 'fs';
const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:8811', OUT = process.argv[2] ?? 'test-results/level-check', fac = process.env.FACTION ?? 'aegis', keys = (process.env.KEYS ?? 'ak,ak,snp,hmr,kol,dro').split(',');
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ executablePath: process.env.CHROME || 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const ctx = await b.newContext({ locale: 'de-DE', viewport: { width: 1600, height: 900 } }), log = [];
await ctx.addInitScript(() => { localStorage.setItem('wf_name', 'Test'); localStorage.setItem('wf_lang', 'de'); localStorage.setItem('wf_mute', '1'); });
const p = await ctx.newPage(); p.setDefaultTimeout(15000); p.on('pageerror', (e) => log.push('pageerror ' + e.message)); p.on('console', (m) => { if (m.type() === 'error' || /THREE|shader/i.test(m.text())) log.push(m.text().slice(0, 300)); });
await p.goto(BASE + '/?start&pick'); await p.waitForSelector('#start', { timeout: 30000 }); await p.waitForTimeout(1000);
await p.click('#start [data-go="bot"]'); await p.click(`#start [data-game="${process.env.GAME ?? 'alt'}"]`); await p.click('#start [data-level="easy"]');
await p.click('#vsGo').catch(() => {}); await p.click(`#pick [data-fac="${fac}"]`).catch(async (e) => { await p.screenshot({ path: OUT + '/stuck.jpg' }); console.log(await p.evaluate(() => [...document.querySelectorAll('[data-fac]')].map((x) => x.id + '|' + x.className + '|' + x.closest('[id]')?.id + '|' + (x.offsetParent !== null)).join('\n'))); await b.close(); throw e; });
if (await p.waitForSelector('[data-tac]', { timeout: 6000 }).catch(() => null)) { const t = await p.$$('[data-tac]'); await t[0].click(); await t[1].click(); await p.click('.tp-ok').catch(() => {}); }
await p.waitForFunction(() => window.hexfront?.session?.b?.tick > 30, null, { timeout: 30000 });
// the units are put straight into the local copy of the field: only the picture is looked at here
const ids = await p.evaluate(async (keys) => {
  const h = window.hexfront, bb = h.session.b, me = h.seat ?? 0; for (const res of ['money', 'oil', 'scrap', 'chips']) h.order({ type: 'give', ...(res ? { res } : {}), amount: res === 'money' ? 9000000 : 90000, to: me });
  await new Promise((r) => setTimeout(r, 1500)); const said = []; for (const key of keys) { said.push([key, h.order({ type: 'deploy', units: { [key]: 1 } }) ?? null]); await new Promise((r) => setTimeout(r, 150)); }
  return { said,  probe: !!bb.probe, alt: bb.alt };
}, keys);
console.log(JSON.stringify(ids));
await p.waitForFunction((n) => { const h = window.hexfront, me = h.seat ?? 0; return h.session.b.units.filter((u) => u.team === me && u.born !== undefined && !u.home && !u.dead).length >= n; }, Math.min(3, keys.length), { timeout: 40000 }).catch(() => log.push('no units'));
await p.waitForTimeout(6000);
// AS=kol,dro: the soldiers on the field are turned into other units (only in this browser), so that vehicles can be looked at without their price and squares
if (process.env.AS) await p.evaluate((as) => { const h = window.hexfront, me = h.seat ?? 0; h.session.b.units.filter((u) => u.team === me && u.born !== undefined && !u.home && !u.dead).forEach((u, i) => { if (as[i]) { u.t = as[i]; delete u.w; u.mh = u.hp = 3000; } }); }, process.env.AS.split(','));
const own = await p.evaluate(() => { const h = window.hexfront, me = h.seat ?? 0; return h.session.b.units.filter((u) => u.team === me && u.born !== undefined && !u.home && !u.dead).map((u) => [u.id, u.w || u.t]); });
console.log(JSON.stringify(own));
// the XP of the first type runs up in its card; then every type gets full XP and its level is bought with the button in the card
const bar = async (n) => { const c = await p.$('#hotbar .hb-u'), r = c && await c.boundingBox(); if (r) await p.screenshot({ path: `${OUT}/bar-${n}.jpg`, quality: 92, clip: { x: 0, y: Math.max(0, r.y - 120), width: 900, height: Math.min(330, 900 - Math.max(0, r.y - 120)) } }); };
await bar('empty');
await p.evaluate((key) => { const h = window.hexfront; h.session.b.tx[h.seat ?? 0][key] = 35000; }, own[0][1]); await p.waitForTimeout(1200); await bar('half');
const seen = new Set();
for (const [id, k] of own) {
  if (seen.has(k)) continue; seen.add(k);
  for (const lv of [2, 3]) {
    await p.evaluate(async ([i, ZOOM]) => { const h = window.hexfront, bb = h.session.b, u = bb.units.find((q) => q.id === i); if (!u) return; bb.tx[h.seat ?? 0][u.card] = 1e9; const { R } = window.__hf3d; R.focus(u.x, u.y, +ZOOM); }, [id, process.env.ZOOM ?? 20]);
    const btn = `[data-lvup="${await p.evaluate((i) => window.hexfront.session.b.units.find((q) => q.id === i)?.card, id)}"]`;
    await p.waitForSelector(btn, { timeout: 5000 }).catch(() => log.push('no button ' + k)); if (lv === 2 && seen.size === 1) await bar('full');
    await p.click(btn, { timeout: 3000 }).catch((e) => log.push('click ' + k + ' ' + e.message.slice(0, 200)));
    await p.waitForFunction(([i, l]) => (window.hexfront.session.b.units.find((q) => q.id === i)?.xl ?? 1) >= l, [id, lv], { timeout: 5000 }).catch(() => log.push(`${k} not on level ${lv}`));
    await p.waitForTimeout(150); await p.screenshot({ path: `${OUT}/${k}-${lv}-a.jpg`, quality: 85 });
  }
}
await bar('bought');
await p.hover('#hotbar .hb-u:nth-child(2)').catch(() => {}); await p.waitForTimeout(500); await p.screenshot({ path: OUT + '/tip.jpg', quality: 90 });
console.log(JSON.stringify(await p.evaluate(() => window.hexfront.session.b.units.filter((u) => u.xl > 1).map((u) => [u.w || u.t, u.xl]))));
console.log(log.length ? [...new Set(log)].join('\n') : 'no script errors'); await b.close();
