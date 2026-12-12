// tablet.js - Geruest der Tablet-Oberflaeche (A0). Keine Verhaltensaenderung.
// Regionen tragen data-region in index.html: tablet, tabs (#dock), content (#tbody), foot (#controls).
// Spaetere Pakete fuellen ihren Bildschirm in der eigenen Datei tablet-<name>.js.
import head from './tablet-head.js';
import lobby from './tablet-lobby.js';
import battle from './tablet-battle.js';
import context from './tablet-context.js';
import system from './tablet-system.js';
export const screens = { head, lobby, battle, context, system };
export const region = (name) => document.querySelector('[data-region="' + name + '"]');
globalThis.__tabletScreens = screens;
