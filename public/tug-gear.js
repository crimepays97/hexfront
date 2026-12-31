// tug-gear.js - "Tauziehen", new rules: the gear drawn for every card of a match, and the combo speed. Imports the workshop (fits.js) only.
// Each card gets one module of the workshop, drawn from the seed of the match (own dice: b.rng is not touched), the same for both sides. The pool is read
// from fits.js, so new modules are drawn without a change here. In a unit the gear is its `ft` code with a mark at the end ('long.~'): the rules read it
// through fitFx below, with smaller effects than in the workshop; the model shows the module as usual (fits.js ignores the mark).
import { TUG } from './tug-cards.js';
import { MODULES, fitClass, slotsOf, slotMods, modRows, statName, fitFx as workshopFx } from './fits.js';

const MARK = '.~';
const MAX = 0.15, MAX_PRICE = 0.1; // a factor changes at most this much, a price at most this much
const SUMS = ['pz', 'pen', 'regen'];
const IDLE = ['sight', 'hide', 'fuel']; // no effect on this lane (no fog, no oil)
const ICONS = { dmg: 'dmg', cd: 'rate', range: 'range', speed: 'speed', hp: 'hp', armorVal: 'armor', penVal: 'pen', regen: 'regen' };

/** Does a module do something good on the lane? */
const useful = (id) => Object.entries(MODULES[id].fx).some(([k, v]) => !IDLE.includes(k) && (SUMS.includes(k) ? v > 0 : v > 1));
/** The modules a card can draw; empty: the workshop has nothing for it. */
export const gearPool = (card) => (fitClass(card) ? slotsOf(card).flatMap((s) => slotMods(card, s)).filter(useful) : []);

/** The dice of a match: a number from the seed and a word. */
export function roll(seed, card) {
  let h = (seed ^ 0x3c6ef372) >>> 0;
  for (let i = 0; i < card.length; i++) h = Math.imul(h ^ card.charCodeAt(i), 0x01000193) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x21f0aaad);
  h = Math.imul(h ^ (h >>> 15), 0x735a2d97);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}
/** The module of a card in the match of `seed`; null without one. */
export function gearId(seed, card) {
  if (seed === undefined || seed === null) return null;
  const pool = gearPool(card);
  return pool.length ? pool[Math.floor(roll(seed, card) * pool.length)] : null;
}
/** The `ft` code of a unit of this card; '' without gear. */
export const gearCode = (seed, card) => { const id = gearId(seed, card); return id ? id + MARK : ''; };

const scaled = new Map();
/** fitFx of fits.js, but smaller for a code of drawn gear. */
export function fitFx(code) {
  if (!code || !code.endsWith(MARK)) return workshopFx(code);
  let o = scaled.get(code);
  if (o !== undefined) return o;
  const raw = workshopFx(code.slice(0, -MARK.length));
  o = raw && { ...raw };
  if (o) for (const k in o) {
    if (k === 'price') o[k] = 1 + Math.max(-MAX_PRICE, Math.min(MAX_PRICE, o[k] - 1));
    else if (k === 'pz' || k === 'pen') o[k] = Math.ceil(o[k] / 2);
    else if (k === 'regen') o[k] /= 2;
    else o[k] = 1 + Math.max(-MAX, Math.min(MAX, o[k] - 1));
  }
  scaled.set(code, o);
  return o;
}
/** Factor of the gear on the price of a card. */
export const gearPrice = (seed, card) => fitFx(gearCode(seed, card))?.price ?? 1;
/** The gear as rows for the windows: [{ icon, label: { de, en }, plus }]. */
export function gearRows(seed, card) {
  const id = gearId(seed, card);
  if (!id) return [];
  return modRows(id).filter(([k]) => k !== 'price' && !IDLE.includes(k)).map(([k, , good]) => ({ icon: ICONS[k] ?? k, label: { de: statName(k, 'de'), en: statName(k, 'en') }, plus: good }));
}

/** Combo: kills of a side within `window` ticks of each other; a stage gives its speed for `ticks`. */
export const COMBO = { window: 3 * 60, ticks: 5 * 60, stages: [5, 10, 20], speed: [1, 1.05, 1.1, 1.15] };
export const comboSpeed = (b, team) => { const c = b.tug?.combo?.[team]; return c && b.tick < c.until ? COMBO.speed[c.level] : 1; };
/** Factor on speed and rate of fire of a side's bought units during its assault. */
export const tugRush = (b, team) => (b.tick < (b.tug?.rush?.[team] ?? 0) ? TUG.v2.rush.factor : 1);
const fast = new WeakMap(); // stats object -> factor -> the same, faster (kept stable for the caches of sim.js)
/** The numbers of a bought unit while its side has a combo bonus or an assault (the rate of fire of the assault: sim.js). */
export function comboStats(b, u, d) {
  const f = u.born === undefined ? 1 : comboSpeed(b, u.team) * tugRush(b, u.team);
  if (f === 1) return d;
  let m = fast.get(d);
  if (!m) fast.set(d, (m = new Map()));
  let o = m.get(f);
  if (!o) m.set(f, (o = { ...d, s: d.s * f }));
  return o;
}
