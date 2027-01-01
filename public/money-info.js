// money-info.js - what the info window shows while the mouse is over the panel of money and resources in the new "Classic" (Bene 27.12.2026):
// where the income of this moment comes from, money earned and spent so far, oil made and burned. The parts add up to the figure in the panel (test/money-info.test.ts).
import { postOil } from './outpost.js';
import { RT, incomeMore, baseIncome, bossIncome, extortPer, fieldCount, gnssPrice, oilDemand, oilRate, oilRatesOf, own, sideOf, startOf, workerPay } from './rt.js';
import { boonCash, boonOil } from './plaza.js';
import { bossIn, extortRate, halfOf } from './houses.js';
import { facMods } from './factions.js';
import { cardName } from './rt-cards.js';
import { earnedOf, spentOf } from './ledger.js';
import { SQUAD } from './squad.js';
import { sitDry, sitOil, sitTax } from './situation.js';

/** The income per second of a player, part by part: [{ k, v, n? }], only what is not 0. */
export function incomeParts(b, p) {
  const r = b.research?.[p] ?? {}, no = b.fac?.[p]?.noIncome, held = b.hz?.n?.[sideOf(p)] ?? 0, out = [], add = (k, v, n) => { if (v) out.push(n === undefined ? { k, v } : { k, v, n }); };
  if (b.alt && sitDry(b, p)) { if (b.gnss?.[p]) add('gnss', -gnssPrice(b, p)); return out; } // situation card "Chefsache": nothing comes in
  add('base', no && !b.alt ? 0 : baseIncome(b, p));
  if (!no) add('work', b.workers[p] * workerPay(b, p) * (r.stim ? 1.25 : 1), b.workers[p]);
  if (r.schmier) add('schmier', Math.min(3000, held * 60));
  if (r.gazprom) add('gazprom', (b.oilLv?.[p] ?? 0) * RT.gazprom);
  if (r.konto) add('konto', Math.min(r.pax ? 3000 : 2000, Math.max(0, b.money[p]) * 0.0015));
  const sum = out.reduce((a, x) => a + x.v, 0), more = incomeMore(b, sideOf(p)), half = halfOf(b, sideOf(p)) ? RT.bonus : 0;
  add('bonus', sum * (more - half)); add('half', sum * half);
  if (bossIn(b, p)) add('boss', sum * (1 + more) * bossIncome(b, p));
  add('extort', extortRate(b, p, extortPer(b, p)));
  add('tax', sitTax(b, p)); add('town', boonCash(b, sideOf(p)));
  if (b.meth?.[p]) add('lab', -RT.methUpkeep[b.methLv[p] || 1]);
  if (b.gnss?.[p]) add('gnss', -gnssPrice(b, p));
  return out;
}
/** Oil per second: made (and the share of the workers), burned, and the types of vehicles that burn most. */
/** The oil of the filling stations, less what "Pipeline-Klau" takes and more what it brings. */
const postShare = (b, p) => sitOil(b, p, (q) => postOil(b, q & 1)), heatShare = (b, p) => sitOil(b, p, (q) => boonOil(b, q & 1));
export function oilParts(b, p) {
  const f = b.fac?.[p]?.workerOil ?? 0, by = new Map();
  for (const u of b.units) {
    if (own(u) !== p || u.dead || u.home) continue;
    const v = oilDemand({ ...b, units: [u] }, p); if (!v) continue;
    const k = u.card ?? (u.t === 'sol' ? u.w : u.t), e = by.get(k) ?? { k, n: 0, v: 0 }; e.n++; e.v += v; by.set(k, e);
  }
  return { made: oilRate(b, p) - postShare(b, p) - heatShare(b, p), post: postShare(b, p), heat: heatShare(b, p), work: f * Math.min(b.workers[p], RT.maxWorkers) * oilRatesOf(b.factions?.[p], b.alt)[b.oilLv[p]], used: oilDemand(b, p), by: [...by.values()].sort((a, c) => c.v - a.v) };
}
const T = {
  de: { title: 'Einnahmen', pump: 'Tankstellen', heat: 'Kesselhaus', town: 'Garagen und Trafohäuser', oilT: 'Öl', rig: 'Bohrturm', lv: 'Stufe', noRig: 'nicht gebaut', stock: 'Vorrat', now: 'Einnahmen pro Sekunde', base: 'Grundeinkommen', work: 'Arbeiter', schmier: 'Schmiergeld-Netz', gazprom: 'Gazprom-Aktien', konto: 'Schwarzgeld-Konto', bonus: 'Stadtplatz', half: 'Über die Hälfte der Häuser', boss: 'Boss', extort: 'Schutzgeld', tax: 'Stadtsteuer', lab: 'Drogenlabor', gnss: 'GNSS-Lizenz', none: 'keine', all: 'Bisher im Match', got: 'Eingenommen', sales: 'davon Verkäufe', smug: 'davon Schmuggel', spent: 'Ausgegeben', oil: 'Öl pro Sekunde', made: 'Förderung', mWork: 'davon Arbeiter', used: 'Verbrauch', rest: 'Weitere' },
  en: { title: 'Income', pump: 'Filling stations', heat: 'Boiler house', town: 'Garages and transformer houses', oilT: 'Oil', rig: 'Oil derrick', lv: 'Level', noRig: 'not built', stock: 'Stock', now: 'Income per second', base: 'Base income', work: 'Workers', schmier: 'Bribe network', gazprom: 'Gazprom shares', konto: 'Black money account', bonus: 'Town square', half: 'More than half of the houses', boss: 'Boss', extort: 'Protection money', tax: 'City tax', lab: 'Drug lab', gnss: 'GNSS licence', none: 'none', all: 'This match so far', got: 'Earned', sales: 'of it sales', smug: 'of it smuggling', spent: 'Spent', oil: 'Oil per second', made: 'Production', mWork: 'of it workers', used: 'Consumption', rest: 'Others' },
};
export function moneyInfo(b, p, lang) {
  const de = lang === 'de', t = T[de ? 'de' : 'en'], loc = de ? 'de-DE' : 'en-US', parts = incomeParts(b, p), st = b.st;
  const num = (v, d = 0) => Math.abs(v).toLocaleString(loc, { maximumFractionDigits: d }), sg = (v, d, u = '') => `${v < 0 ? '−' : '+'} ${num(v, d)}${u}`;
  const row = (k, v, c = '') => `<div class="ct-row${c ? ' ' + c : ''}"><span>${k}</span><b${/^−/.test(v) ? ' class="mi-neg"' : ''}>${v}</b></div>`, head = (k, v) => `<div class="mi-h"><span>${k}</span><b>${v}</b></div>`;
  const total = Math.round(parts.reduce((a, x) => a + x.v, 0)), sales = (st.oilSales?.[p] ?? 0) + (st.chipSales?.[p] ?? 0), smug = st.smugPay?.[p] ?? 0;
  const html = head(t.now, sg(total, 0, ' $')) + parts.map((x) => row(t[x.k] + (x.n === undefined ? '' : ` (${x.n})`), sg(x.v, 0, ' $'))).join('') +
    head(t.all, '') + row(t.got, num(earnedOf(b, p)) + ' $') + (sales >= 1 ? row(t.sales, num(sales) + ' $', 'mi-sub') : '') + (smug >= 1 ? row(t.smug, num(smug) + ' $', 'mi-sub') : '') + row(t.spent, num(spentOf(b, p, startOf(b))) + ' $');
  return { card: 'money', sheet: html, title: t.title, lang };
}
/** The oil window (Bene 27.12.2026: apart from the money, so that both have room for bigger letters): over the oil in the panel or the own derrick. */
export function oilInfo(b, p, lang) {
  const de = lang === 'de', t = T[de ? 'de' : 'en'], loc = de ? 'de-DE' : 'en-US', oil = oilParts(b, p), cut = oil.by.length > 5 ? 4 : 5, top = oil.by.slice(0, cut), rest = oil.by.slice(cut), max = facMods(b.factions?.[p]).oilMax, lv = b.oilLv[p];
  const sg = (v, d) => `${v < 0 ? '−' : '+'} ${Math.abs(v).toLocaleString(loc, { maximumFractionDigits: d })}`, row = (k, v, c = '') => `<div class="ct-row${c ? ' ' + c : ''}"><span>${k}</span><b${/^−/.test(v) ? ' class="mi-neg"' : ''}>${v}</b></div>`, head = (k, v) => `<div class="mi-h"><span>${k}</span><b>${v}</b></div>`;
  const html = head(t.rig, lv ? `${t.lv} ${lv} / ${max}` : t.noRig) + row(t.stock, Math.floor(b.oil[p]).toLocaleString(loc)) +
    head(t.oil, sg(Math.round((oil.made + oil.post + oil.heat - oil.used) * 100) / 100, 2)) + row(t.made, sg(oil.made, 2)) + (oil.post ? row(t.pump, sg(oil.post, 2)) : '') + (oil.heat ? row(t.heat, sg(oil.heat, 2)) : '') + (oil.work ? row(`${t.mWork} (${b.workers[p]})`, sg(oil.work, 2), 'mi-sub') : '') + row(t.used, oil.used ? sg(-oil.used, 2) : '0') +
    top.map((x) => row(`${x.n}× ${cardName(x.k, de ? 'de' : 'en')}`, sg(-x.v, 2), 'mi-sub')).join('') + (rest.length ? row(`${rest.reduce((a, x) => a + x.n, 0)}× ${t.rest}`, sg(-rest.reduce((a, x) => a + x.v, 0), 2), 'mi-sub') : '');
  return { card: 'oil', sheet: html, title: t.oilT, lang };
}

