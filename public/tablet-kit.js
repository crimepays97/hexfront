// tablet-kit.js - Bausteine der Kaufkarte (Konzept 3.3), reine HTML-String-Funktionen im Stil von base.js (Strings, kein DOM, keine Seiteneffekte).
// Preise und Zaehler kommen fertig formatiert herein (price.js rechnet, base.js money() formatiert); Texte kommen aus den TEXT-Tabellen der Aufrufer.
import { icon } from './tablet-icons.js';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
/** Attributes as in base.js btn(): objects become JSON in single quotes (data-a='{"type":"recruit","n":1}'), strings stay strings. */
export const attrs = (o = {}) =>
  Object.entries(o).map(([k, v]) => (v && typeof v === 'object' ? ` ${k}='${JSON.stringify(v).replace(/&/g, '&amp;').replace(/'/g, '&#39;')}'` : ` ${k}="${esc(v)}"`)).join('');

export const CARD_STATES = ['affordable', 'short', 'locked', 'selected', 'max'];
/** Cards in these states cannot be clicked. */
const OFF = new Set(['short', 'locked', 'max']);

/**
 * Value bars: 5 segments each for damage / HP / range / speed on a common scale.
 * segs = { dmg, hp, range, speed } from price.js statSegments (speed null = stands still).
 * opts = { labels: { dmg, hp, range, speed }, fixed: 'fest', only: ['dmg','hp'] (compact one-row variant for tight cards) }
 */
export function bars(segs, opts = {}) {
  const lb = opts.labels || {};
  const only = opts.only || ['dmg', 'hp', 'range', 'speed'];
  const cells = [['dmg', 'damage'], ['hp', 'heart'], ['range', 'range'], ['speed', 'speed']].filter(([k]) => only.includes(k)).map(([k, ic]) => {
    const v = segs[k];
    const title = lb[k] ? ` title="${esc(lb[k])}${v == null ? '' : ` ${v}/5`}"` : '';
    const body = v == null
      ? `<em class="k-fix">${esc(opts.fixed || '=')}</em>`
      : Array.from({ length: 5 }, (_, i) => `<i${i < v ? ' class="on"' : ''}></i>`).join('');
    return `<span class="k-bar k-${k}"${title}>${icon(ic, { size: 12 })}<b>${body}</b></span>`;
  });
  return `<span class="k-stats">${cells.join('')}</span>`;
}

/** Real numbers instead of a scale: f from statFacts(). Order dmg, hp, range, speed; speed null = "fixed". */
export function facts(f, opts = {}) {
  const lb = opts.labels || {};
  const dec = (n) => String(n).replace('.', opts.lang === 'en' ? '.' : ',');
  const ic = { dmg: 'damage', hp: 'heart', range: 'range', speed: 'speed' };
  const cells = ['dmg', 'hp', 'range', 'speed'].filter((k) => k in f).map((k) => {
    const v = f[k];
    const per = k === 'dmg' && f.rate ? ` ${dec(f.rate)}/s` : '';
    const title = lb[k] ? ` title="${esc(lb[k])}${v == null ? '' : ` ${v}${per ? ` ×${per.trim()}` : ''}`}"` : '';
    const body = v == null ? `<em class="k-fix">${esc(opts.fixed || '=')}</em>` : `<b class="n">${v}</b>`;
    return `<span class="k-bar k-${k}"${title}>${icon(ic[k], { size: 12 })}${body}</span>`;
  });
  return `<span class="k-stats">${cells.join('')}</span>`;
}

/**
 * The buy card. One click = one purchase, so `price` is the total that is booked.
 * { icon, name, price, short, extra, owned, stats, state, qty, attrs, title, lock }
 *   icon   icon name for tablet-icons (string) or ready HTML (starts with '<')
 *   name   short name (never wraps)
 *   price  formatted total, e.g. '60.000' (the card adds the coin)
 *   short  text for state 'short', e.g. 'fehlt 12.000'
 *   extra  extra line, e.g. '+2 Soldaten' or 'Waffe nötig'
 *   both   true: in state 'short' the extra line stays and the shortfall comes as a second line (TECHNIK)
 *   owned  count in yard/stock/parking (null = none shown)
 *   stats  HTML from bars()
 *   state  affordable | short | locked | selected | max
 *   lock   text beside the lock icon for state 'locked' (e.g. '60/60')
 *   lockSub  small line under it for state 'locked' (e.g. '3 Rekr. fehlen'; the long text goes into the title)
 *   qty    quantity picked, shown as 'x5' before the name when > 1
 *   attrs  extra attributes, e.g. { 'data-a': { type: 'recruit', n: 5 }, 'data-kit': 'soldier' }
 */
