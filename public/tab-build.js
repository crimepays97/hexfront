// tab-build.js - Reiter GEBAEUDE (Teilpaket G, Konzept 3.8 C): Waffenfabrik und Wirtschaftsgebaeude INLINE im Reiter.
// Ersetzt aus base.js: factoryTab (Kaufzeilen), factoryMenu (Fabrik-Kontext), ecoMenu (Wirtschafts-Kontext). Das Kontext-Fenster #mod faellt dafuer weg.
// NICHT hier (bewusst): Arbeiter anheuern + Soldaten (Kaserne-Menue) gehoeren zu PERSONAL (TP P), Luftschlag zu TECHNIK (TP T).
//
// buildTab(c) -> HTML-String (wie factoryTab/factoryMenu: nur Markup, keine Seiteneffekte ausser dem Segment-/Seiten-Zustand unten).
// Kontext c (alles aus game.js ctx() ausser c.qty):
//   L          Texte (TEXT[lang] aus base.js: factory, sg, mod, trees, ...)
//   lang       'de' | 'en' (andere Sprachen fallen auf en zurueck)
//   dep        true, wenn gekauft werden darf (Aufstellung, nicht bereit); sonst sind alle Knoepfe gesperrt
//   sup        Geld
//   factory    null | { level, made }       (SV.factory)
//   eco        null | Objekt                (SV.eco; nur Wahrheitswert)
//   stock      { kit: n }                   (Lagerbestand je Waffenvariante, z. B. 'ak+scope')
//   mods       string[]                     (gewaehlte Upgrades fuer die naechste Produktion, MODSEL)
//   (Einnahmen stehen nicht mehr hier, nur in der Konsole)
//   qty        1 | 5 | 10 | 30              (Mengen-Wahl der Fabrik; optional, Standard 1; haelt A, Reset beim Reiterwechsel)
//
// Hooks, die A verdrahten muss (data-*-Nutzlasten der Server-Aktionen UNVERAENDERT):
//   data-a='{"type":"factory"}'          Fabrik bauen / ausbauen (Server unterscheidet selbst)
//   data-a='{"type":"eco"}'              Wirtschaftsgebaeude bauen
//   data-a='{"type":"produce","w":kit,"n":qty}'   Waffen herstellen (kit = z. B. "ak+scope")
//   data-m='"scope"' (JSON-String)       Upgrade umschalten -> game.js: MODSEL toggeln (wie heute #mod/#shop onclick, JSON.parse)
//   data-qty="1|5|10|30"                 Mengen-Wahl -> A speichert und reicht als c.qty zurueck
//   data-cat="fac:factory|fac:eco|fac:wpN"  Segment / Waffen-Seite -> A ruft selectBuildCat(b.dataset.cat) und rendert neu
//                                        (Deep-Link Feldklick: selectBuildCat('fac:factory') bzw. 'fac:eco' vor dem Reiterwechsel)
import { icon } from './tablet-icons.js';
import { attrs, card, qtyPicker, sectionHead } from './tablet-kit.js';
import { affordability, cardState, ECO_COST, FACTORY, shortMoney, totalPrice, WORKER, workerPayback } from './price.js';
import { AP, kitOf, makeCost, MODS, statsOf, WEAPONS } from './sim.js';