const F = {
  de: { title: 'Lage auf dem Feld', points: 'Punkte auf dem Feld', units: 'Einheiten', rest: 'Weitere', houses: 'Häuser', me: 'Von dir gehalten', foe: 'Vom Gegner gehalten', free: 'Frei', all: 'Bisher im Match', made: 'Einheiten gespawnt' },
  en: { title: 'Situation on the field', points: 'Points on the field', units: 'Units', rest: 'Others', houses: 'Houses', me: 'Held by you', foe: 'Held by the enemy', free: 'Free', all: 'This match so far', made: 'Units spawned' },
};
/** The same window while the mouse is over the minimap: own units on the field by type, houses of both sides (the numbers of the score box), units spawned so far. Nothing about the enemy's units: those are only known when seen. */
export function fieldInfo(b, p, lang) {
  const l = lang === 'de' ? 'de' : 'en', t = F[l], num = (v) => v.toLocaleString(l === 'de' ? 'de-DE' : 'en-US'), by = new Map();
  for (const u of b.units) if (u.born !== undefined && own(u) === p && !u.dead && !u.home) { const k = u.card ?? (u.t === 'sol' ? u.w : u.t); by.set(k, (by.get(k) ?? 0) + 1); }
  const list = [...by].sort((x, y) => y[1] - x[1]), top = list.slice(0, 6), more = list.slice(6).reduce((a, x) => a + x[1], 0), s = sideOf(p), h = b.hz?.n ?? [0, 0], made = Object.values(b.st.spawned[p] ?? {}).reduce((a, n) => a + n, 0);
  const row = (k, v, c = '') => `<div class="ct-row${c}"><span>${k}</span><b>${v}</b></div>`, head = (k, v) => `<div class="mi-h"><span>${k}</span><b>${v}</b></div>`;
  return { card: 'field', title: t.title, lang, sheet: head(t.points, `${fieldCount(b, p)} / ${SQUAD.cap}`) + row(t.units, num(list.reduce((a, x) => a + x[1], 0))) + top.map(([k, n]) => row(cardName(k, l), `${n}×`)).join('') + (more ? row(t.rest, `${more}×`) : '') +
    head(t.houses, num(b.hz?.ids.length ?? 0)) + row(t.me, num(h[s])) + row(t.foe, num(h[1 - s])) + row(t.free, num((b.hz?.ids.length ?? 0) - h[0] - h[1])) + head(t.all, '') + row(t.made, num(made)) };
}
