// tab-equip.js - Reiter AUSRUESTEN / DEPLOY (Plan menue-kaufen-ausruesten-plan.md, K12). Alles, was schon gekauft ist: Waffen aus dem Lager an Rekruten ausgeben,
// Soldaten aufs Feld, Fahrzeuge bemannen und aufs Feld, Verkaufen. Kein Kauf hier (Kauf = tab-buy.js).
// Reine HTML-String-Funktion, Zustand in c: qty (1|5|10), page { lager, park }.
//
// Kontext c wie ctx(dep) in game.js: L, lang, base (Einheiten at 'base' | 'crew'), field, sup, dep, sel, stock, qty, page.
// Hooks (Delegation auf #shop): data-a (arm{w,n} armAll sell{id} man{id}), data-s (Platzier-Auswahl {key,t,w,n} | {key,t,id}), data-qty, data-seg ("lager" | "park") -> equipClick.
// data-kit="park|man|sell" + data-veh="<Typ>" an den Fahrzeug-Knoepfen, data-kit-row="<kit>" an den Waffen-Zeilen (zum Auffinden in Tests).
import { icon } from './tablet-icons.js';
import { freeMen, issuePlan, shortMoney } from './price.js';
import { attrs, qtyPicker } from './tablet-kit.js';
import { parseKit, UNITS, WEAPONS } from './sim.js';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const T = {
  de: { qtyTip: 'Menge für Ausgeben und Aufstellen (Aufstellen höchstens 5)', sec1: '1 · SOLDATEN', sec2: '2 · FAHRZEUGE', sec2h: 'bemannen → Feld', armAll: 'Alle bewaffnen', needRecruit: 'Erst im Reiter KAUFEN einen Rekruten kaufen',
    sellRec: 'Rekrut verk.', stock: 'Lager', yard: 'Hof', toRec: (n) => `an Rekrut ×${n}`, toField: (n) => `aufs Feld ×${n}`, sell: 'verk.', recMissing: (n) => `${n} ${n === 1 ? 'Rekrut fehlt' : 'Rekr. fehlen'}`,
    giveTip: (g, n) => `Ausgeben: ${n}× ${g} an Rekruten`, fieldTip: (g, n) => `Aufs Feld: ${n}× ${g}`, sellTip: (p) => `Verkaufen +${p} (Waffe geht ins Lager)`, sellRecTip: (p) => `1 Rekrut verkaufen +${p}`,
    deploy: 'aufs Feld', crew: 'bemannen', miss: (n) => `${n} ${n === 1 ? 'fehlt' : 'fehlen'}`, missTip: (n) => `${n} ${n === 1 ? 'Rekrut fehlt' : 'Rekruten fehlen'}`, crewTip: (n) => `${n} ${n === 1 ? 'Rekrut steigt' : 'Rekruten steigen'} ein`,
    sellVeh: (p) => `Verkaufen +${p}`, hpTip: (p) => `Leben ${p} %`, more: 'weitere Sorten', moreV: 'weitere', pageTip: 'Weitere', emptyAll: 'Nichts im Lager und im Hof – im Reiter KAUFEN kaufen', emptyVeh: 'kein Fahrzeug auf dem Stellplatz',
    sg: 'Schrotflinte', mod: { scope: 'Zielfernrohr', rapid: 'Schnellfeuer', ap: 'Panzerbrechend' } },
  en: { qtyTip: 'Quantity for issue and deploy (deploy at most 5)', sec1: '1 · SOLDIERS', sec2: '2 · VEHICLES', sec2h: 'crew → field', armAll: 'Arm everyone', needRecruit: 'Buy a recruit first in the BUY tab',
    sellRec: 'sell recruit', stock: 'Stock', yard: 'Yard', toRec: (n) => `to recruit ×${n}`, toField: (n) => `deploy ×${n}`, sell: 'sell', recMissing: (n) => `${n} recr. missing`,
    giveTip: (g, n) => `Issue ${n}× ${g} to recruits`, fieldTip: (g, n) => `Deploy ${n}× ${g}`, sellTip: (p) => `Sell +${p} (weapon goes to stock)`, sellRecTip: (p) => `Sell 1 recruit +${p}`,
    deploy: 'deploy', crew: 'crew', miss: (n) => `${n} missing`, missTip: (n) => `${n} ${n === 1 ? 'recruit missing' : 'recruits missing'}`, crewTip: (n) => `${n} ${n === 1 ? 'recruit boards' : 'recruits board'}`,
    sellVeh: (p) => `Sell +${p}`, hpTip: (p) => `HP ${p} %`, more: 'more kinds', moreV: 'more', pageTip: 'More', emptyAll: 'Nothing in stock or yard – buy in the BUY tab', emptyVeh: 'no vehicle in the motor pool',
    sg: 'Shotgun', mod: { scope: 'Scope', rapid: 'Rapid fire', ap: 'Armor piercing' } },
};
const SHORTV = { de: { mini: 'Minigun', dro: 'Hubschr.', pak: 'PaK' }, en: { mini: 'Minigun', flak: 'Anti-air', pak: 'Anti-tank' } };
const VICON = { kol: 'tank', mor: 'artillery', dro: 'helicopter', flak: 'antiair', mini: 'minigun_tank', mg: 'mgnest', pak: 'atgun' };
const GUNICON = { ak: 'ak47', pzf: 'pzf', sg: 'shotgun' };
const MODICON = { scope: 'scope', rapid: 'rapid', ap: 'pierce' };
const SEGS = ['lager', 'park'];
const full = (v, lang) => `${Math.round(v).toLocaleString(lang === 'de' ? 'de' : 'en')} $`;
const gunBase = (kit) => (parseKit(kit) || { base: kit, mods: [] });

