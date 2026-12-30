// plaza.js - Classic Alternativ (Bene 26.12.2026): the big square in the middle of the town, and the two houses that give a bonus. Pure rules.
// The side that stands alone on the square takes it; more units take it faster. Units of both sides: contested, nothing moves. Taken, it is locked for a while;
// its holder gets the income bonus (b.holder, b.bonusOf: instead of "who holds more houses"). Holding the hospital or the bazaar (like any house) gives that side a bonus.
import { DT } from "./sim.js";
import { taker } from "./houses.js";
import { playersOf } from "./estate.js";
import { SQUAD } from "./squad.js";

export const PLAZA = {
  secs: 30, // one unit alone on the square takes it in this time; n units in secs / n ...
  fast: 5, // ... but never faster than this (chosen by the AI)
  lock: 90, // seconds nobody can take it after it has changed hands
};
export const BOON = { heal: 1, cheap: 0.1, secs: 20 }; // secs: a side has to stand alone at one of the two houses that long to take it (Bene 30.12.2026, before 3 like any house); hospital: HP per second for every unit; bazaar: share taken off every unit price

/** The square of a match (null: none). own: the holder (-1 nobody), take: who is taking it, p: how far (0..1), lock: tick the lock ends, both: units of both sides on it. */
export const makePlaza = (rect) => (rect ? { ...rect, own: -1, take: -1, p: 0, lock: 0, both: false } : null);

/** The two bonus houses take longer: h.need (seconds, as in the mode Operation) and h.bon (which house is one: 'hospital', 'bazaar' or null). Once, when the match is made. */
export function bonusHouses(b) {
  const h = b.hz, bon = h?.mem.map((l) => l.map((i) => b.city[i].model).find((m) => m === "hospital" || m === "bazaar") ?? null);
  if (bon?.some(Boolean)) { h.bon = bon; h.need = bon.map((m) => (m ? BOON.secs : null)); }
}

/** One tick of the square and of the two bonus houses. Called after houseStep. */
export function plazaStep(b, ev) {
  const z = b.plaza;
  if (!z) return;
  if (b.tick % 6 === 0) {
    const n = [0, 0];
    for (const u of b.units) if (taker(u) && u.x >= z.x0 && u.x <= z.x1 && u.y >= z.y0 && u.y <= z.y1) n[u.team]++;
    const locked = b.tick < z.lock;
    z.both = !locked && n[0] > 0 && n[1] > 0;
    const side = n[0] > 0 ? 0 : n[1] > 0 ? 1 : -1;
    if (locked || z.both || side < 0) { /* nothing moves */ }
    else if (side === z.own) { z.take = -1; z.p = 0; } // the holder is back: what the other side had begun is lost
    else {
      if (z.take !== side) { z.take = side; z.p = 0; }
      z.p += (6 * DT) / Math.max(PLAZA.fast, PLAZA.secs / n[side]);
      if (z.p >= 1 - 1e-9) {
        z.own = side; z.take = -1; z.p = 0; z.lock = b.tick + Math.round(PLAZA.lock / DT);
        ev.push({ k: "plaza", team: side, x: (z.x0 + z.x1) / 2, y: (z.y0 + z.y1) / 2 });
      }
    }
    boonStep(b);
  }
  b.holder = z.own < 0 ? null : z.own;
  b.bonusOf = [z.own === 0, z.own === 1];
  if (b.tick % Math.round(1 / DT) === 0) for (const u of b.units) if (b.boon[u.team].heal && !u.dead && !u.home && !u.empty && !(u.cons > 0) && u.hp > 0 && u.hp < u.mh && !u.bld) u.hp = Math.min(u.mh, u.hp + BOON.heal);
}

/** Who holds the hospital and the bazaar; the price of the bazaar's side goes into the same place as the standing price of the mode (research.spot). */
function boonStep(b) {
  const h = b.hz, held = [{ heal: false, cheap: false }, { heal: false, cheap: false }];
  if (h) for (let k = 0; k < h.ids.length; k++) if (h.own[k] >= 0) for (const i of h.mem[k]) { const m = b.city[i].model; if (m === "hospital") held[h.own[k]].heal = true; else if (m === "bazaar") held[h.own[k]].cheap = true; }
  b.boon = held;
  for (const p of playersOf(b)) if (b.research[p]) b.research[p].spot = SQUAD.price * (held[p & 1].cheap ? 1 - BOON.cheap : 1);
}
