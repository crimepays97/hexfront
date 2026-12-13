// tab-buy.js - Reiter KAUFEN (Plan menue-kaufen-ausruesten-plan.md, K11). Alles, was Geld kostet: Rekruten, Waffen (ins Lager), Fahrzeuge, Stellungen, Luftschlag.
// Reine HTML-String-Funktion (kein DOM, kein Zustand ausser c.qty). Stylesheet: tab-buy.css (+ tablet-kit.css).
//
// Kontext c wie pctx(dep) in game.js: L, lang, base, field, sup, dep, sel, stock, strike, qty, workers.
// Hooks (Delegation auf #shop): data-a (Server-Aktion JSON: recruit{n} weapons{w,n} buy{t} strike), data-t="1" (Luftschlag-Ziel, aim()), data-qty (Menge x1/x5/x10 -> buyClick).
// Kein Verteilen, kein Verkaufen, kein data-s: das gehoert in tab-equip.js (Reiter AUSRUESTEN).
import { icon } from './tablet-icons.js';
import { facts, card, qtyPicker } from './tablet-kit.js';
import { affordability, cardState, MAX_SOLDIERS, MAX_VEHICLES, shortMoney, soldierCount, statFacts, totalPrice, vehicleCount } from './price.js';
import { money } from './base.js';
import { STRIKE, UNITS, WEAPONS } from './sim.js';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const T = {
  de: { qty: 'je Klick', qtyTip: 'Menge für Rekruten und Waffen', secRec: 'REKRUTEN', secGun: 'WAFFEN', secGunH: 'ins Waffenlager', secVeh: 'FAHRZEUGE · STELLUNGEN · LUFTSCHLAG', secVehH: 'Besatzung kommt aus freien Rekruten',
    dmg: 'Schaden', hp: 'Leben', range: 'Reichweite', speed: 'Tempo', fixed: 'fest', short: (n) => `fehlt ${n}`, wait: 'wartet', ready: 'bereit', bought: 'gekauft',
    recruit: 'Rekrut', forCrew: 'für Waffen und Besatzung', sg: 'Schrotflinte', sgShort: 'Schrot', stockBuy: (g) => `${g} ins Lager kaufen`,
    aimNew: 'Ziel setzen', aimMove: 'Ziel ändern', aimOpen: 'kein Ziel', aimSet: '✓ Ziel steht', crewMiss: (n) => `${n} ${n === 1 ? 'Rekrut fehlt' : 'Rekruten fehlen'}`, crewMissS: (n) => `${n} Rekr. ${n === 1 ? 'fehlt' : 'fehlen'}`,
    total: 'Gesamtpreis', bombs: 'Bomben × Schaden', radius: 'Radius' },
  en: { qty: 'per click', qtyTip: 'Quantity for recruits and weapons', secRec: 'RECRUITS', secGun: 'WEAPONS', secGunH: 'to the armoury', secVeh: 'VEHICLES · EMPLACEMENTS · AIR STRIKE', secVehH: 'crew comes from free recruits',
    dmg: 'Damage', hp: 'HP', range: 'Range', speed: 'Speed', fixed: 'fix', short: (n) => `short ${n}`, wait: 'waiting', ready: 'ready', bought: 'bought',
    recruit: 'Recruit', forCrew: 'for weapons and crews', sg: 'Shotgun', sgShort: 'Shotgun', stockBuy: (g) => `Buy ${g} into stock`,
    aimNew: 'Set target', aimMove: 'Move target', aimOpen: 'no target', aimSet: '✓ target set', crewMiss: (n) => `${n} ${n === 1 ? 'recruit missing' : 'recruits missing'}`, crewMissS: (n) => `need ${n} recr.`,
    total: 'Total price', bombs: 'Bombs × damage', radius: 'Radius' },
};
const SHORT = { de: { mini: 'Minigun', dro: 'Hubschr.', pak: 'PaK' }, en: { mini: 'Minigun', flak: 'Anti-air', pak: 'Anti-tank' } };
const ICON = { kol: 'tank', mor: 'artillery', dro: 'helicopter', flak: 'antiair', mini: 'minigun_tank', mg: 'mgnest', pak: 'atgun' };
const GUNICON = { ak: 'ak47', pzf: 'pzf', sg: 'shotgun' };
const marks = (t) => { const u = UNITS[t]; return [u.aa && 'air_only', u.noAir && 'ground_only', u.armor && 'armored', u.spl && 'area'].filter(Boolean).slice(0, 2); };
const dots = (have, size, title = '') => `<span class="tt-dots" title="${esc(title)}">${Array.from({ length: size }, (_, i) => `<i${i < have ? ' class="on"' : ''}></i>`).join('')}</span>`;
const full = (v, lang) => `${Math.round(v).toLocaleString(lang === 'de' ? 'de' : 'en')} $`;

