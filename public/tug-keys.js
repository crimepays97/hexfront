// tug-keys.js - own key bindings of "Tauziehen": which key does what, kept in this browser. Pure, no page.
// Ids: "card:<key>", "blast:<key>" and the actions of the house. A key stands on one thing only; "" = the player removed the key.

export const STORE = 'wf_tugkeys';
/** The keys of the cards by their place on the bar (tug-buy.js). */
export const CARD_CODES = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6', 'Digit7', 'Digit8', 'Digit9', 'Digit0', 'Minus', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO'];
export const BLAST_CODES = ['KeyX', 'KeyC'];
/** The actions of the house and of the match, with their keys. */
export const HOUSE_CODES = { keep: 'KeyB', wire: 'KeyR', breaker: 'KeyN', seal: 'KeyM', flood: 'KeyG', dam: 'KeyH', hold: 'KeyQ', rush: 'KeyE', pause: 'KeyP' };
/** Never bindable: cancel, five at once / one back, the camera and the directions of the fortifications. */
const FIXED = /^(Escape|Shift|Control|Alt|Meta|OS|Tab|Enter|KeyA|KeyD|KeyF|KeyV|KeyJ|KeyK|KeyL|Arrow)/;
export const bindable = (code) => !!code && !FIXED.test(code);

export function defaults(cards, strikes = []) {
  return {
    ...Object.fromEntries(cards.map((k, i) => ['card:' + k, CARD_CODES[i] ?? ''])),
    ...Object.fromEntries(strikes.map((k, i) => ['blast:' + k, BLAST_CODES[i] ?? ''])),
    ...HOUSE_CODES,
  };
}
/** { id: code } as it counts now: the own keys first; a standard key that the player has put elsewhere is gone. */
export function bindings(std, own = {}) {
  const taken = new Set(Object.values(own).filter(Boolean)), out = {};
  for (const [id, code] of Object.entries(std)) out[id] = Object.hasOwn(own, id) ? own[id] : taken.has(code) ? '' : code;
  return out;
}
/** What a pressed key means: an id; null when the standard stays; '' when the key is a vacated standard key and must do nothing. */
export function lookup(std, own, code) {
  const now = bindings(std, own), id = Object.keys(now).find((k) => now[k] === code);
  if (id) return std[id] === code ? null : id;
  return Object.values(std).includes(code) ? '' : null;
}
/** Puts `code` on `id` and takes it from whatever held it. Returns the new own map and the id that lost the key, or null. */
export function bind(std, own, id, code) {
  const next = { ...own }, now = bindings(std, own);
  const old = Object.keys(now).find((k) => k !== id && now[k] === code) ?? null;
  for (const [k, c] of Object.entries(next)) if (c === code && k !== id) next[k] = '';
  if (old) next[old] = '';
  next[id] = code;
  return { own: next, old };
}

export function loadOwn(store = globalThis.localStorage) {
  try { const s = JSON.parse(store.getItem(STORE)); if (s && typeof s.own === 'object') return { own: s.own, names: s.names ?? {} }; } catch { /* private window or broken */ }
  return { own: {}, names: {} };
}
export const saveOwn = (s, store = globalThis.localStorage) => { try { store.setItem(STORE, JSON.stringify(s)); } catch { /* private window */ } };
/** What is printed for a code; `names` holds what the player's keyboard typed when it was bound. */
export function codeName(code, lang, names = {}) {
  if (!code) return '';
  if (!code.startsWith('Numpad') && names[code]) return names[code];
  if (code === 'Minus') return lang === 'de' ? 'ß' : '-';
  if (code === 'KeyY' && lang === 'de') return 'Z';
  return code.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num ').replace('Space', '␣').replace('Comma', ',').replace('Period', '.');
}
