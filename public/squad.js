// squad.js - the rules that make the mode "Classic Alternativ" (docs/features/classic-alternativ.md) out of Classic. Pure rules, shared by browsers, server and tests.
// No standing order: every unit is paid for once and appears once, centred on the spawn line at the player's own end. Units stay until they die.
// Only runs in a match with b.alt (always together with b.probe). The action `deploy` itself is in rt.js.
import { UNITS, WEAPONS } from "./sim.js";
import { SPOT, UNIT_CARDS } from "./rt-cards.js";

export const SQUAD = {
  cap: 100, // deployment points a player's living units may take on the field: 1, 3, 5 or 7 each by tier (Bene 29.12.2026; before: 80 units)
  queue: 50, // deployment points in one spawn queue (Bene 26.12.2026)
  price: SPOT, // part of the price in Classic: money, microchips and scrap (Bene 26.12.2026: twice the tenth of 25.12.)
  gap: 84, row: 80, // distance of two units in a row and of two rows, as in a wave of Classic
  min: 504, // a shorter line is made this long: seven units side by side, as in a wave of Classic
  edge: 60, // the line keeps this distance to the sides of the field
  step: 168, // one notch of the mouse wheel makes the line this much wider or narrower: one place at each end
  notch: 40, // wheel travel (pixels) for one step; a touchpad collects its small values up to this
};
/** The research state that prices a card as this mode does: wiki, show room, duel simulator and rulebook show these numbers (Bene 26.12.2026). */
export const ALT_RES = { spot: SQUAD.price };

/** The spawn line: in order, inside the part of the field [lo, hi] and long enough. */
export function squadLine(y1, y2, [lo, hi]) {
  const l = lo + SQUAD.edge, h = hi - SQUAD.edge;
  let a = Math.max(l, Math.min(h, Math.min(y1, y2))), z = Math.max(l, Math.min(h, Math.max(y1, y2)));
  if (z - a < SQUAD.min) { a = Math.max(l, Math.min(h - SQUAD.min, (a + z - SQUAD.min) / 2)); z = a + SQUAD.min; }
  return [Math.round(a), Math.round(z)];
}

/** The line `steps` notches wider (negative: narrower), within the same limits as by dragging. The middle stays; at a side of the field the other end grows. */
export function squadWiden([y1, y2], steps, range) {
  const [a, z] = squadLine(y1, y2, range), l = range[0] + SQUAD.edge, h = range[1] - SQUAD.edge;
  const w = Math.max(SQUAD.min, Math.min(h - l, z - a + steps * SQUAD.step)), from = Math.max(l, Math.min(h - w, (a + z - w) / 2));
  return squadLine(from, from + w, range);
}

/** One wheel event: what is collected so far and the event give [step, rest]. step 1: wider (wheel up), -1: narrower, 0: not yet. At most one step per event.
 *  mode is WheelEvent.deltaMode (0 pixels, 1 lines, 2 pages). */
export function wheelStep(acc, delta, mode = 0) {
  const d = delta * (mode === 1 ? 33 : mode === 2 ? 100 : 1), sum = (acc * d < 0 ? 0 : acc) + d;
  return Math.abs(sum) >= SQUAD.notch ? [sum < 0 ? 1 : -1, 0] : [0, sum];
}

/** How many stand side by side on a line (as squadSpots fills a row). */
export const abreast = ([y1, y2]) => Math.floor((y2 - y1) / SQUAD.gap + 1e-9) + 1;
/** Is the line at a limit: -1 the narrowest, 1 the whole width, 0 in between. */
export const widthEnd = ([y1, y2], [lo, hi]) => (y2 - y1 <= SQUAD.min ? -1 : y2 - y1 >= hi - lo - 2 * SQUAD.edge ? 1 : 0);

/** Place in the formation: armour in front, then the foot soldiers with the short range first, aircraft last. */
const lineUp = (key) => { const d = UNITS[key]; return d?.air ? 1e6 : d?.armor ? 0 : 1 + (WEAPONS[key]?.r ?? d?.r ?? 0); };
export const ORDER = [...UNIT_CARDS].sort((a, b) => lineUp(a) - lineUp(b) || UNIT_CARDS.indexOf(a) - UNIT_CARDS.indexOf(b));

/** Where the cards of a squad stand: [{ key, row, y }]. Every row is spread evenly from one end of the line to the other, round its middle: one unit stands in the middle,
 *  of three the outer two stand on the ends (Bene 26.12.2026). The length of the line says how many fit into a row. */
export function squadSpots(units, y1, y2) {
  const keys = ORDER.flatMap((k) => Array(units[k] ?? 0).fill(k)), cols = Math.floor((y2 - y1) / SQUAD.gap + 1e-9) + 1, mid = (y1 + y2) / 2;
  return keys.map((key, i) => {
    const row = Math.floor(i / cols), n = Math.min(cols, keys.length - row * cols), gap = n < 2 ? 0 : (y2 - y1) / (n - 1);
    return { key, row, y: mid + ((i % cols) - (n - 1) / 2) * gap };
  });
}
