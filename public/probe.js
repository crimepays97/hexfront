// probe.js - the rules of the game mode "Classic": supply drop and rising stakes (docs/features/probe-abwurf-akte.md). Pure rules, shared by browsers and tests.
// Everything here only runs in a match created with `probe: true` (b.probe); without it a match is bit for bit the one it was.
// The switch is a wish of the room (game-room.ts) that only the test system accepts; the live site never sets it.
import { DT, UNITS } from "./sim.js";
import { cityBlocked } from "./city.js";
import { taker } from "./houses.js";

const MIN = 3600; // ticks of a minute

export const PROBE = {
  acts: [{ from: 0, mult: 0.5 }, { from: 8, mult: 1.5 }, { from: 14, mult: 3 }], // minute an act begins, factor on every victory point
  drop: {
    first: 4, every: 3, // minutes: the first crate is on the ground at 4:00, then every 3 minutes
    warn: 80, // seconds before the landing both sides see place and content (a man needs 75 s from the barracks to the middle)
    stay: 90, // seconds it lies there before it is lost
    hold: 5, // seconds a side has to stand alone at it
    r: 130, // how near counts as "at the crate"
    pull: 700, // units without an enemy go to it from this far, when no house is in the way
    edge: 0.15, // it never comes down in the outer 15 % of the width
    room: 70, // free ground round it, to the next wall
    post: 260, // new Classic: at least this far from a filling station or radio mast
  },
  loot: { // what can be inside; the side that takes it gets it at once
    money: { n: 300_000 },
    points: { n: 150 }, // times the factor of the act, like every point
    strike: { n: 500_000 }, // off the price of the next tactical strike (never below 0)
    supply: { oil: 500, chips: 150, scrap: 1000 }, // Nunca Voltar gets scrap in place of chips
    tank: { aegis: "kol", krasny: "zar", cartel: "shm", freedom: "plz" }, // the tier III tank of the faction, once, at the barracks
  },
};
export const LOOT = Object.keys(PROBE.loot);

/** Number of the act (0, 1, 2) at a tick. */
export const actOf = (tick) => PROBE.acts.reduce((n, a, i) => (tick >= a.from * MIN ? i : n), 0);
/** Factor on victory points at this tick: the rising stakes of "Endless Spawn 20s" (1 elsewhere; the new "Classic", b.alt, has none, Bene 26.12.2026). */
export const pointsMult = (b, tick = b.tick) => (b.probe && !b.alt ? PROBE.acts[actOf(tick)].mult : 1);
/** Seconds until the next act, or null in the last one. */
export const nextActIn = (tick) => { const a = PROBE.acts[actOf(tick) + 1]; return a ? (a.from * MIN - tick) * DT : null; };

/** How far along the field (x) the foremost ground unit of a side is; without one its own end. Aircraft, buildings and fixed guns do not count: they cannot fetch the crate. */
function frontX(b, team) {
  let best = team ? b.w : 0;
  for (const u of b.units) {
    const U = UNITS[u.t]; if (u.team !== team || u.dead || u.home || u.empty || u.cons > 0 || U.air || U.bld || U.immobile) continue;
    best = team ? Math.min(best, u.x) : Math.max(best, u.x);
  }
  return best;
}
/** A place with free ground round it. New Classic (b.alt; Bene 29.12.2026): from base to base exactly half way between the foremost units of the two sides at the moment it is announced (both at
 *  home: the middle of the map); in "Endless Spawn 20s" always on the middle line. The place across the field is drawn. */
function placeOf(b) {
  const D = PROBE.drop, x = b.alt ? Math.round(Math.min(b.w, Math.max(0, (frontX(b, 0) + frontX(b, 1)) / 2))) : b.w / 2, lo = b.ch * D.edge, hi = b.ch * (1 - D.edge), spots = [];
  const near = (b.city ?? []).filter((c) => !c.dead && Math.abs(c.x - x) < c.hw + D.room), posts = b.alt ? (b.posts ?? []).filter((z) => Math.abs(z.x - x) < D.post) : [];
  for (let y = lo; y <= hi; y += 20) if (!near.some((c) => Math.abs(c.y - y) < c.hh + D.room) && !posts.some((z) => Math.abs(z.y - y) < D.post)) spots.push(y);
  return { x, y: Math.round(spots.length ? spots[Math.floor(b.rng() * spots.length)] : lo + b.rng() * (hi - lo)) };
}

/** One tick of the crate: announced, landed, taken or lost. `give(team, key)` books the content (rt.js). */
export function dropStep(b, ev, give) {
  if (!b.probe) return;
  const D = PROBE.drop, since = b.tick - (D.first * MIN - Math.round(D.warn / DT));
  if (since >= 0 && since % (D.every * MIN) === 0) {
    const pool = LOOT.filter((k) => k !== b.dropLast), key = pool[Math.floor(b.rng() * pool.length)];
    b.dropLast = key; // never the same content twice in a row
    b.drop = { key, ...placeOf(b), at: b.tick + Math.round(D.warn / DT), ct: -1, cs: 0, both: false };
    ev.push({ k: "dropwarn", x: b.drop.x, y: b.drop.y, key });
  }
  const d = b.drop;
  if (!d || b.tick < d.at) return;
  if (b.tick === d.at) ev.push({ k: "dropland", x: d.x, y: d.y, key: d.key });
  if (b.tick - d.at >= Math.round(D.stay / DT)) { b.drop = null; ev.push({ k: "droplost", x: d.x, y: d.y, key: d.key }); return; }
  if (b.tick % 6 !== 0) return; // like the houses: ten times a second
  const n = [0, 0];
  for (const u of b.units) if ((u.x - d.x) * (u.x - d.x) + (u.y - d.y) * (u.y - d.y) <= D.r * D.r && taker(u)) n[u.team]++;
  d.both = n[0] > 0 && n[1] > 0;
  if (d.both) return; // both there: nothing moves until one side is gone
  const dt = 6 * DT;
  if (!n[0] && !n[1]) { d.cs = Math.max(0, d.cs - dt * 0.5); if (!d.cs) d.ct = -1; return; }
  const t = n[0] ? 0 : 1;
  if (d.ct !== t) { d.ct = t; d.cs = 0; }
  d.cs += dt;
  if (d.cs < D.hold - 1e-6) return;
  b.drop = null;
  give(t, d.key);
  ev.push({ k: "dropget", team: t, x: d.x, y: d.y, key: d.key });
}

/** The way of a unit to the crate, or null. Only from near by and in a free line: whoever is farther away marches on as always, the player steers with the spawn arrow. */
export function dropGoal(b, u) {
  const d = b.drop, D = PROBE.drop;
  if (!d || b.tick < d.at || !taker(u)) return null;
  const dx = u.x - d.x, dy = u.y - d.y, l = Math.sqrt(dx * dx + dy * dy);
  if (l > D.pull) return null;
  if (l <= D.r - 45) return { x: u.x, y: u.y, hold: true };
  if (b.city?.length && cityBlocked(b.city, u.x, u.y, d.x, d.y, 12)) return null;
  return { x: d.x + (dx / l) * (D.r - 60), y: d.y + (dy / l) * (D.r - 60) };
}
