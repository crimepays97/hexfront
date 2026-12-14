// skin.js - the look of the whole game: 'holo' (default, the hologram table) or 'desert' (a staked-out field in a desert war).
// One attribute on <html> (data-skin) lets the CSS switch; render3d.js and console.js listen to onSkin() for the 3D scene and the canvases.
// The models and the way units move do not depend on the skin. Stored under wf_skin.
export const SKINS = ['holo', 'desert'];
export const KEY = 'wf_skin';
let cur = 'holo';
const listeners = new Set();
const read = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
const write = (v) => { try { localStorage.setItem(KEY, v); } catch (e) { /* private mode: the choice is not kept */ } };
const apply = () => { if (typeof document !== 'undefined') document.documentElement.dataset.skin = cur; };

export const skin = () => cur;
/** Calls fn(name) after every change; returns the function that removes it. */
export const onSkin = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
/** Reads the saved choice once at start (before the first render). */
export function loadSkin() {
  const v = read();
  if (SKINS.includes(v)) cur = v;
  apply();
}
/** Changes the skin; keep = false does not save it (tests). */
export function setSkin(name, keep = true) {
  if (!SKINS.includes(name) || name === cur) return;
  cur = name; apply();
  if (keep) write(name);
  for (const fn of listeners) fn(name);
}
