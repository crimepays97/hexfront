// ui2.js - the re-ordered in-game interface (Ben 21.12.2026, package docs/packages/ui-vorschlag.md). Switches the class `ui2` on <body> while playing
// on a window >= 821 px wide (below that the tablet layout stays as it is); ui2.css does the placing. `?ui1` turns the new order off.
// This module moves existing nodes only (their handlers hang on the nodes), it builds no game logic.

const OFF = new URLSearchParams(location.search).has('ui1');
export const UI2_MIN = 821;
let screen = '';

const $ = (id) => document.getElementById(id);

/** Graphics menu, UI reset, language and the test buttons live behind the gear (one panel instead of ten buttons in the bar). */
function gearContents() {
  const menu = $('optMenu'); if (!menu) return;
  let box = $('optTop');
  if (!box) { box = document.createElement('div'); box.id = 'optTop'; menu.prepend(box); }
  for (const id of ['gfxBox', 'uiResetBtn', 'langBox']) { const e = $(id); if (e && e.parentElement !== box) box.append(e); }
  let dev = $('optDev');
  if (!dev) { dev = document.createElement('div'); dev.id = 'optDev'; menu.append(dev); }
  for (const id of ['cheat', 'cheatm']) { const e = $(id); if (e && e.parentElement !== dev) dev.append(e); }
}

export function ui2Active() { return document.body.classList.contains('ui2'); }

/** Called from console.js update() and on resize: screen is the game screen ('play', 'spect', ...). */
export function ui2Sync(s) {
  if (typeof s === 'string') screen = s;
  const on = !OFF && (screen === 'play' || screen === 'spect') && window.innerWidth >= UI2_MIN;
  if (on) { gearContents(); }
  document.body.classList.toggle('ui2', on);
}
addEventListener('resize', () => ui2Sync());