/** How many weapon rows fit beside the vehicle rows (plan 2.3, table "viele Sorten"): content 222 px for rows of 30 px; one vehicle row = two cells.
 *  rows = sorts that are shown (the last row is the page button when there are more), pages = number of pages. */
export function equipRows(sorts, cells) {
  const L = Math.max(1, Math.ceil(Math.min(cells, 8) / 2));
  const R = Math.max(2, Math.floor((222 - 30 * L) / 30));
  if (sorts <= R) return { rows: sorts, pages: 1 };
  return { rows: R - 1, pages: Math.ceil(sorts / (R - 1)) };
}

/** Fresh state fields; call once when creating c. */
export const equipDefaults = () => ({ qty: 1, page: { lager: 0, park: 0 } });
export function equipState(c) {
  if (![1, 5, 10].includes(c.qty)) c.qty = 1;
  if (!c.page) c.page = { lager: 0, park: 0 };
  for (const s of SEGS) if (!Number.isInteger(c.page[s]) || c.page[s] < 0) c.page[s] = 0;
  return c;
}
/** Click on the quantity picker or a page button. Returns true when c changed and the tab must be redrawn. */
export function equipClick(c, el) {
  equipState(c);
  const d = el?.dataset || {};
  if (d.qty !== undefined) { const n = Number(d.qty); if ([1, 5, 10].includes(n) && n !== c.qty) { c.qty = n; return true; } return false; }
  if (d.seg !== undefined && SEGS.includes(d.seg)) { const n = (c.pages && c.pages[d.seg]) || 1; c.page[d.seg] = (c.page[d.seg] + 1) % n; return true; }
  return false;
}

const btn = (o) => `<button class="kchip${o.cls || ''}" title="${esc(o.title || '')}"${o.off ? ' disabled' : ''}${o.data || ''}${attrs(o.attrs)}>${o.icon || ''}<span>${esc(o.text)}</span></button>`;

