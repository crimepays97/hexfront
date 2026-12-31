// research-detail.js - the detail view of one research (Bene 23.12.2026, V662): a click on a research card fills the whole column (the category) with it: what it does,
// the model of the unit it changes, the values before and after, the price and, in a match, the button to research. Pure HTML-string functions; research-view.js places them.
import { cardStats } from './card-tip.js';
import { kmh, metres } from './metres.js';
import { UNIT_CARDS, cardName, unitPrice, unitChips, unitScrap } from './rt-cards.js';
import { statIcon } from './stat-icons.js';
import { bonusHtml, whOf } from './research-tree.js';

/** What each research changes, the first one is shown first: card keys (unit or emplacement) or 'b:<building>'. A new research needs a line (test/research-detail.test.ts). */
export const RESEARCH_SHOWS = {
  // Terra Firma
  fabrik: ['b:chip'], liefer: ['jav', 'mini', 'kol', 'dro', 'spw', 'dar', 'mas', 'bmb'], lazarett: ['med'], sanis: ['ak', 'gl', 'snp', 'jav'], combat: ['ak'], javblock: ['jav'], stahl: ['mas', 'kol'], luftkampf: ['mini', 'dro'],
  // La Familia
  schmier: ['b:hq'], erpresserring: ['erp'], konto: ['b:hq'], fracht: ['smu'], pax: ['uzi', 'smu', 'erp', 'bik', 'sic', 'fco', 'bos', 'nar', 'apc', 'shm', 'hal'], killer: ['nar'], diy: ['uzi'], westen: ['uzi', 'smu', 'erp', 'bik'], kuh: ['nar', 'bik'], junta: ['apc', 'shm', 'hal', 'mor'],
  // Krasny Vektor
  opec: ['b:oil'], gazprom: ['b:oil'], napalm: ['flame', 'lob'], thermo: ['lob'], wehr: ['rek'], speznas: ['eli', 'snk'], warhead: ['vol'], walze: ['zar', 'btr', 'lob', 'bab'],
  // Nunca Voltar
  recycling: ['gue', 'rsn', 'mol', 'rkt'], koenige: ['pkr', 'plz', 'dhe', 'tec'], recruit: ['gue', 'rsn', 'gur', 'grb', 'mol', 'rkt', 'tec', 'pkr', 'dhe', 'plz'], kav: ['gur'], volk: ['gue', 'mol', 'rkt', 'rsn'], stuetz: ['tun', 'grb'], spreng: ['tec', 'pkr', 'plz'], schule: ['rsn'], drill: ['gue'],
};

const BUILDING = { hq: ['Hauptgebäude', 'Head quarters'], oil: ['Bohrturm', 'Oil derrick'], chip: ['Chipfabrik', 'Chip factory'] };
const PER_FACTION = new Set(['mor', 'mg', 'pak', 'flak', 'camp']); // their card picture is one per faction
const T = {
  de: { now: 'sofort', back: 'Zurück zur Übersicht', go: 'Erforschen', done: 'erforscht', runs: 'wird erforscht, noch', sec: 's', time: 'Forschungszeit', needs: 'Voraussetzung', opens: 'Schaltet frei', locks: 'Sperrt für immer', price: 'Preis' },
  en: { now: 'instant', back: 'Back to the overview', go: 'Research', done: 'researched', runs: 'being researched,', sec: 's', time: 'Research time', needs: 'Requires', opens: 'Unlocks', locks: 'Locks for good', price: 'Price' },
};
const STAT = { hp: ['Leben', 'Health'], dmg: ['Schaden', 'Damage'], range: ['Reichweite', 'Range'], speed: ['Tempo', 'Speed'], rate: ['Schüsse je Sekunde', 'Shots per second'], armorVal: ['Panzerung', 'Armor'] };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/** Name and small picture of an entry of RESEARCH_SHOWS. */
export function shownEntry(e, faction, lang) {
  const b = e.startsWith('b:') ? e.slice(2) : null;
  if (b) return { key: e, building: true, name: BUILDING[b][lang === 'de' ? 0 : 1], pic: `/img/card/${b}-${faction}.webp` };
  return { key: e, building: false, name: cardName(e, lang), pic: `/img/card/${e}${PER_FACTION.has(e) ? `-${faction}` : ''}.webp` };
}

/** What the research changes on the unit `u`, from the values of the game: [symbol or null, name, before, after]. Effects without a number here are in the text. */
export function changedValues(k, u, faction, research, lang) {
  const keys = [k].flat(), set = (v) => Object.fromEntries(keys.map((x) => [x, v])), l = lang === 'de' ? 0 : 1, without = { ...research, ...set(false) }, withIt = { ...research, ...set(true) }; // several keys: a package
  const a = cardStats(u, without, faction), b = cardStats(u, withIt, faction), out = [], num = (n) => n.toLocaleString(l ? 'en-US' : 'de-DE');
  if (!a || !b) return out;
  const val = (key, n) => (key === 'range' ? metres(n, lang) : key === 'speed' ? kmh(n, lang) : num(n)), push = (key, x, y) => { if (x !== y) out.push([key, STAT[key][l], val(key, x), val(key, y)]); };
  for (const key of ['hp', 'dmg', 'range', 'speed']) if (a[key] && b[key]) push(key, key === 'speed' ? a[key] : Math.round(a[key]), key === 'speed' ? b[key] : Math.round(b[key]));
  push('armorVal', a.armorVal ?? 0, b.armorVal ?? 0); // may start at 0
  if (a.dmg && a.cd && b.cd) push('rate', Math.round(10 / a.cd) / 10, Math.round(10 / b.cd) / 10);
  if (UNIT_CARDS.includes(u)) for (const [nm, price, unit] of [[T[lang === 'de' ? 'de' : 'en'].price, unitPrice, ' $'], ['Chips', unitChips, ''], [l ? 'Scrap' : 'Schrott', unitScrap, '']]) {
    const x = price(u, faction, without), y = price(u, faction, withIt);
    if (x !== y) out.push([null, nm, num(x) + unit, num(y) + unit]);
  }
  return out;
}

