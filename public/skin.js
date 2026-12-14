// skin.js - the look of the whole game: only the desert (a staked-out field in a desert war). The hologram look was dropped on 14.12.2026.
// One attribute on <html> (data-skin) lets the CSS switch; render3d.js and console.js still listen to onSkin() but it never changes any more.
export const SKINS = ['desert'];
export const KEY = 'wf_skin';
const cur = 'desert';
const apply = () => { if (typeof document !== 'undefined') document.documentElement.dataset.skin = cur; };

export const skin = () => cur;
/** Kept for the callers; the look no longer changes, so nothing is ever called. Returns the function that removes it. */
export const onSkin = () => () => {};
/** Sets the attribute on <html> at start (before the first render). */
export function loadSkin() { apply(); }
/** Kept for the callers; there is only one look. */
export function setSkin() {}
