// tug-buy.js - buying many in "Tauziehen": the number keys of the cards, repeating while held, what taking an order back returns. Pure, no page.
import { TUG } from './tug-cards.js';

export const BULK = 5; // Shift: five at once
export const HOLD = { wait: 400, every: 150 }; // ms until a held button or key repeats, and between the repeats
const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', 'Minus', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO']; // one for each card (11, a drafted deck 16), in their order on the bar

/** The card of a key (`KeyboardEvent.code`) in the list of cards as they stand on the bar; null for any other key. */
export function cardOfKey(code, cards) {
  const i = KEYS.indexOf(code.replace(/^Digit|^Numpad(?=\d)/, ''));
  return i < 0 ? null : cards[i] ?? null;
}
/** What is printed on the card at place `i` (the key right of 0 is ß on a German keyboard). */
export const keyLabel = (i, lang) => (KEYS[i] === 'Minus' ? (lang === 'de' ? 'ß' : '-') : KEYS[i] === 'KeyY' && lang === 'de' ? 'Z' : KEYS[i]?.replace('Key', '') ?? '');
/** The order of one click or key press; `back` takes it back, `bulk` five at once (the simulation stops at the first refusal). */
export const buyOrder = (key, back, bulk) => ({ type: 'queue', key, d: back ? -1 : 1, ...(bulk ? { n: BULK } : {}) });
/** The money one taken back card of this price returns. */
export const refundOf = (price) => Math.round(price * TUG.refund * 100) / 100;

/** Repeats `fire` while something is held: start(id, fire) ... stop(id). stop() without an id ends it whatever is held. */
export function createHold(timers = globalThis) {
  let held = null, timer = 0;
  const stop = (id) => {
    if (held === null || (id !== undefined && id !== held)) return;
    held = null; timers.clearTimeout(timer);
  };
  return {
    stop,
    start(id, fire) {
      stop(); held = id;
      const next = (ms) => { timer = timers.setTimeout(() => { next(HOLD.every); fire(); }, ms); }; // planned first: fire() may stop it
      next(HOLD.wait);
    },
  };
}
