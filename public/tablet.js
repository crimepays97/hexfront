// tablet.js - Geruest der Tablet-Oberflaeche. Regionen tragen data-region in index.html:
// tablet, head (#thead), tabs (#dock), content (#tbody), tools (#tools), console (#console).
// Jeder Bildschirm liegt in einer eigenen Datei tablet-<name>.js und hat mount() (einmal, baut DOM mit den
// festen Ids) und update(m) (bei jeder Aenderung des Modells m, das game.js in ui() baut).
// Tasten und Geld (Konsole links unten) baut console.js; tablet.js reicht mount()/update(m) durch.
import head from './tablet-head.js';
import lobby from './tablet-lobby.js';
import battle from './tablet-battle.js';
import context from './tablet-context.js';
import system from './tablet-system.js';
import * as konsole from './console.js';
export const screens = { head, lobby, battle, context, system };
export const region = (name) => document.querySelector('[data-region="' + name + '"]');
globalThis.__tabletScreens = screens;

export function mount() {
  for (const s of Object.values(screens)) s.mount();
  konsole.mount();
}
export function update(m) {
  document.getElementById('tablet').dataset.screen = m.screen;
  for (const s of Object.values(screens)) s.update(m);
  konsole.update(m);
}
mount();
