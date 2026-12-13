// army-status.js - pure functions for the new menu (plan docs/packages/menue-neuplanung-plan.md, 5.1 and 5.3). No DOM, no side effects.
//   armyStatus(state) -> the six numbers of the stock bar (#army) with limits and highlight
//   nextStep(state)   -> the key of the next step for the player (console status line)
// state = { base: Unit[] (view().base), field: Unit[] (own deployed units), stock: {kit: n}, strike: null | {x?, y?},
//           ready: boolean, holding: boolean (something hangs on the cursor), dep: boolean (placement phase) }
// Counting is the same as in price.js and the server (rules.ts: army.filter(t === 'sol') / 't !== sol').
import { UNITS } from './sim.js';
import { MAX_SOLDIERS, MAX_VEHICLES, freeMen, soldierCount, vehicleCount } from './price.js';

const units = (state) => state.base || [];
const yard = (state) => units(state).filter((u) => u.t === 'sol' && u.at === 'base');
const crewOf = (state, v) => units(state).filter((u) => u.at === 'crew' && u.veh === v.id).length;
const pool = (state) => units(state).filter((u) => u.t !== 'sol' && u.at === 'base' && !u.empty);
const stockSum = (state) => Object.values(state.stock || {}).reduce((a, n) => a + (n > 0 ? n : 0), 0);

/** Six numbers; `hot` = the one that carries the next step (amber), `full` = at its limit (red). */
export function armyStatus(state) {
  const free = freeMen(state);
  const armoury = stockSum(state);
  const armed = yard(state).filter((u) => u.w).length;
  const soldiers = soldierCount(state);
  const vehicles = vehicleCount(state);
  const field = (state.field || []).filter((u) => !u.empty).length;
  const step = nextStep(state);
  const hot = { issue: 'armoury', crew: 'recruits', deploy: 'yard' }[step] || null;
  return {
    recruits: { n: free, tab: 'uni' },
    armoury: { n: armoury, tab: 'uni' },
    yard: { n: armed, tab: 'uni' },
    soldiers: { n: soldiers, max: MAX_SOLDIERS, full: soldiers >= MAX_SOLDIERS, tab: 'uni' },
    vehicles: { n: vehicles, max: MAX_VEHICLES, full: vehicles >= MAX_VEHICLES, tab: 'bld' },
    field: { n: field, tab: null },
    hot,
  };
}

/** Next step of the player; the first matching row of plan table 5.3 wins. Keys map to texts in console.js. */
export function nextStep(state) {
  if (state.ready) return 'ready';
  if (state.holding) return 'place';
  if (state.strike && state.strike.x === undefined) return 'aim';
  const free = freeMen(state);
  if (free > 0 && stockSum(state) > 0) return 'issue';
  if (pool(state).some((v) => crewOf(state, v) < (UNITS[v.t]?.crew ?? 0) && free >= (UNITS[v.t]?.crew ?? 0) - crewOf(state, v))) return 'crew';
  if (yard(state).some((u) => u.w) || pool(state).some((v) => crewOf(state, v) >= (UNITS[v.t]?.crew ?? 0))) return 'deploy';
  if (!(state.field || []).length) return 'buy';
  return 'press';
}

/** Texts of the eight steps (de/en), plan 5.3. */
export const STEP_TEXT = {
  de: { ready: 'Du bist bereit', place: 'Aufs eigene Feld klicken', aim: 'Luftschlag: Ziel setzen', issue: 'Waffen ausgeben', crew: 'Fahrzeug bemannen', deploy: 'Einheiten aufstellen', buy: 'Rekruten und Waffen kaufen', press: 'Bereit drücken' },
  en: { ready: 'You are ready', place: 'Click in your half', aim: 'Air strike: set target', issue: 'Issue weapons', crew: 'Crew a vehicle', deploy: 'Deploy units', buy: 'Buy recruits and weapons', press: 'Press Ready' },
};

/** Labels and tooltips of the stock bar (plan section 6). */
export const ARMY_TEXT = {
  de: {
    recruits: ['Rekruten frei', 'Rekruten ohne Waffe, im Hof: für Waffen und Besatzung'],
    armoury: ['Waffenlager', 'Waffen ohne Träger: im Reiter SOLDATEN an Rekruten ausgeben'],
    yard: ['Hof', 'Hof: bewaffnete Soldaten in der Basis, noch nicht auf dem Feld'],
    soldiers: ['Soldaten', 'Soldaten: alle zusammen (Hof, Besatzungen, Feld), höchstens 60'],
    vehicles: ['Fahrzeuge', 'Fahrzeuge: Stellplatz und Feld, höchstens 20'],
    field: ['Feld', 'Feld: aufgestellte Einheiten'],
  },
  en: {
    recruits: ['Recruits free', 'Recruits without a weapon, in the yard: for weapons and crews'],
    armoury: ['Armoury', 'Weapons without a carrier: issue them to recruits in the SOLDIERS tab'],
    yard: ['Yard', 'Yard: armed soldiers in the base, not on the field yet'],
    soldiers: ['Soldiers', 'Soldiers: all together (yard, crews, field), max 60'],
    vehicles: ['Vehicles', 'Vehicles: motor pool and field, max 20'],
    field: ['Field', 'Field: deployed units'],
  },
};
const ORDER = ['recruits', 'armoury', 'yard', 'soldiers', 'vehicles', 'field'];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** HTML of the bar: one cell per number; a cell with a tab is a button that opens that tab. */
export function armyHtml(state, lang = 'de') {
  const st = armyStatus(state);
  const T = ARMY_TEXT[lang] || ARMY_TEXT.de;
  return ORDER.map((k) => {
    const c = st[k], [label, tip] = T[k];
    const cls = 'ar-c' + (st.hot === k ? ' hot' : '') + (c.full ? ' full' : '');
    const val = c.max ? `${c.n}/${c.max}` : String(c.n);
    const inner = `<span class="ar-l">${esc(label)}</span> <b>${val}</b>`;
    return c.tab
      ? `<button type="button" class="${cls}" data-tab="${c.tab}" data-k="${k}" title="${esc(tip)}">${inner}</button>`
      : `<span class="${cls}" data-k="${k}" title="${esc(tip)}">${inner}</span>`;
  }).join('');
}
