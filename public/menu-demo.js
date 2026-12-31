// menu-demo.js - Der Hintergrund von Menue und Lobby: eine Vorfuehrung auf dem echten Feld (dieselbe Stadt, dieselben Modelle). Kein Bot, kein Warten: feste Bestellungen
// bringen alle Einheiten, Stellungen und Artillerie ins Bild, lautlos, nur in diesem Browser, endlos. Sie waermt dabei Modelle, Texturen und Shader vor.
import { createRt, rtStep, rtApply, RT } from './rt.js';
import { UNIT_CARDS } from './rt-cards.js';

const SPEED = 1.5; // Spielsekunden je echter Sekunde
const WARM = 900; // so viele Ticks sind beim Erscheinen schon gespielt (ueber die ersten Sekunden verteilt)
const MAX_PER_FRAME = 10;
const LIFE = 60 * 600; // the show never needs a new start: orders go on, units run out after 160 s; only a breakthrough or ten minutes start it afresh

/** The show (no bot, no waiting): a fixed order list, so that every kind of unit is on the field and the town is crossed on every route.
 *  Tier I..III from the first wave, fortified positions and artillery behind them, the special unit of the faction of each side. */
const SHOW = ['uzi', 'ak', 'flame', 'gl', 'snp', 'jav', 'tec', 'mini', 'tank', 'dro', 'mas', 'bmb'];
const FORTS = [['mor', 0.28, 0.3], ['mg', 0.31, 0.72], ['pak', 0.22, 0.5], ['mor', 0.26, 0.7], ['mg', 0.3, 0.28]]; // key, share of the field length from the own end, share of the width
const FACS = [['aurora', 'aegis'], ['cartel', 'krasny'], ['aegis', 'cartel'], ['krasny', 'aurora']];
const SPECIAL = { freedom: 'rsn', aurora: 'rad', aegis: 'med', cartel: 'bik', krasny: 'rek' };
let n = 0;
export const DEMO = {
  b: null, on: false, pinned: undefined,
  wide: false, /* the wider field of two against two (game.js) */ alt: false, map: undefined, /* the new Classic and its map (Bene 31.12.2026: behind the loading screen stood the old generated town) */ rnd: null, memo: null, acc: 0, wave: -1, seed: 0,
  /** The field of the coming match: true when the show already stands on it. */
  field(wide, alt, map) { const same = DEMO.wide === !!wide && DEMO.alt === !!alt && DEMO.map === map; DEMO.wide = !!wide; DEMO.alt = !!alt; DEMO.map = map; return same; },
  /** Startet ein Gefecht (oder ein neues). */
  start(seed) {
    DEMO.on = true;
    if (seed !== undefined) DEMO.pinned = seed; // the town of the coming match: built behind the loading screen before the faction pick (game.js loadUi)
    if (DEMO.pin !== undefined) n = DEMO.pin; // the graphics benchmark (benchmark.js) pins seed and factions
    DEMO.seed = DEMO.pinned ?? 7000 + (n++ % 5);
    const fac = FACS[n % FACS.length];
    const b = createRt(DEMO.seed, { factions: fac, houses: false, wide: DEMO.wide, ...(DEMO.alt ? { probe: true, alt: true, map: DEMO.map } : {}) }); // endless show: no house objective (it would end the match at 1000 points)
    b.money = [9e9, 9e9]; b.chips = [9e6, 9e6]; b.oil = [9e6, 9e6];
    DEMO.b = b;
        DEMO.acc = WARM / 60 / SPEED;
    DEMO.wave = -1;
  },
  stop() { DEMO.on = false; DEMO.b = null; DEMO.pinned = undefined; },
  /** Spielt `dt` echte Sekunden weiter; gibt die Ereignisse zurueck (fuer Schuesse, Staub, Truemmer). */
  step(dt) {
    const b = DEMO.b, ev = [];
    if (!b) return ev;
    if (b.over || b.tick > LIFE) { DEMO.start(DEMO.pinned); return ev; }
    DEMO.acc += dt * SPEED;
    let k = Math.min(MAX_PER_FRAME, Math.floor(DEMO.acc * 60));
    DEMO.acc -= k / 60;
    for (; k > 0 && !b.over; k--) {
      const wave = Math.floor(b.tick / RT.ticks);
      if (wave !== DEMO.wave) {
        DEMO.wave = wave;
        for (const t of [0, 1]) {
          if (b.alt) { if (wave < 1 || wave % 3 === 0) b.calls.push({ team: t, units: Object.fromEntries([...SHOW, SPECIAL[b.factions[t]]].filter((k) => UNIT_CARDS.includes(k)).map((k) => [k, 1])), line: null }); } // no standing order there: a new wave every minute
          else if (wave === 0) { for (const k of [...SHOW, SPECIAL[b.factions[t]]]) if (UNIT_CARDS.includes(k)) b.queue[t][k] = 1; } // written directly: the show wants every kind, more than an order holds
          if (wave >= 1) for (const [k, fx, fy] of FORTS.slice(0, Math.min(FORTS.length, wave + 1))) {
            const x = Math.round(t ? b.w - fx * b.w : fx * b.w), y = Math.round(fy * (b.alt ? b.ch : RT.h));
            if (!(b.units.some((u) => u.team === t && u.t === k && !u.dead && Math.abs(u.x - x) < 200 && Math.abs(u.y - y) < 200))) rtApply(b, t, { type: 'fort', key: k, x, y });
          }
          b.money[t] = 9e9; b.chips[t] = 9e6; b.oil[t] = 9e6;
        }
      }
      rtStep(b, ev);
    }
    return ev;
  },
};
