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
    clearTimeout(timer); hover = false; node = stays() ? rest() : null;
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
  const show = (n) => { clearTimeout(timer); hover = true; node = n; if (n.closest('.tg-bottom') && !n.classList.contains('tg-less')) last = n; paint(); };
  const hideSoon = (ms) => { clearTimeout(timer); timer = setTimeout(off, ms); };
  const find = (e) => { const n = e.target.closest?.('[data-tip]'); return n && n.closest(ROOTS) ? n : null; };
  const over = (e) => { if (e.pointerType === 'touch') return; const n = find(e); if (n) show(n); };
  const out = (e) => { if (e.pointerType === 'touch') return; const n = find(e); if (n && n === node && !n.contains(e.relatedTarget)) hideSoon(120); };
  const focus = (e) => { const n = find(e); if (n && n.matches(':focus-visible')) show(n); };
  const down = (e) => { // fingers: tap or hold shows it, it goes by itself; a tap elsewhere closes it
    if (e.pointerType !== 'touch') return;
    const n = find(e); if (n) { show(n); hideSoon(6000); } else if (!box.contains(e.target)) off();
  };
  const up = (e) => { if (e.pointerType === 'touch' && node) hideSoon(3500); };
  const events = [['pointerover', over], ['pointerout', out], ['focusin', focus], ['pointerdown', down], ['pointerup', up]];
  for (const [n, f] of events) document.addEventListener(n, f, true);

  return {
    frame: paint,
    hide: off,
    dispose() {
      clearTimeout(timer); node = null; watch.disconnect(); box.remove();
      for (const [n, f] of events) document.removeEventListener(n, f, true);
      for (const [n, text] of moved) if (!n.hasAttribute('title')) n.setAttribute('title', text);
    },
  };
}