/** The view. o: { st, note, needs: [[met, name]], opens: [names], locks: name|'', cost: '350.000 $', secs, left (ticks), branch, tier, cls, style } */
export function detailHtml(nd, ctx, o) {
  const lang = ctx.lang === 'de' ? 'de' : 'en', t = T[lang], l = lang === 'de' ? 0 : 1, keys = o.keys ?? [nd.k], shows = [...new Set(keys.flatMap((k) => RESEARCH_SHOWS[k] ?? []))].map((e) => shownEntry(e, ctx.faction, lang));
  const sel = shows.find((s) => s.key === ctx.unit) ?? shows[0];
  const rows = sel && !sel.building ? changedValues(keys, sel.key, ctx.faction, ctx.research ?? {}, lang) : [];
  const show = !sel ? '' : `<div class="rv-show">${sel.building ? `<div class="rv-bimg" style="background-image:url(${sel.pic})"></div>` : `<div class="rv-model" data-keep="1" data-model="${sel.key}" data-fac="${ctx.faction}"></div>`}<strong>${esc(sel.name)}</strong>` +
    (shows.length > 1 ? `<div class="rv-units">${shows.map((s) => `<button type="button" data-act="unit:${s.key}" aria-pressed="${s === sel}" title="${esc(s.name)}" aria-label="${esc(s.name)}" style="background-image:url(${s.pic})"></button>`).join('')}</div>` : '') + `</div>`;
  const list = (title, items) => (items.length ? `<div class="rv-fact"><dt>${title}</dt><dd>${items.join('')}</dd></div>` : '');
  const foot = o.st === 'done' ? `<i class="rv-dcost">✓ ${t.done}</i>` : o.st === 'busy' ? `<i class="rv-dcost">${t.runs} ${Math.ceil(o.left / 60)} ${t.sec}</i><u style="width:${Math.round(100 * (1 - o.left / (o.secs * 60)))}%"></u>`
    : `<i class="rv-dcost">${o.cost}</i>${ctx.live ? `<button type="button" class="rv-buy" data-act="res:${nd.k}"${o.st === 'ready' ? '' : ' disabled'}>${t.go}</button>${o.note ? `<small>${esc(o.note)}</small>` : ''}` : ''}`;
  return `<div class="rv-detail rv-d-${o.st}${o.cls ?? ''}"${o.style ? ` style="${o.style}"` : ''} data-d="${nd.k}" lang="${lang}"><div class="rv-di">` +
    `<div class="rv-dh"><span><small>${esc(o.tier)}${o.branch ? ` · ${esc(o.branch)}` : ''}</small><b>${esc(nd.nm[l])}</b></span><button type="button" class="rv-back" data-act="open:" title="${t.back}" aria-label="${t.back}">×</button></div>` +
    `<div class="rv-ds">${show}<div class="rv-info"><div class="rv-dwhat">${bonusHtml(whOf(nd, l, ctx.research?.spot))}</div>` +
    (rows.length ? `<div class="rv-cmp">${rows.map(([key, name, a, b]) => `<span>${key ? statIcon(key, 14) : '<i></i>'}<em>${name}</em><b>${a} → ${b}</b></span>`).join('')}</div>` : '') +
    `<dl>${list(t.time, ctx.instant ? [`<span>${t.now}</span>`] : [`<span>${o.secs} ${t.sec}</span>`])}${list(t.needs, o.needs.map(([met, name]) => `<span${met ? ' class="ok"' : ''}>${ctx.live ? (met ? '✓ ' : '○ ') : ''}${esc(name)}</span>`))}${list(t.opens, o.opens.map((n) => `<span>${esc(n)}</span>`))}${list(t.locks, o.locks ? [`<span class="no">${esc(o.locks)}</span>`] : [])}</dl></div></div>` +
    `<div class="rv-df">${foot}</div></div></div>`;
}

/** Puts the turning model into the view under `root` (after the HTML is in the page), or stops it when no unit is shown. model: a card-model.js instance. */
export function mountModel(root, model) {
  const at = root.querySelector('.rv-model');
  if (!at) { model.hide(); return; }
  const want = `${at.dataset.model}|${at.dataset.fac}`;
  if (model.canvas.dataset.rv === want && at.firstChild === model.canvas) return;
  model.canvas.dataset.rv = want;
  if (model.show(at.dataset.model, at.dataset.fac)) at.replaceChildren(model.canvas);
}
