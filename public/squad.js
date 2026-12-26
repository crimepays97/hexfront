// squad.js - the rules that make the mode "Classic Alternativ" (docs/features/classic-alternativ.md) out of Classic. Pure rules, shared by browsers, server and tests.
// No standing order: every unit is paid for once and appears once, centred on the spawn line at the player's own end. Units stay until they die.
// Only runs in a match with b.alt (always together with b.probe). The action `deploy` itself is in rt.js.
import { UNITS, WEAPONS } from "./sim.js";
import { UNIT_CARDS } from "./rt-cards.js";

export const SQUAD = {
  cap: 80, // living units a side may have on the field (Bene 25.12.2026)
  queue: 50, // units in one spawn queue (Bene 26.12.2026)
  price: 0.2, // part of the price in Classic: money, microchips and scrap (Bene 26.12.2026: twice the tenth of 25.12.)
  gap: 84, row: 80, // distance of two units in a row and of two rows, as in a wave of Classic
  min: 504, // a shorter line is made this long: seven units side by side, as in a wave of Classic
  edge: 60, // the line keeps this distance to the sides of the field
};
/** The research state that prices a card as this mode does: wiki, show room, duel simulator and rulebook show these numbers (Bene 26.12.2026). */
export const ALT_RES = { spot: SQUAD.price };
/** XP needed for level 1, 2, 3 ... of a unit. Only the frame: nothing gives XP yet, the numbers are placeholders until the system is decided. */
export const XP = { steps: [0, 100, 250, 500, 1000] };

/** Level of a unit, its XP, and the XP of this and of the next level (null on the highest one). */
export function rankOf(u) {
  const xp = u.xp ?? 0;
  let lv = 1;
  while (lv < XP.steps.length && xp >= XP.steps[lv]) lv++;
  return { lv, xp, from: XP.steps[lv - 1], next: XP.steps[lv] ?? null };
}

/** The spawn line: in order, inside the part of the field [lo, hi] and long enough. */
export function squadLine(y1, y2, [lo, hi]) {
  const l = lo + SQUAD.edge, h = hi - SQUAD.edge;
  let a = Math.max(l, Math.min(h, Math.min(y1, y2))), z = Math.max(l, Math.min(h, Math.max(y1, y2)));
  if (z - a < SQUAD.min) { a = Math.max(l, Math.min(h - SQUAD.min, (a + z - SQUAD.min) / 2)); z = a + SQUAD.min; }
  return [Math.round(a), Math.round(z)];
}

/** Place in the formation: armour in front, then the foot soldiers with the short range first, aircraft last. */
const lineUp = (key) => { const d = UNITS[key]; return d?.air ? 1e6 : d?.armor ? 0 : 1 + (WEAPONS[key]?.r ?? d?.r ?? 0); };
const ORDER = [...UNIT_CARDS].sort((a, b) => lineUp(a) - lineUp(b) || UNIT_CARDS.indexOf(a) - UNIT_CARDS.indexOf(b));

/** Where the cards of a squad stand: [{ key, row, y }]. Every row is spread evenly from one end of the line to the other, round its middle: one unit stands in the middle,
 *  of three the outer two stand on the ends (Bene 26.12.2026). The length of the line says how many fit into a row. */
export function squadSpots(units, y1, y2) {
  const keys = ORDER.flatMap((k) => Array(units[k] ?? 0).fill(k)), cols = Math.floor((y2 - y1) / SQUAD.gap + 1e-9) + 1, mid = (y1 + y2) / 2;
  return keys.map((key, i) => {
    const row = Math.floor(i / cols), n = Math.min(cols, keys.length - row * cols), gap = n < 2 ? 0 : (y2 - y1) / (n - 1);
    return { key, row, y: mid + ((i % cols) - (n - 1) / 2) * gap };
  });
}
