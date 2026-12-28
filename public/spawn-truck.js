// spawn-truck.js - the "Spawn-LKW" (card `spw`, docs/features/spawn-lkw.md): a truck that can be set up as a second spawn point. Pure rules, shared by browsers, server and tests.
// Only in the new "Classic" (b.alt). It follows the own army by itself (supportStep in sim.js), never past the middle of the field. Set up, it stands; small units of a squad
// come out behind it, everything else still comes from the base.
// On the truck: u.stn 0/undefined drives, 1 is being set up, 2 open, 3 is being packed up; u.stt: tick at which 1 or 3 ends; u.stx/u.sty: where it stands; u.spq, u.spt: places used, and the tick from which they count.
import { UNITS } from "./sim.js";
import { tierIn, placesOf } from "./rt-cards.js";
import { own } from "./estate.js";

export const SPW = {
  up: 8 * 60, down: 4 * 60, // ticks to set it up and to pack it up
  foe: 900, // no enemy closer than this: neither for setting up nor for spawning (also its card's `r`, so that the ring shows it)
  places: 10, every: 20 * 60, // deployment points that may come out in 20 s, counted from the first unit
  tier: 2, // nothing above this tier
  lock: 90 * 60, // after a loss the next one can be ordered after 90 s
  behind: 90, // the first row stands this far behind it
  sight: 420, // set up, the enemy sees it and the ground around it through his fog
};
const FACE = (u) => (u.team === 0 ? 1 : -1), alive = (u) => !u.dead && !u.home && u.hp > 0;

/** The truck of a player, or null. */
export const truckOf = (b, p) => b.units.find((u) => u.t === "spw" && own(u) === p && alive(u)) ?? null;
/** Ticks until a player may order the next truck. */
export const truckLock = (b, p) => Math.max(0, (b.spwLock?.[p] ?? 0) - b.tick);
/** Is an enemy who can fight too close to it? */
export function truckFoe(b, u) {
  for (const e of b.units) {
    if (e.team === u.team || !alive(e) || e.empty || e.cons > 0) continue;
    const d = UNITS[e.t];
    if ((d.immobile || d.bld) && !(d.d > 0)) continue; // sandbags, wire, tunnels
    if ((e.x - u.x) ** 2 + (e.y - u.y) ** 2 < SPW.foe * SPW.foe) return true;
  }
  return false;
}
/** Why the truck cannot be set up where it stands, or null. */
export const truckBar = (b, u) => ((u.x - b.w / 2) * FACE(u) > 0 ? "spwfar" : truckFoe(b, u) ? "spwfoe" : null);

/** The order { type: "truck", id, on }: set it up here, or pack it up. */
export function truckApply(b, p, a) {
  const u = b.units.find((q) => q.id === a.id);
  if (!b.alt || !u || u.t !== "spw" || own(u) !== p || !alive(u)) return "bad";
  const st = u.stn | 0;
  if (a.on) {
    if (st) return st === 3 ? "bad" : null;
    const err = truckBar(b, u);
    if (err) return err;
  } else if (st !== 1 && st !== 2) return st ? null : "bad";
  if (b.pv) return null; // the preview shares the units with the match: only check
  u.stn = a.on ? 1 : 3; u.stt = b.tick + (a.on ? SPW.up : SPW.down);
  if (a.on) { u.stx = u.x; u.sty = u.y; }
  return null;
}

/** Places still free at the truck now, and the ticks until all of them are free again (0: they are). */
export function truckRoom(b, u) {
  const left = u.spt === undefined ? 0 : u.spt + SPW.every - b.tick;
  return left > 0 ? { free: SPW.places - u.spq, left } : { free: SPW.places, left: 0 };
}
/** The truck new units come out at: open, not switched off (b.exitSel -1: the base), no enemy near. */
export function truckOpen(b, p) {
  const u = truckOf(b, p);
  return u && u.stn === 2 && b.exitSel?.[p] !== -1 && !truckFoe(b, u) ? u : null;
}
/** Which cards of a squad come out at the truck (up to its free places, in the order of `keys`) and which at the base. */
export function truckSplit(b, u, units, keys) {
  const front = {}, base = { ...units };
  let { free } = truckRoom(b, u), used = 0;
  for (const k of keys) {
    if (k === "spw" || tierIn(k, true) > SPW.tier) continue;
    const n = Math.min(units[k] ?? 0, Math.floor(free / placesOf(k, true)));
    if (n < 1) continue;
    front[k] = n; free -= n * placesOf(k, true); used += n * placesOf(k, true);
    if (base[k] === n) delete base[k]; else base[k] -= n;
  }
  return { front, base, used };
}
/** Books the places. */
export function truckUse(b, u, used) {
  if (!truckRoom(b, u).left) { u.spt = b.tick; u.spq = 0; }
  u.spq += used;
}

/** Once per step: setting up and packing up end, a standing truck cannot be pushed away, a loss starts the wait for the next one. */
export function truckStep(b, ev) {
  const have = b.money.map(() => null);
  for (const u of b.units) {
    if (u.t !== "spw" || !alive(u)) continue;
    const p = own(u); have[p] = u.id;
    if (!u.stn) continue;
    u.x = u.stx; u.y = u.sty;
    if (u.stt > b.tick || u.stn === 2) continue;
    if (u.stn === 1) {
      u.stn = 2;
      b.exitSel = b.money.map((_, i) => (i === p ? u.id : b.exitSel?.[i] ?? null)); // it was set up to be used
      ev.push({ k: "truckup", u });
    } else u.stn = 0;
  }
  if (b.spwHad) for (const p of have.keys()) if (b.spwHad[p] !== null && have[p] !== b.spwHad[p]) b.spwLock = b.money.map((_, i) => (i === p ? b.tick + SPW.lock : b.spwLock?.[i] ?? 0));
  b.spwHad = have;
}
/** How far it is set up, 0..1 (drawing). */
export const truckShape = (u, tick) => (u.stn === 2 ? 1 : u.stn === 1 ? 1 - Math.max(0, u.stt - tick) / SPW.up : u.stn === 3 ? Math.max(0, u.stt - tick) / SPW.down : 0);