export function equipTab(c) {
  equipState(c);
  const { L, dep } = c;
  const base = c.base || [];
  const lang = c.lang === 'de' ? 'de' : 'en';
  const t = T[lang];
  const qty = c.qty;
  const stock = c.stock || {};
  const st = { base, field: c.field || [], stock, workers: c.workers || 0, sup: c.sup };
  const yard = base.filter((u) => u.t === 'sol' && u.at === 'base');
  const unarmed = yard.filter((u) => !u.w);
  const free = freeMen(st);
  const sellP = full(UNITS.sol.c, lang), sellS = `+${shortMoney(UNITS.sol.c, lang)}`;
  const nPlace = qty >= 5 ? 5 : 1;
  const gName = (k) => { const { base: b, mods } = gunBase(k); const n = b === 'ak' ? 'AK-47' : b === 'pzf' ? 'Panzerfaust' : t.sg; return [n, ...mods.map((m) => t.mod[m])].join(' + '); };
  const gShort = (k) => { const { base: b } = gunBase(k); return b === 'ak' ? 'AK' : b === 'pzf' ? 'PzF' : (lang === 'de' ? 'Schrot' : 'Shotgun'); };

  // ---- Kopf 1 ----
  const armAllN = Math.min(unarmed.length, Object.values(stock).reduce((s, n) => s + Math.max(0, n), 0));
  const armAllOk = dep && armAllN > 0;
  const head1 = `<div class="eq-h"><span class="eq-sec">${esc(t.sec1)}</span><span title="${esc(t.qtyTip)}">${qtyPicker(qty)}</span>` +
    btn({ off: !armAllOk, title: armAllOk ? t.armAll : t.needRecruit, attrs: { 'data-a': { type: 'armAll' } }, icon: icon('soldier', { size: 16 }), text: `${t.armAll} ${armAllN}` }) +
    btn({ off: !dep || !unarmed.length, title: t.sellRecTip(sellP), attrs: { 'data-a': { type: 'sell', id: unarmed[0]?.id ?? 0 } }, icon: icon('soldier', { size: 16 }), text: `${t.sellRec} ${sellS}` }) + `</div>`;

  // ---- Waffen-Zeilen: Lager -> Rekrut -> Hof -> Feld ----
  const stockKits = Object.keys(stock).filter((k) => (stock[k] || 0) > 0);
  const yardKits = [...new Set(yard.map((u) => u.w).filter(Boolean))];
  const order = [...Object.keys(WEAPONS), ...[...stockKits, ...yardKits].filter((k) => !(k in WEAPONS))];
  const sorts = [...new Set(order)].filter((k) => (stock[k] || 0) > 0 || yard.some((u) => u.w === k));

  // ---- Fahrzeug-Zellen ----
  const pool = base.filter((u) => u.t !== 'sol' && u.at !== 'crew');
  const crewOf = (v) => base.filter((u) => u.at === 'crew' && u.veh === v.id).length;
  const cells = [];
  for (const u of Object.keys(UNITS).filter((x) => x !== 'sol')) {
    const vs = pool.filter((v) => v.t === u);
    const size = UNITS[u].crew;
    const ready = vs.filter((v) => crewOf(v) >= size), open = vs.filter((v) => crewOf(v) < size);
    if (ready.length) cells.push({ t: u, vs: ready, ready: true });
    if (open.length) cells.push({ t: u, vs: open, ready: false });
  }
  const { rows: nRows, pages: lagerPages } = equipRows(sorts.length, cells.length);
  const lagerPage = Math.min(c.page.lager, lagerPages - 1);
  const shown = lagerPages === 1 ? sorts : sorts.slice(lagerPage * nRows, lagerPage * nRows + nRows);
  const rowHtml = (k) => {
    const gb = gunBase(k), have = stock[k] || 0, men = yard.filter((u) => u.w === k);
    const mods = gb.mods.map((m) => icon(MODICON[m], { size: 12 })).join('');
    const name = gb.mods.length >= 2 ? gShort(k) : (gb.base === 'ak' ? 'AK-47' : gb.base === 'pzf' ? 'Panzerfaust' : t.sg);
    let give = '';
    if (have > 0) {
      const ip = issuePlan(k, qty, st);
      const noRec = ip.blocked === 'noRecruit';
      give = btn({ off: !dep || !!ip.blocked, cls: noRec ? ' eq-miss' : '', title: noRec ? `${t.missTip(ip.recruitsMissing)}: ${ip.recruitsMissing} × ${sellP}` : t.giveTip(gName(k), ip.n), attrs: { 'data-a': { type: 'arm', w: k, n: ip.n } }, text: noRec ? t.recMissing(ip.recruitsMissing) : t.toRec(ip.n) });
    }
    let put = '', sell = '';
    if (men.length) {
      const np = Math.min(nPlace, men.length), key = `${k}x${np}`;
      put = btn({ off: !dep, cls: c.sel?.key === key ? ' k-on' : '', title: t.fieldTip(gName(k), np), attrs: { 'data-s': { key, t: 'sol', w: k, n: np } }, text: t.toField(np) });
      sell = btn({ off: !dep, title: t.sellTip(sellP), attrs: { 'data-a': { type: 'sell', id: men[0].id } }, text: `${t.sell} ${sellS}` });
    }
    return `<div class="eq-row" data-kit-row="${esc(k)}"><span class="eq-ic">${icon(GUNICON[gb.base] || 'ak47', { size: 16 })}</span><span class="eq-name" title="${esc(gName(k))}">${esc(name)}${mods ? `<em>${mods}</em>` : ''}</span>` +
      `<span class="eq-n">${esc(t.stock)} <b>${have}</b></span>${give || '<span></span>'}<span class="eq-n">${esc(t.yard)} <b>${men.length}</b></span>${put || '<span></span>'}${sell || '<span></span>'}</div>`;
  };
  let rows = shown.map(rowHtml).join('');
  if (lagerPages > 1) rows += `<div class="eq-row eq-more"><span class="eq-ic"></span><span class="eq-name">${esc(t.more)}</span><span></span><span></span><span></span>` +
    btn({ title: `${t.pageTip} ${lagerPage + 1}/${lagerPages}`, attrs: { 'data-seg': 'lager' }, icon: icon('arrow_right', { size: 16 }), text: `${lagerPage + 1}/${lagerPages}` }) + `<span></span></div>`;
  if (!sorts.length) rows = `<div class="eq-empty">${esc(t.emptyAll)}</div>`;

  // ---- Fahrzeug-Zellen zeichnen ----
  const cellHtml = (cell) => {
    const u = cell.t, size = UNITS[u].crew, vs = cell.vs, v0 = vs[0];
    const name = SHORTV[lang][u] ?? L.u[u][0];
    const worst = Math.min(...vs.map((v) => v.hp ?? 1)), pct = Math.round(worst * 100);
    const price = full(Math.round((v0.hp ?? 1) * UNITS[u].c), lang);
    let main;
    if (cell.ready) {
      main = btn({ off: !dep, cls: vs.some((v) => c.sel?.id === v.id) ? ' k-on' : '', title: `${L.u[u][0]} · ${t.deploy}`, attrs: { 'data-s': { key: `v${v0.id}`, t: u, id: v0.id } }, data: ` data-kit="park" data-veh="${u}"`, text: t.deploy });
    } else {
      const miss = Math.max(0, size - crewOf(v0) - free);
      main = miss > 0
        ? btn({ off: true, cls: ' eq-miss', title: t.missTip(miss), data: ` data-kit="man" data-veh="${u}"`, text: t.miss(miss) })
        : btn({ off: !dep, title: t.crewTip(size - crewOf(v0)), attrs: { 'data-a': { type: 'man', id: v0.id } }, data: ` data-kit="man" data-veh="${u}"`, text: t.crew });
    }
    const sell = btn({ off: !dep, cls: ' eq-sell', title: t.sellVeh(price), attrs: { 'data-a': { type: 'sell', id: v0.id } }, data: ` data-kit="sell" data-veh="${u}"`, text: t.sell });
    return `<div class="eq-cell"><span class="eq-ic">${icon(VICON[u], { size: 16 })}</span><span class="eq-name" title="${esc(L.u[u][0])}">${esc(name)}</span><span class="eq-n"><b>×${vs.length}</b></span>` +
      `<i class="eq-hp${worst < 0.5 ? ' eq-low' : ''}" title="${esc(t.hpTip(pct))}"><u style="width:${pct}%"></u></i>${main}${sell}</div>`;
  };
  let shownCells = cells, parkPages = 1, parkPage = 0;
  if (cells.length > 8) {
    parkPages = Math.ceil(cells.length / 7);
    parkPage = Math.min(c.page.park, parkPages - 1);
    shownCells = cells.slice(parkPage * 7, parkPage * 7 + 7);
  }
  let veh = shownCells.map(cellHtml).join('');
  if (parkPages > 1) veh += `<div class="eq-cell"><span class="eq-ic"></span><span class="eq-name">${esc(t.moreV)}</span><span></span><span></span>` +
    btn({ cls: ' wide', title: `${t.pageTip} ${parkPage + 1}/${parkPages}`, attrs: { 'data-seg': 'park' }, icon: icon('arrow_right', { size: 16 }), text: `${parkPage + 1}/${parkPages}` }) + `</div>`;
  if (!cells.length) veh = `<div class="eq-empty">${esc(t.emptyVeh)}</div>`;

  c.pages = { lager: lagerPages, park: parkPages };
  return `<div class="eq">${head1}<div class="eq-rows">${rows}</div><div class="eq-line"></div>` +
    `<div class="eq-h slim"><span class="eq-sec">${esc(t.sec2)}</span><small>${esc(t.sec2h)}</small></div><div class="eq-veh">${veh}</div></div>`;
}
