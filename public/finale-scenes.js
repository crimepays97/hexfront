// finale-scenes.js - which closing scene follows the briefing (Bene 26.12.2026): the two generals (finale3d.js), two aliens in their ship (finale-alien.js), a baby with the table (finale-baby.js) a laboratory with the field under a dome (finale-lab.js) or a man who has played it all on his PC (finale-gamer.js).
// One of them by chance, never the same twice in a row; looks and sounds only, each browser picks for itself. ?finale=generals|alien|baby|lab|gamer pins it. No scene lasts longer than FINALE_MAX with its title (finale-pick.js). A new scene: a file with SCENE and
// createFinale like finale-baby.js, a line in FILES and in KINDS (finale-pick.js), its sounds in finale-sound.js. A scene is loaded and built when it was picked (prep, while the briefing runs), not before.
import { createFinale as createGenerals, FINALE } from './finale3d.js';

const FILES = { alien: () => import('./finale-alien.js'), baby: () => import('./finale-baby.js'), lab: () => import('./finale-lab.js'), gamer: () => import('./finale-gamer.js') };
/** What finale.js needs to know of the generals; the other scenes export the same as SCENE. simFrom..simTo: the model view runs back (simFrom 99: it stays). warm: the second that is drawn once behind black to build the shaders. */
export const GENERALS = { ...FINALE, simFrom: 1.0, simTo: 3.4, warm: 0 };

/** All scenes behind the one interface of finale3d.js { start, stop, apply }, and prep(kind): loads and builds a scene and takes it for the next run. Until it is there (or if loading fails) the generals play. */
export function createFinales(kit) {
  const gen = createGenerals(kit), made = { generals: { fin: gen, S: GENERALS } }; let cur = made.generals, want = 'generals';
  return {
    async prep(kind) { want = kind; if (!made[kind]) { const m = await FILES[kind](); made[kind] ??= { fin: m.createFinale(kit), S: m.SCENE }; } if (want === kind && !cur.fin.active) cur = made[kind]; },
    get scene() { return cur.S; },
    start: (c) => cur.fin.start(c), stop: () => cur.fin.stop(), apply: (t, cam) => cur.fin.apply(t, cam),
  };
}
