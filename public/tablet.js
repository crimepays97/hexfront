// tablet.js - Geruest der Tablet-Oberflaeche (Echtzeit-Umbau). Regionen tragen data-region in index.html:
// tablet, head (#thead), tabs (#dock), content (#tbody), tools (#tools), console (#console).
// Das Tablet zeigt nur noch gate (Name), lobby, spect und over; im Screen 'play' ist es ausgeblendet (die Spielleiste unten uebernimmt hotbar.js).
// Jeder Bildschirm liegt in einer eigenen Datei tablet-<name>.js und hat mount() (einmal, baut DOM mit den
// festen Ids) und update(rt) (bei jeder Aenderung des Zustandsobjekts rt, das game.js in ui() baut; Felder: console-view.js).
// Namen, Einheiten, Tick-Leiste und Geld (Konsole links unten) baut console.js; tablet.js reicht mount()/update(rt) durch.
import head from './tablet-head.js';
import lobby from './tablet-lobby.js';
import battle from './tablet-battle.js';
import system from './tablet-system.js';
import * as konsole from './console.js';
export const screens = { head, lobby, battle, system };
export const region = (name) => document.querySelector('[data-region="' + name + '"]');
globalThis.__tabletScreens = screens;

export function mount() {
  for (const s of Object.values(screens)) s.mount();
  konsole.mount();
}
export function update(rt) {
  document.getElementById('tablet').dataset.screen = rt.screen;
  for (const s of Object.values(screens)) s.update(rt);
  konsole.update(rt);
}
mount();