const TX = {
  de: { fac: 'Fabrik', eco: 'Wirtschaft', stage: 'Stufe', cap: 'Kapazität', capT: (f, c) => `Diese Runde noch ${f} von ${c} Waffen`, upkeep: 'Betrieb', per: 'Rd.', grow: 'Ausbau', short: (n) => `fehlt ${n}`, shortS: 'fehlt', max: 'MAX', upg: 'Upgrades', qty: 'Menge', shop: 'Laden', saves: 'spart', stock: 'Lager', free: (n) => `frei ${n}`,
    scope: 'Visier', rapid: 'Schnellfeuer', ap: 'Panzerbr.', fxScope: (n) => `Reichweite +${n} %`, fxRapid: (n) => `+${n} %`, fxAp: (a, b) => `${a} % statt ${b} %`, weaponsRd: (n) => `${n} Waffen/Rd.`, upkeepRd: (n) => `Betrieb -${n}/Rd.`, cheaper: (n, a, b) => `${n} ${a} statt ${b}`, toStock: '→ Waffenlager', stockNote: 'Fertige Waffen liegen im Waffenlager. Ausgeben: SOLDATEN (2).', stockNoteS: 'Ausgeben: SOLDATEN (2)', colShop: 'Laden', colHere: 'hier', colStock: 'im Lager', growT: (n, cap) => `Stufe ${n}: ${cap} Waffen/Rd.`, nofx: 'ohne Wirkung', ecoTip: (m) => `Kostet ${m} und bewirkt noch nichts`, build: 'Bauen', tree: 'Ausbau-Baum', soon: 'bald', ecoNone: 'Bringt Ausbau-Stufen (noch ohne Wirkung)', noEffect: 'noch ohne Wirkung', page: 'Seite' },
  en: { fac: 'Factory', eco: 'Economy', stage: 'Level', cap: 'Capacity', capT: (f, c) => `${f} of ${c} weapons left this round`, upkeep: 'Running', per: 'rd.', grow: 'Expand', short: (n) => `short ${n}`, shortS: 'short', max: 'MAX', upg: 'Upgrades', qty: 'Qty', shop: 'Shop', saves: 'saves', stock: 'Stock', free: (n) => `free ${n}`,
    scope: 'Scope', rapid: 'Rapid fire', ap: 'AP', fxScope: (n) => `range +${n} %`, fxRapid: (n) => `+${n} %`, fxAp: (a, b) => `${a} % vs ${b} %`, weaponsRd: (n) => `${n} weapons/rd.`, upkeepRd: (n) => `Running -${n}/rd.`, cheaper: (n, a, b) => `${n} ${a} instead of ${b}`, toStock: '→ armoury', stockNote: 'Finished weapons go to the armoury. Issue them in SOLDIERS (2).', stockNoteS: 'Issue: SOLDIERS (2)', colShop: 'Shop', colHere: 'here', colStock: 'in stock', growT: (n, cap) => `Level ${n}: ${cap} weapons/rd.`, nofx: 'no effect', ecoTip: (m) => `Costs ${m} and does nothing yet`, build: 'Build', tree: 'Upgrade tree', soon: 'soon', ecoNone: 'Unlocks upgrade levels (no effect yet)', noEffect: 'no effect yet', page: 'Page' },
};
Object.assign(TX.de, { sec1: '1 · ARBEITER', sec2: '2 · FABRIK', sec3: '3 · WIRTSCHAFTSGEBÄUDE', segEco: 'Arbeiter und Gebäude', openFac: 'Waffen bauen →', later: 'kommt später', worker: 'Arbeiter', workerPays: (n) => `rechnet sich nach ${n} Rd.`, rd: 'Rd.' });
Object.assign(TX.en, { sec1: '1 · WORKERS', sec2: '2 · FACTORY', sec3: '3 · ECONOMY BUILDING', segEco: 'Workers and buildings', openFac: 'Build weapons →', later: 'coming later', worker: 'Worker', workerPays: (n) => `pays off in ${n} rd.`, rd: 'rd.' });
const tx = (lang) => TX[lang] || TX.en;
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const GUNICON = { ak: 'ak47', pzf: 'pzf', sg: 'shotgun' };
const MODICON = { scope: 'scope', rapid: 'rapid', ap: 'pierce' };
const GUN = { ak: 'AK-47', pzf: 'Panzerfaust' };
const QTYS = [1, 5, 10, 30];
const PAGE_SIZE = 4; // weapon rows per page (side chips when there are more weapon kinds)

// Segment (Fabrik / Wirtschaft) and weapon page; they survive tab switches, like the categories in base.js.
const STATE = { cat: 'eco', page: 0 }; // 'eco' = overview (workers, factory, economy building); 'factory' = the weapon production of a built factory
/** Hook for data-cat="fac:factory" | "fac:eco" | "fac:wpN". */
export function selectBuildCat(s) {
  const id = String(s).replace(/^fac:/, '');
  if (id === 'factory' || id === 'eco') STATE.cat = id;
  else if (/^wp\d+$/.test(id)) STATE.page = Number(id.slice(2));
}

