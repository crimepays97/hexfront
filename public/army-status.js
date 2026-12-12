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
    recruits: { n: free, tab: 'sol' },
    armoury: { n: armoury, tab: 'sol' },
    yard: { n: armed, tab: 'sol' },
    soldiers: { n: soldiers, max: MAX_SOLDIERS, full: soldiers >= MAX_SOLDIERS, tab: 'sol' },
    vehicles: { n: vehicles, max: MAX_VEHICLES, full: vehicles >= MAX_VEHICLES, tab: 'veh' },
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
