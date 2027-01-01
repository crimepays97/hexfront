// tug-info.js - the info window (on a PC the strip on top of the bar) of "Tauziehen" instead of the text bubbles of the browser. An element carries its words in data-tip ("name · line · line");
// any `title` set inside the mode (also by files that know nothing of this) is moved there and to aria-label, so the browser never shows its own bubble.
import { TUG, TUG_TIER } from './tug-cards.js';
import { TUG_ROLE, roleStats, tugStats } from './tug-stats.js';
import { statsOf, WEAPONS } from './sim.js';
import { REKGUN } from './rek.js';

/** "6 Dein Moment" (new rules): what the two buttons show right now. `meter` is the fill of the assault bar, during the assault what is left of it. */
export function momentView(b, team) {
  const h = b.tug.hold[team], left = b.tug.rush[team] - b.tick;
  return { on: h.on, stored: h.stored, full: left <= 0 && b.tug.meter[team] >= 1, meter: left > 0 ? left / TUG.v2.rush.ticks : b.tug.meter[team], rushLeft: left > 0 ? Math.ceil(left / 60) : 0 };
}
/** The words of the two buttons on the strip: name first, then what it does, the numbers from the rules. */
export function momentTips(lang) {
  const max = TUG.v2.hold.max, secs = TUG.v2.rush.ticks / 60, factor = TUG.v2.rush.factor.toLocaleString(lang);
  return lang === 'de' ? {
    hold: ['Aufsparen', `Deine nächste Lieferung bleibt daheim und wartet, höchstens ${max}. Nochmal klicken: alle ziehen auf einmal los. Sind ${max} gespart, geht mit der nächsten alles von selbst raus.`],
    rush: ['Sturm', `Die Leiste füllt sich, wenn deine Seite Gegner besiegt. Voll? Dann laufen und schießen deine Truppen ${secs} s lang ${factor}-mal so schnell. Jeder weitere Sturm braucht mehr Kämpfe.`],
  } : {
    hold: ['Save up', `Your next delivery stays home and waits, ${max} at most. Click again and all set off at once. With ${max} saved, the next delivery sends everything by itself.`],
    rush: ['Assault', `The bar fills as your side beats enemies. Full? Then your troops walk and shoot ${factor} times as fast for ${secs} s. Every further assault needs more fighting.`],
  };
}

/** Gives a node its words for the window; `label` replaces what a screen reader says (default: the same words). */
export function setTip(node, text, label = text) {
  if (node.dataset.tip !== text) node.dataset.tip = text;
  if (node.getAttribute('aria-label') !== label) node.setAttribute('aria-label', label);
}