const segBtn = (id, ico, label, cur, extra = '') =>
  `<button class="b-seg${id === cur ? ' on' : ''}" data-cat="fac:${id}" aria-pressed="${id === cur}">${icon(ico, { size: 16 })}<span>${esc(label)}</span>${extra}</button>`;
const lvDots = (n, max = 3) => `<b class="b-lv" aria-label="${n}/${max}">${Array.from({ length: max }, (_, i) => `<i${i < n ? ' class="on"' : ''}></i>`).join('')}</b>`;
const stat = (ico, txt, cls = '', title = '') => `<span class="b-stat ${cls}"${title ? ` title="${esc(title)}"` : ''}>${icon(ico, { size: 16 })}<span>${esc(txt)}</span></span>`;
const gunName = (L, w) => GUN[w] || L[w] || w;

function head(c, T, f) {
  return `<div class="b-head">${segBtn('eco', 'economy', T.segEco, STATE.cat)}${segBtn('factory', 'factory', T.fac, STATE.cat, lvDots(f.level, FACTORY.max))}<span class="b-fill"></span>${STATE.cat === 'factory' ? `<span class="b-lbl">${T.qty}</span>${qtyPicker(QTYS.includes(c.qty) ? c.qty : 1, { sizes: QTYS })}` : ''}</div>`;
}

/** A wide build card on the left, the facts of the building on the right. */
function buildCard(c, T, kind, facts) {
  const p = totalPrice({ kind: 'building', b: kind }, 1, { factory: null, eco: null });
  const eco0 = kind === 'eco'; // the economy building has no effect yet: visible but locked in the menu (the server action stays)
  const state = !c.dep || eco0 ? 'locked' : cardState(p, c.sup);
  const miss = Math.max(0, p.total - (c.sup ?? 0));
  const L = c.L;
  const name = kind === 'factory' ? L.factory : L.eco;
  const eco = kind === 'eco';
  let html = card({
    icon: kind === 'factory' ? 'factory' : 'economy', name: T.build, price: shortMoney(p.total, c.lang), short: T.short(shortMoney(miss, c.lang)), state, lock: eco0 ? T.later : '', lockSub: eco0 ? T.nofx : undefined,
    extra: eco ? T.nofx : '', both: eco,
    title: eco ? `${name} · ${T.ecoTip(money(p.total, c.lang))}` : `${name} · ${T.build}`, attrs: { 'data-a': { type: kind } },
  });
  if (eco) html = html.replace(/<span class="k-sub k-sub-x">|<span class="k-sub">/, (m) => m.replace('">', ' b-nofx">') + icon('warn', { size: 12 }));
  return `<div class="b-new">${html}<div class="b-facts">${facts}</div></div>`;
}

/** Effect text of each upgrade, computed from the rules (sim.js statsOf / AP), not typed in. */
function modEffects(T) {
  const b = statsOf('sol', 'ak');
  const pct = (x) => Math.round((x - 1) * 100);
  return {
    scope: T.fxScope(pct(statsOf('sol', 'ak+scope').r / b.r)),
    rapid: T.fxRapid(pct(b.cd / statsOf('sol', 'ak+rapid').cd)),
    ap: T.fxAp(Math.round(statsOf('sol', 'ak+ap').ap * 100), Math.round(AP.sol * 100)),
  };
}

