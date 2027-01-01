// plaza.js - Classic Alternativ (Bene 26.12.2026): the big square in the middle of the town, and the two houses that give a bonus. Pure rules.
// The side that stands alone on the square takes it; more units take it faster. Units of both sides: contested, nothing moves. Taken, it is locked for a while;
// its holder gets an income bonus (b.holder, b.bonusOf); more than half of the houses pays one too (halfOf in houses.js), both add up. Holding the hospital or the bazaar (like any house) gives that side a bonus.
import { DT } from "./sim.js";
import { taker } from "./houses.js";
import { playersOf } from "./estate.js";
import { SQUAD } from "./squad.js";
import { BOONS, boonKey, boonSum } from "./boons.js";

export const PLAZA = {
  secs: 30, // one unit alone on the square takes it in this time; n units in secs / n ...
  fast: 5, // ... but never faster than this (chosen by the AI)
  lock: 90, // seconds nobody can take it after it has changed hands
};
export const BOON = { heal: BOONS.hospital.heal, cheap: BOONS.bazaar.cheap, secs: 20 }; // secs: a side has to stand alone at one of the two houses that long to take it (Bene 30.12.2026, before 3 like any house); hospital: HP per second for every unit; bazaar: share taken off every unit price

/** The square of a match (null: none). own: the holder (-1 nobody), take: who is taking it, p: how far (0..1), lock: tick the lock ends, both: units of both sides on it. */
export const makePlaza = (rect) => (rect ? { ...rect, own: -1, take: -1, p: 0, lock: 0, both: false } : null);

/** The bonus houses (boons.js) take longer: h.need (seconds) and h.bon (the key of the bonus of each house or null). A map may give a house a time of its own (houses.js houseSecs), it stays. Once, when the match is made. */
export function bonusHouses(b) {
  const h = b.hz, bon = h?.mem.map((l) => l.map((i) => boonKey(b.city[i])).find(Boolean) ?? null);
  if (bon?.some(Boolean)) { h.bon = bon; h.need = bon.map((m, k) => h.need?.[k] ?? (m ? BOON.secs : null)); b.boon ??= [boonSum([]), boonSum([])]; }
}

/** One tick of the square and of the bonus houses. Called after houseStep. */
export function plazaStep(b, ev) {
  if (b.plaza) squareStep(b, b.plaza, ev);
  if (!b.boon) return;
  if (b.tick % 6 === 0) boonStep(b);
  if (b.tick % Math.round(1 / DT) === 0) for (const u of b.units) { const hp = b.boon[u.team].heal; if (hp && !u.dead && !u.home && !u.empty && !(u.cons > 0) && u.hp > 0 && u.hp < u.mh && !u.bld) u.hp = Math.min(u.mh, u.hp + hp); }
}
function squareStep(b, z, ev) {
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
  }
  b.holder = z.own < 0 ? null : z.own;
  b.bonusOf = [z.own === 0, z.own === 1];
}

/** What each side holds, added up; what lowers a price goes into the same place as the standing price of the mode (research.spot, research.hf), because every price asks there. */
function boonStep(b) {
  const h = b.hz, held = [[], []];
  h?.bon?.forEach((key, k) => { if (key && h.own[k] >= 0) held[h.own[k]].push(key); });
  b.boon = held.map(boonSum);
  for (const p of playersOf(b)) if (b.research[p]) { const q = b.boon[p & 1]; b.research[p].spot = SQUAD.price * (1 - q.cheap); if (q.veh) b.research[p].hf = q.veh; else delete b.research[p].hf; }
}
/** Oil and money a second from the houses of a side (rt.js oilRate, rate). */
export const boonOil = (b, side) => b.boon?.[side]?.oil ?? 0;
export const boonCash = (b, side) => b.boon?.[side]?.cash ?? 0;