const statCache = new Map();
/** Health, damage per second and range of a card (the numbers of the hint of the card, tug-labels.js cardTip). */
export function cardNumbers(key, v2) {
  const id = `${key}:${v2}`;
  if (!statCache.has(id)) {
    const base = key === 'rek' ? REKGUN : tugStats(statsOf(WEAPONS[key] ? 'sol' : key, WEAPONS[key] ? key : undefined), key);
    const d = v2 && TUG_ROLE[key] ? roleStats(base, key) : base;
    statCache.set(id, { hp: d.hp || 0, dmg: !d.blade && d.d && d.cd ? d.d / d.cd : 0, range: !d.blade && !d.boom ? d.r || 0 : 0 });
  }
  return statCache.get(id);
}
const rankCache = new Map();
/** 1..5 bars: where the card stands among all cards of the mode; 0 when it has no such number. */
export function barsOf(key, stat, v2) {
  const v = cardNumbers(key, v2)[stat]; if (!v) return 0;
  const id = `${stat}:${v2}`;
  if (!rankCache.has(id)) rankCache.set(id, [...new Set(Object.keys(TUG_TIER).map((k) => cardNumbers(k, v2)[stat]).filter(Boolean))].sort((a, b) => a - b));
  const all = rankCache.get(id);
  return 1 + Math.floor((all.indexOf(v) * 5) / all.length);
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ----- the parts of the window: pictures and symbols instead of sentences (heading, at most one short line, then chips, bars and small pictures) -----
const svg = (body, cls = '', box = '0 0 16 16') => `<svg class="tg-ic${cls ? ` ${cls}` : ''}" viewBox="${box}" aria-hidden="true">${body}</svg>`;
export const ICONS = {
  hp: svg('<path d="M8 14S1.5 10 1.5 5.5A3.3 3.3 0 018 3.8a3.3 3.3 0 016.5 1.7C14.5 10 8 14 8 14z"/>', 'tg-ic-hp'),
  dmg: svg('<path d="M8 0l2 4.5L15 4l-3 4 3 4-5-.5L8 16l-2-4.5L1 12l3-4-3-4 5 .5z"/>', 'tg-ic-dmg'),
  range: svg('<circle cx="8" cy="8" r="4.5"/><path d="M8 0v5M8 11v5M0 8h5M11 8h5"/>', 'tg-ic-range'),
  rate: svg('<path d="M2 5a2 3 0 014 0v10H2zM10 5a2 3 0 014 0v10h-4z"/>'),
  speed: svg('<path d="M1 2l7 6-7 6zM8 2l7 6-7 6z"/>'),
  clock: svg('<circle cx="8" cy="9" r="6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M7 5h2v5H7zM6 0h4v2H6z"/>'),
  lock: svg('<path d="M4 7V5a4 4 0 018 0v2h1v8H3V7zm2 0h4V5a2 2 0 00-4 0z"/>'),
  arrow: svg('<path d="M1 6h8V2l7 6-7 6v-4H1z"/>'),
  up: svg('<path d="M8 2l7 11H1z"/>'),
  men: svg('<circle cx="8" cy="4" r="3"/><path d="M2 15a6 6 0 0112 0z"/>'),
  again: svg('<path d="M8 2a6 6 0 106 6h-2.2A3.8 3.8 0 118 4.2V7l5-3.5L8 0z"/>'),
  swords: svg('<path d="M3 2l5 1 12 13-3 3L5 7zM21 2l-5 1L4 16l3 3L19 7zM3 18l3 3-2 2-3-3zM21 18l-3 3 2 2 3-3z"/>', 'tg-ic-big', '0 0 24 24'),
};
export const chip = (html, cls = '', label = '') => `<span class="tg-chip${cls ? ` ${cls}` : ''}"${label ? ` role="img" aria-label="${esc(label)}"` : ''}>${html}</span>`;
export const pips = (on, n, label = '') => `<span class="tg-pips"${label ? ` role="img" aria-label="${esc(label)}"` : ''}>${Array.from({ length: n }, (_, i) => `<b${i < on ? ' class="on"' : ''}></b>`).join('')}</span>`;
export const mini = (art, label) => `<span class="tg-mini" role="img" aria-label="${esc(label)}">${art}</span>`;
/** Health, damage per second and range as symbol, bars (1..5) and number; rows without a number are left out. */
export const statBars = (rows) => `<dl class="tg-gstats">${rows.filter((r) => r.on).map((r) => `<dt aria-label="${esc(r.label)}">${ICONS[r.stat]}</dt><dd>${[1, 2, 3, 4, 5].map((i) => `<i${i <= r.on ? ' class="on"' : ''}></i>`).join('')}<small>${esc(r.value)}</small></dd>`).join('')}</dl>`;
/** The window: picture, heading with at most one short line (`warn`: why it cannot be done), symbols, then the price. */
export function infoWin({ pic = '', title, tag = '', line = '', warn = false, vis = '', price = '', poor = false }) {
  return `${pic}<div class="tg-gwho"><h4>${tag ? `<u>${esc(tag)}</u>` : ''}${esc(title)}</h4>${line ? `<small${warn ? ' class="tg-iwhy"' : ''}>${line}</small>` : ''}</div>`
    + `<div class="tg-gvis">${vis}</div>${price === '' ? '' : `<em class="tg-iprice${poor ? ' tg-poor' : ''}">${price}</em>`}`;
}
const UNIT_WORDS = {
  de: { cancel: 'Abbestellen', max: (n) => `Höchstens ${n} auf dem Feld`, maxShort: 'max.', men: (n) => `${n} Mann je Karte`, strong: 'stark<br>gegen', strongLabel: 'Stark gegen', up: 'Stärker', maxed: 'max', running: 'gilt auch für laufende', key: 'Taste', less: 'weniger', more: 'mehr', tier: 'Stufe' },
  en: { cancel: 'Cancel', max: (n) => `At most ${n} on the field`, maxShort: 'max', men: (n) => `${n} men per card`, strong: 'strong<br>against', strongLabel: 'Strong against', up: 'Stronger', maxed: 'max', running: 'also for those already walking', key: 'Key', less: 'less', more: 'more', tier: 'Tier' },
};
/** The window of a unit card. o: art (pictures), title, line, warn, stats (rows), strong [{art,label}], gear [{icon,plus,label,svg}], lv, maxLv, boost, upPrice,
 *  max (at most so many alive), men, tier (roman), key, price, poor, queued. The cancel button carries data-less: the click and the held button work as on the tile. */
export function unitWindow(key, o, lang) {
  const w = UNIT_WORDS[lang === 'de' ? 'de' : 'en'];
  const strong = o.strong?.length ? `<div class="tg-grp" role="group" aria-label="${w.strongLabel}"><span class="tg-lbl">${w.strong}</span>${o.strong.map((x) => mini(x.art, x.label)).join('')}</div>` : '';
  const gear = o.gear?.length ? `<div class="tg-grp tg-gears">${o.gear.map((g) => chip(`${g.svg}${g.plus ? '+' : '−'}`, g.plus ? 'tg-good' : 'tg-bad', `${g.plus ? w.more : w.less}: ${g.label}`)).join('')}</div>` : '';
  const up = o.upPrice === undefined ? '' : o.upPrice === null
    ? chip(`${ICONS.up}${w.maxed}`, 'tg-good', `${w.up}: ${w.maxed}`)
    : chip(`${ICONS.up}+${o.boost}&nbsp;% ${ICONS.hp}${ICONS.dmg}${ICONS.again} <b class="tg-upprice">${o.upPrice} $</b>`, 'tg-good tg-upchip', `${w.up}: +${o.boost} %, ${w.running}, ${o.upPrice} $`);
  const extra = (o.max ? chip(`${ICONS.men}${w.maxShort} ${o.max}`, 'tg-max', w.max(o.max)) : '') + (o.men ? chip(`${ICONS.men}×${o.men}`, 'tg-men', w.men(o.men)) : '');
  const where = (o.tier ? chip(o.tier, 'tg-tierchip', `${w.tier} ${o.tier}`) : '') + (o.key ? chip(`<i>${w.key} </i>${esc(o.key)}`, 'tg-keychip', `${w.key} ${o.key}`) : '');
  const cancel = o.queued ? `<button type="button" class="tg-cancel" data-less="${key}" aria-label="${w.cancel}: ${esc(o.title)}">− ${w.cancel}<b>×${o.queued}</b></button>` : '';
  return infoWin({ pic: o.art, title: o.title, line: o.line, warn: o.warn, vis: statBars(o.stats) + strong + gear + up + extra + `<div class="tg-grp tg-end-grp">${where}${cancel}</div>`, price: `${o.price} $`, poor: o.poor });
}
const ROOTS = '#tug,#tools,#radio';
const WATCH = ['tools', 'radio', 'optwin']; // outside the mode; the options window draws its own hint (tug.css)

/** The window inside `el`. describe(node) may return the markup of a rich window (cards); else data-tip is shown. */
export function createInfo(el, describe, host = el, pinned = null, drawn = null) { // drawn(box): after new markup is in the window
  const box = document.createElement('div'); box.className = 'tg-info'; box.hidden = true; box.setAttribute('role', 'tooltip');
  (matchMedia('(min-width:900px) and (orientation:landscape)').matches ? host : el).append(box); // on a PC: the strip on top of the bar
  const moved = new Map(); // node outside the mode -> its title, given back at the end
  const strip = (node) => {
    const text = node.getAttribute?.('title'); if (text === null || text === undefined) return;
    node.removeAttribute('title');
    if (!node.closest('#tug') && !moved.has(node)) moved.set(node, text);
    if (!text) return;
    if (!node.hasAttribute('aria-label') || node.dataset.tipAria === '1') { node.setAttribute('aria-label', text); node.dataset.tipAria = '1'; }
    node.dataset.tip = text;
  };
  const sweep = (root) => { strip(root); root.querySelectorAll?.('[title]').forEach(strip); };
  const watch = new MutationObserver((list) => {
    for (const m of list) if (m.type === 'attributes') strip(m.target); else m.addedNodes.forEach((n) => { if (n.nodeType === 1) sweep(n); });
  });
  for (const root of [el, ...WATCH.map((id) => document.getElementById(id))]) {
    if (!root || (root !== el && root.closest('#tug'))) continue;
    sweep(root); watch.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['title'] });
  }

  let node = null, html = '', timer = 0, hover = false; // pinned(): markup that stands while the pointer is on nothing (an enemy clicked on the field)
  let last = null;
  // on a PC the window never leaves: with the pointer on nothing it shows the last card (or tile of the bar) looked at, at first the first card
  const stays = () => matchMedia('(min-width:900px) and (orientation:landscape)').matches;
  const usable = (n) => !!n && n.isConnected && !n.closest('[hidden]') && !!n.dataset.tip;
  const rest = () => (usable(last) ? last : [...el.querySelectorAll('[data-buy]'), ...el.querySelectorAll('.tg-bottom button[data-tip]')].find(usable) ?? null);
  const off = () => {
    clearTimeout(timer); clearTimeout(wait); hover = false; node = stays() ? rest() : null;
    if (node) return paint();
    box.hidden = true; el.classList.remove('tg-informed');
  };
  function paint() {
    const held = hover ? null : pinned?.();
    box.classList.toggle('tg-enemy', !!held);
    if (held) { if (held !== html) { html = held; box.innerHTML = held; drawn?.(box); } box.hidden = false; el.classList.add('tg-informed'); return; }
    if (!node && stays()) node = rest();
    if (!node) return;
    if (!node.isConnected || node.closest('[hidden]')) { if (node === last) last = null; return off(); }
    let next = describe?.(node);
    if (!next) {
      const [head, ...lines] = (node.dataset.tip ?? '').split(' · ');
      if (!head) return off();
      next = `<h4>${esc(head)}</h4>${lines.map((x) => `<p>${esc(x)}</p>`).join('')}`;
    }
    if (next !== html) { html = next; box.innerHTML = next; drawn?.(box); }
    box.hidden = false; el.classList.add('tg-informed');
  }
  // on a PC the window holds buttons (cancel an order): the pointer on its way to them crosses other tiles, so another tile of the bar takes the window over only once the pointer rests on it
  let wait = 0, waiting = null;
  const calm = () => { clearTimeout(wait); waiting = null; };
  const show = (n) => { calm(); clearTimeout(timer); hover = true; node = n; if (n.closest('.tg-bottom') && !n.classList.contains('tg-less')) last = n; paint(); };
  const rests = (n) => { clearTimeout(wait); waiting = n; wait = setTimeout(() => { if (n.isConnected) show(n); }, 160); };
  const hideSoon = (ms) => { clearTimeout(timer); timer = setTimeout(off, ms); };
  const find = (e) => { const n = e.target.closest?.('[data-tip]'); return n && n.closest(ROOTS) ? n : null; };
  const over = (e) => {
    if (e.pointerType === 'touch') return;
    const n = find(e); if (!n) { if (box.contains(e.target)) { calm(); clearTimeout(timer); } return; }
    if (n !== node && node && usable(node) && stays() && n.closest('.tg-bottom')) { clearTimeout(timer); rests(n); } else show(n);
  };
  const move = (e) => { if (waiting?.contains(e.target)) rests(waiting); };
  const out = (e) => { if (e.pointerType === 'touch') return; const n = find(e); if (n && n === waiting && !n.contains(e.relatedTarget)) calm(); if (n && n === node && !n.contains(e.relatedTarget)) hideSoon(120); };
  const focus = (e) => { const n = find(e); if (n && n.matches(':focus-visible')) show(n); };
  const down = (e) => { // mouse: a pressed tile is shown at once. Fingers: tap or hold shows it, it goes by itself; a tap elsewhere closes it
    if (e.pointerType !== 'touch') { const n = find(e); if (n) show(n); return; }
    const n = find(e); if (n) { show(n); hideSoon(6000); } else if (!box.contains(e.target)) off();
  };
  const up = (e) => { if (e.pointerType === 'touch' && node) hideSoon(3500); };
  const events = [['pointerover', over], ['pointermove', move], ['pointerout', out], ['focusin', focus], ['pointerdown', down], ['pointerup', up]];
  for (const [n, f] of events) document.addEventListener(n, f, true);

  return {
    frame: paint,
    hide: off,
    dispose() {
      clearTimeout(timer); clearTimeout(wait); node = null; watch.disconnect(); box.remove();
      for (const [n, f] of events) document.removeEventListener(n, f, true);
      for (const [n, text] of moved) if (!n.hasAttribute('title')) n.setAttribute('title', text);
    },
  };
}