function factoryBuilt(c, T, f) {
  const { L, lang, dep, sup } = c;
  const cap = FACTORY.capacity(f.level);
  const free = Math.max(0, cap - f.made);
  const qty = QTYS.includes(c.qty) ? c.qty : 1;
  const upMax = f.level >= FACTORY.max;
  const upMiss = Math.max(0, FACTORY.upgrade - (sup ?? 0));
  const grow = upMax
    ? `<span class="kchip k-max" title="${esc(L.factory)} ${T.max}">${icon('check', { size: 16 })}<b>${T.max}</b></span>`
    : `<button class="kchip b-grow${upMiss || !dep ? ' k-warn' : ' k-on'}" title="${esc(`${L.grow} · ${L.level} ${f.level + 1}`)}"${upMiss || !dep ? ' disabled' : ''}${attrs({ 'data-a': { type: 'factory' } })}>${icon('plus', { size: 16 })}<span>${T.growT(f.level + 1, FACTORY.capacity(f.level + 1))}</span><b>${upMiss ? T.short(shortMoney(upMiss, lang)) : shortMoney(FACTORY.upgrade, lang)}</b></button>`;
  const row2 = `<div class="b-row"><span class="b-cap" title="${esc(T.capT(free, cap))}"><span class="b-bar"><i style="width:${Math.round((free / cap) * 100)}%"></i></span><b>${free}/${cap}</b></span>` +
    `${stat('coin', `-${shortMoney(FACTORY.upkeep, lang)}/${T.per}`, 'b-bad', `${T.upkeep}: ${L.upkeep(shortMoney(FACTORY.upkeep, lang))}`)}<span class="b-fill"></span>${grow}</div>`;
  const fx = modEffects(T);
  const mods = Object.keys(MODS).map((m) => {
    const on = (c.mods || []).includes(m);
    return `<button class="kchip${on ? ' k-on' : ''}" title="${esc(`${L.mod[m][0]}: ${L.mod[m][1]}`)}" aria-pressed="${on}"${dep ? '' : ' disabled'} data-m="&quot;${m}&quot;">${icon(MODICON[m], { size: 16 })}<span class="b-mn">${T[m]}</span><b>+${shortMoney(MODS[m].c, lang)}</b><em class="b-fx">${fx[m]}</em></button>`;
  }).join('');
  const row3 = `<div class="b-row b-mods">${mods}</div>`;

  const kinds = Object.keys(WEAPONS);
  const pages = Math.ceil(kinds.length / PAGE_SIZE);
  const page = Math.min(STATE.page, pages - 1);
  const rows = kinds.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE).map((base) => {
    const w = kitOf(base, c.mods || []);
    const one = makeCost(w);
    const total = qty * one;
    const shopPrice = WEAPONS[base].c;
    const blockCap = qty > free;
    const miss = Math.max(0, total - (sup ?? 0));
    const off = !dep || blockCap || miss > 0;
    const cls = !dep || blockCap ? 'k-locked' : miss ? 'k-short' : 'k-affordable';
    const mid = `<span class="b-cmp" title="${esc(`${T.shop} ${money(shopPrice, lang)} / ${T.colHere} ${money(one, lang)}`)}"><s>${shortMoney(shopPrice, lang)}</s><b>${shortMoney(one, lang)}</b></span>`;
    const price = !dep || blockCap
      ? `<span class="b-price b-lockp">${icon('lock', { size: 14 })}${blockCap ? T.free(free) : ''}</span>`
      : miss ? `<span class="b-price b-missp">${T.short(shortMoney(miss, lang))}</span>`
        : `<span class="b-price"><b>${shortMoney(total, lang)}</b><em class="b-to">${T.toStock}</em></span>`;
    const modIcons = (kitOf(base, c.mods || []).split('+').slice(1)).map((m) => icon(MODICON[m], { size: 12 })).join('');
    return `<button class="b-weapon ${cls}" title="${esc(`${gunName(L, base)} x${qty}`)}"${off ? ' disabled' : ''}${attrs({ 'data-a': { type: 'produce', w, n: qty } })}>` +
      `<span class="b-wi">${icon(GUNICON[base] || 'ak47', { size: 22 })}</span><span class="b-wn">${esc(gunName(L, base))}${modIcons ? `<em>${modIcons}</em>` : ''}</span>${mid}` +
      `<span class="b-st" title="${esc(T.stock)}">${icon('storage', { size: 14 })}<b>${c.stock?.[w] || 0}</b></span>${price}</button>`;
  }).join('');
  const pager = pages > 1
    ? `<div class="b-row b-pager">${Array.from({ length: pages }, (_, i) => `<button class="kchip${i === page ? ' k-on' : ''}" data-cat="fac:wp${i}" title="${T.page} ${i + 1}/${pages}"><span>${i + 1}/${pages}</span></button>`).join('')}</div>`
    : '';
  const hdr = `<div class="b-whead"><span class="b-note" title="${esc(T.stockNote)}" style="grid-column:1/3">${esc(T.stockNoteS)}</span><span class="b-cmp"><span>${T.colShop}</span><span>${T.colHere}</span></span><span>${T.colStock}</span><span></span></div>`;
  return row2 + row3 + `<div class="b-weapons">${hdr}${rows}</div>${pager}`;
}

