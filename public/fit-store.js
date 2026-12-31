// fit-store.js - what the player saved in the workshop (fits.js): three variants per unit type and faction, one of them active. Kept in this browser (localStorage), sent to the room when a match is joined (game.js).
import { cleanFit, fitClass, fitParts, hasTech, TECH_SLOTS } from './fits.js';

const KEY = 'wf_fits';
export const VARIANTS = 3;
/** { faction: { card: { on: 0..2, v: [code, code, code] } } } */
export function loadFits() {
  const out = {};
  try {
    const j = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (j && typeof j === 'object') for (const fac of Object.keys(j)) {
      if (!j[fac] || typeof j[fac] !== 'object') continue;
      for (const key of Object.keys(j[fac])) {
        const e = j[fac][key]; if (!fitClass(key) || !e || !Array.isArray(e.v)) continue;
        (out[fac] ??= {})[key] = { on: Number.isInteger(e.on) && e.on >= 0 && e.on < VARIANTS ? e.on : 0, v: Array.from({ length: VARIANTS }, (_, i) => cleanFit(key, e.v[i])) };
      }
    }
  } catch { /* private mode or broken data: start empty */ }
  return out;
}
export function saveFits(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* full or private */ } globalThis.dispatchEvent?.(new Event('wf-fits')); /* a room that is waiting for its match hears of it (game.js) */ }
/** The entry of one card (made when missing). */
export const entryOf = (s, fac, key) => ((s[fac] ??= {})[key] ??= { on: 0, v: Array(VARIANTS).fill('') });
/** The code that goes into matches for a card ('' = standard). */
export const activeOf = (s, fac, key) => { const e = s[fac]?.[key]; return e ? e.v[e.on] || '' : ''; };
/** Everything that goes into matches: { faction: { card: code } }, or null when everything is standard. */
export function activeFits(s = loadFits()) {
  const out = {}; let n = 0;
  for (const fac in s) for (const key in s[fac]) { const c = activeOf(s, fac, key); if (c) { (out[fac] ??= {})[key] = c; n++; } }
  return n ? out : null;
}
/** How many tech slots a faction has spent; `skip`: without this card. */
export const techUsed = (s, fac, skip) => Object.keys(s[fac] ?? {}).filter((k) => k !== skip && hasTech(activeOf(s, fac, k))).length;
export const techFree = (s, fac, skip) => TECH_SLOTS - techUsed(s, fac, skip);
/** Sets one slot of the active variant of a card (id '' = standard) and saves. A tech module is refused when no slot is free: false. */
export function setSlot(s, fac, key, slot, id) {
  const e = entryOf(s, fac, key), p = fitParts(key, e.v[e.on]);
  if (slot === 't' && id && !p.t && techFree(s, fac, key) <= 0) return false;
  if (id) p[slot] = id; else delete p[slot];
  e.v[e.on] = cleanFit(key, Object.values(p).join('.'));
  saveFits(s); return true;
}
/** Makes a variant the active one. A variant with a tech module needs a free slot: false. */
export function pickVariant(s, fac, key, i) {
  const e = entryOf(s, fac, key);
  if (hasTech(e.v[i]) && !hasTech(e.v[e.on]) && techFree(s, fac, key) <= 0) return false;
  e.on = i; saveFits(s); return true;
}