/** Fresh state fields; call once when creating c. */
export const buyDefaults = () => ({ qty: 1 });
/** Click on the quantity picker. Returns true when c changed and the tab must be redrawn. */
export function buyClick(c, el) {
  const d = el?.dataset || {};
  if (d.qty === undefined) return false;
  const n = Number(d.qty);
  if ([1, 5, 10].includes(n) && n !== c.qty) { c.qty = n; return true; }
  return false;
}

export function buyTab(c) {
  if (![1, 5, 10].includes(c.qty)) c.qty = 1;
  const { L, dep, sup } = c;
  const base = c.base || [];
  const lang = c.lang === 'de' ? 'de' : 'en';
  const t = T[lang];
  const qty = c.qty;
  const stock = c.stock || {};
  const st = { base, field: c.field || [], stock, workers: c.workers || 0, sup, strike: c.strike || null };
  const labels = { dmg: t.dmg, hp: t.hp, range: t.range, speed: t.speed };
  const nSold = soldierCount(st), nVeh = vehicleCount(st);
  const nameOf = (u) => SHORT[lang][u] ?? L.u[u][0];

  // ---- Rekrut und Waffen (Menge gilt hier) ----
  const make = (def) => {
    const p = totalPrice(def.card, qty, st);
    let state = cardState(p, sup);
    if (!dep) state = 'locked';
    const lock = dep ? (p.blocked === 'soldierLimit' ? `${nSold}/${MAX_SOLDIERS}` : '') : t.wait;
    return card({
      icon: def.icon, name: def.name, price: shortMoney(p.total, lang), short: t.short(shortMoney(affordability(p.total, sup).missing, lang)), extra: '', owned: def.owned, qty, state, lock,
      stats: def.stats, title: `${def.title} · ${full(p.total, lang)}`, attrs: def.attrs,
    });
  };
  const gunName = (w) => (w === 'ak' ? 'AK-47' : w === 'pzf' ? 'Panzerfaust' : t.sg);
  const recruitCard = make({ card: { kind: 'soldier' }, icon: 'soldier', name: t.recruit, title: `${t.recruit} (${t.forCrew})`, owned: null, stats: facts(statFacts('sol'), { labels, lang }), attrs: { 'data-a': { type: 'recruit', n: qty } } });
  const gunCards = Object.keys(WEAPONS).map((w) => make({
    card: { kind: 'weapon', w }, icon: icon(GUNICON[w], { size: 24 }), name: w === 'ak' || w === 'pzf' ? gunName(w) : t.sgShort,
    title: t.stockBuy(gunName(w)), owned: stock[w] || 0, stats: facts(statFacts('sol', w), { labels, lang }), attrs: { 'data-a': { type: 'weapons', w, n: qty } },
  }));

  // ---- Fahrzeuge und Stellungen (Menge 1) ----
  const own = (u) => base.filter((v) => v.t === u && v.at !== 'crew').length + st.field.filter((v) => v.t === u).length;
  const vehicleCard = (u) => {
    const p = totalPrice({ kind: 'vehicle', t: u }, 1, st);
    let state = cardState(p, sup);
    let lock, lockSub;
    if (p.blocked === 'vehicleLimit') lock = `${nVeh}/${MAX_VEHICLES}`;
    else if (p.blocked === 'noRecruit') { lock = shortMoney(p.total, lang); lockSub = t.crewMissS(p.recruitsMissing); }
    else if (!dep) { state = 'locked'; lock = t.ready; }
    if (!dep && state !== 'locked') { state = 'locked'; lock = t.ready; }
    const size = UNITS[u].crew, miss = p.recruitsMissing;
    const ms = miss || state === 'short' ? [] : marks(u);
    const crewDots = dots(size - miss, size, miss ? t.crewMiss(miss) : L.crewL);
    const sub = ms.length ? `<span class="tt-sub"><span class="tt-marks">${ms.map((m) => icon(m, { size: 12 })).join('')}</span></span>` : '';
    const html = card({
      icon: ICON[u], name: nameOf(u), price: shortMoney(p.total, lang), short: t.short(shortMoney(affordability(p.total, sup).missing, lang)), extra: '', both: true, owned: own(u) || null, state, lock, lockSub,
      stats: facts(statFacts(u), { labels, fixed: t.fixed, lang }),
      title: `${L.u[u][0]} · ${t.total} ${money(p.total, lang)}\n${L.u[u][1]}${miss ? `\n${t.crewMiss(miss)}: ${miss} × ${money(UNITS.sol.c, lang)}` : ''}`,
      attrs: { 'data-a': { type: 'buy', t: u }, 'data-kit': 'vehicle', 'data-veh': u },
    });
    return html.replace('</span><span class="k-name">', `${crewDots}</span><span class="k-name">`).replace('<span class="k-stats">', `${sub}<span class="k-stats">`);
  };

  // ---- Luftschlag: vor dem Kauf Kaufkarte, danach dieselbe Karte als Ziel-Knopf (E7) ----
  const strikeVals = `<span class="k-stats tt-strike"><span class="k-bar k-dmg" title="${esc(`${t.bombs}: ${STRIKE.bombs} × ${STRIKE.dmg}`)}">${icon('damage', { size: 12 })}<b class="n">${STRIKE.bombs} × ${STRIKE.dmg}</b></span><span class="k-bar k-range" title="${esc(`${t.radius} ${STRIKE.r}`)}">${icon('range', { size: 12 })}<b class="n">${STRIKE.r}</b></span></span>`;
  const sp = totalPrice({ kind: 'strike' }, 1, st);
  let sState = cardState(sp, sup), sLock;
  if (!dep && sState !== 'max') { sState = 'locked'; sLock = t.ready; }
  let strikeHtml;
  if (c.strike) {
    const aimed = c.strike.x !== undefined;
    strikeHtml = `<button class="kcard tt-aim${aimed ? ' tt-done' : ''}" title="${esc(`${L.strike}\n${aimed ? L.aimed : L.aim}`)}" data-t="1" data-kit="aim"${dep ? '' : ' disabled'}>` +
      `<span class="k-top"><span class="k-img">${icon('airstrike', { size: 22 })}</span></span><span class="k-name">${esc(L.strike)}</span>` +
      `<span class="k-price tt-aimact">${icon('pin', { size: 14 })}<b>${esc(aimed ? t.aimMove : t.aimNew)}</b></span>` +
      `<span class="tt-sub">${esc(aimed ? t.aimSet : t.aimOpen)}</span>${strikeVals}</button>`;
  } else {
    strikeHtml = card({
      icon: 'airstrike', name: L.strike, price: sState === 'max' ? t.bought : shortMoney(sp.total, lang), short: t.short(shortMoney(affordability(sp.total, sup).missing, lang)), state: sState, lock: sLock, stats: strikeVals,
      title: `${L.strike} · ${money(sp.total, lang)}\n${L.strikeNote}`, attrs: { 'data-a': { type: 'strike' }, 'data-kit': 'strike' },
    });
  }
  const vcards = Object.keys(UNITS).filter((u) => u !== 'sol').map(vehicleCard).join('');
  const sec = (txt, hint = '') => `<div class="tt-sec"><span>${esc(txt)}</span>${hint ? `<small>${esc(hint)}</small>` : ''}</div>`;
  return `<div class="buy tt"><div class="by-top">` +
    `<div class="by-g"><div class="by-h">${sec(t.secRec)}</div><div class="tt-grid" style="--n:1">${recruitCard}</div></div>` +
    `<div class="by-g"><div class="by-h">${sec(t.secGun, t.secGunH)}<span title="${esc(t.qtyTip)}">${qtyPicker(qty, { label: t.qty })}</span></div><div class="tt-grid" style="--n:3">${gunCards.join('')}</div></div>` +
    `</div><div class="by-line"></div>` +
    `<div class="by-g">${sec(t.secVeh, t.secVehH)}<div class="tt-grid" style="--n:4">${vcards}${strikeHtml}</div></div></div>`;
}