const money = (v, lang) => `${v.toLocaleString(lang === 'de' ? 'de' : 'en')} $`;

function factoryNew(c, T) {
  const lang = c.lang;
  const facts = stat('factory', T.weaponsRd(FACTORY.capacity(1))) + stat('coin', T.upkeepRd(shortMoney(FACTORY.upkeep, lang)), 'b-bad') +
    stat('sell', T.cheaper(gunName(c.L, 'ak'), shortMoney(WEAPONS.ak.make, lang), shortMoney(WEAPONS.ak.c, lang)), 'b-ok');
  return buildCard(c, T, 'factory', facts);
}

/** Workers: they pay money every round (moved here from SOLDATEN, menu plan U6); own quantity x1/x5/x10. */
function workerBlock(c, T) {
  const n = [1, 5, 10].includes(c.qty) ? c.qty : 1;
  const st = { base: c.base || [], field: c.field || [], stock: c.stock || {}, workers: c.workers || 0 };
  const p = totalPrice({ kind: 'worker' }, n, st);
  const state = !c.dep ? 'locked' : cardState(p, c.sup);
  const miss = affordability(p.total, c.sup).missing;
  const pb = workerPayback();
  const html = card({
    icon: 'worker', name: T.worker, price: shortMoney(p.total, c.lang), short: T.short(shortMoney(miss, c.lang)), extra: `+${shortMoney(WORKER.pay, c.lang)}/${T.rd}`, owned: `${c.workers || 0}/${WORKER.max}`, qty: n, state,
    lock: p.blocked === 'workerLimit' ? `${c.workers || 0}/${WORKER.max}` : '',
    stats: `<span class="p-pay" title="${esc(T.workerPays(pb))}">${icon('repeat', { size: 12 })}<b>${pb} ${T.rd}</b></span>`,
    title: `${T.worker} · ${T.workerPays(pb)} · ${money(p.total, c.lang)}`, attrs: { 'data-a': { type: 'hire', n } },
  });
  return `<div class="b-sec"><span>${esc(T.sec1)}</span><span class="b-fill"></span>${qtyPicker(n, { sizes: [1, 5, 10] })}</div><div class="b-wk">${html}</div>`;
}

function ecoTree(c, T) {
  const L = c.L, ico = ['coin', 'factory', 'flag'];
  const cols = L.trees.map(([title, skills], i) => `<div class="b-col"><div class="b-ct">${icon(ico[i] || 'star', { size: 16 })}<span>${esc(title)}</span></div>` +
    skills.map((s, k) => { const [name, note] = s.split('|'); return `<div class="b-sk" title="${esc(`${name}: ${note} (${T.noEffect})`)}"><span>${esc(name)}</span><b>${['I', 'II', 'III'][k]}</b></div>`; }).join('') + '</div>').join('');
  return `<div class="b-eco">${cols}</div>`;
}

/** Overview (menu repair K5): workers on top, below side by side the factory and the economy building. */
function overview(c, T, f) {
  const fac = f
    ? `<button class="b-seg b-open" data-cat="fac:factory">${icon('factory', { size: 16 })}<span>${esc(T.openFac)}</span>${lvDots(f.level, FACTORY.max)}</button>`
    : factoryNew(c, T);
  const eco = c.eco ? ecoTree(c, T) : buildCard(c, T, 'eco', stat('economy', T.ecoNone));
  return `${workerBlock(c, T)}<div class="b-two"><div class="b-half"><div class="b-sec"><span>${esc(T.sec2)}</span></div>${fac}</div><div class="b-half"><div class="b-sec"><span>${esc(T.sec3)}</span></div>${eco}</div></div>`;
}

export function buildTab(c) {
  const T = tx(c.lang);
  const f = c.factory || null;
  const showFactory = !!f && STATE.cat === 'factory';
  const body = showFactory ? factoryBuilt(c, T, f) : overview(c, T, f);
  return `<div class="tab-build">${f ? head(c, T, f) : ''}${body}</div>`;
}