export function card(o) {
  const state = CARD_STATES.includes(o.state) ? o.state : 'affordable';
  const ico = String(o.icon || '').startsWith('<') ? o.icon : icon(o.icon || 'soldier', { size: 22 });
  // o.both: in state 'short' show the extra line AND the shortfall (two lines), e.g. 'Rekrut-Hinweis' and 'fehlt 210.000'
  const sub = state === 'short' ? o.short : state === 'locked' ? (o.lockSub ?? '') : o.extra;
  const subExtra = state === 'short' && o.both && o.extra ? `<span class="k-sub k-sub-x">${esc(o.extra)}</span>` : '';
  const own = o.owned != null && o.owned !== '' ? `<span class="k-own">${esc(o.owned)}</span>` : '';
  const price = state === 'max'
    ? `<span class="k-price k-maxp">${icon('check', { size: 14 })}${esc(o.price ?? 'MAX')}</span>`
    : state === 'locked'
      ? `<span class="k-price k-lockp">${icon('lock', { size: 14 })}${esc(o.lock ?? '')}</span>`
      : `<span class="k-price"><b>${esc(o.price)}</b>${icon('coin', { size: 14 })}</span>`;
  const q = o.qty > 1 ? `<small class="k-q">x${o.qty}</small>` : '';
  const title = o.title ?? o.name;
  return `<button class="kcard k-${state}" title="${esc(title)}"${state === 'selected' ? ' aria-pressed="true"' : ''}${OFF.has(state) ? ' disabled' : ''}${attrs(o.attrs)}>` +
    `<span class="k-top"><span class="k-img">${ico}</span>${q}${own}</span>` +
    `<span class="k-name">${esc(o.name)}</span>` + price +
    subExtra + (sub ? `<span class="k-sub${state === 'locked' ? ' k-sub-lock' : ''}">${esc(sub)}</span>` : '') +
    (o.stats || '') + `</button>`;
}

/** Quantity picker (x1 x5 x10; for the factory pass sizes [1,5,10,30]). Hook: data-qty. */
export function qtyPicker(selected = 1, o = {}) {
  const sizes = o.sizes || [1, 5, 10];
  return `<span class="k-qty" role="group">${o.label ? `<span class="k-lbl">${esc(o.label)}</span>` : ''}` +
    sizes.map((n) => `<button class="kq${n === selected ? ' on' : ''}" data-qty="${n}" aria-pressed="${n === selected}">x${n}</button>`).join('') + `</span>`;
}

/**
 * Small chip for yard/stock/parking rows and command chips.
 * { icon, label, value, state ('on' | 'warn' | 'off'), attrs, title, action: { icon, title, attrs } } - `action` is a second small button (e.g. minus/sell).
 */
export function chip(o) {
  const st = o.state ? ` k-${o.state}` : '';
  const ico = o.icon ? icon(o.icon, { size: 16 }) : '';
  const main = `<button class="kchip${st}" title="${esc(o.title ?? o.label ?? '')}"${o.state === 'off' ? ' disabled' : ''}${attrs(o.attrs)}>${ico}` +
    `${o.label ? `<span>${esc(o.label)}</span>` : ''}${o.value != null && o.value !== '' ? `<b>${esc(o.value)}</b>` : ''}</button>`;
  if (!o.action) return main;
  const a = o.action;
  return `<span class="kchip-pair">${main}<button class="kchip k-mini${a.state ? ` k-${a.state}` : ''}" title="${esc(a.title ?? '')}"${a.state === 'off' ? ' disabled' : ''}${attrs(a.attrs)}>${icon(a.icon || 'minus', { size: 16 })}${a.label ? `<span>${esc(a.label)}</span>` : ''}</button></span>`;
}

/** Section head: label left, optional right-aligned text (e.g. a counter). */
export function sectionHead(label, right = '') {
  return `<div class="k-head"><span>${esc(label)}</span>${right ? `<b>${esc(right)}</b>` : ''}</div>`;
}
