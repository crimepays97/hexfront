// Tactic modes per unit (docs/packages/taktik-modi.md): 0 standard, 1 defence, 2 attack (the order of the keys 1/2/3, Ben 21.12.2026). Foundation (P0): constants, who may have a mode, helpers.
// The behaviour itself lives in sim.js/houses.js (package A); the action `tac` in rt.js. A missing `u.tac` means standard.
import { UNITS, WEAPONS } from "./sim.js";
import { ROAD_BOUND } from "./tank-road.js";
import { cityBlocked, cityBox } from "./city.js";

export const TAC = { STD: 0, DEF: 1, ATT: 2, POST: 3, HOLD: 4, TAKE: 5, GUARD: 6, FLEE: 7 }; // GUARD, FLEE (new "Classic" only, Bene 28.12.2026): infantry kneels, stays and reaches 100 further; runs to the base without a shot. // HOLD, TAKE (new "Classic" only): stand until hit (Bene 27.12.2026); conquer the goal the player has chosen (u.to, conquer.js), then fight as usual (Bene 28.12.2026, before that "take the centre"). // POST (new "Classic" only): an order, not a kept mode - the man goes behind a free block (wall.js, u.cov)
/** Wire/field width the fallback line (no town) needs; same value as RT.w, passed by the caller through `b.w` when present. */
const FIELD_W = 11400;

/** The mode of a unit (0 if none set). */
export const tacOf = (u) => u.tac | 0;
/** Valid mode value. */
export const tacMode = (m) => m === 0 || m === 1 || m === 2;
/** The strategies of the new "Classic" only. */
export const tacAlt = (m) => m === TAC.POST || (m >= TAC.HOLD && m <= TAC.FLEE);

/** The strategies a player can choose, in the order of the keys 1, 2, 3 ...: the new "Classic" has no town control (Bene 27.12.2026). */
export const stratsOf = (alt) => (alt ? [TAC.STD, TAC.ATT, TAC.POST, TAC.HOLD, TAC.TAKE, TAC.GUARD, TAC.FLEE] : [TAC.STD, TAC.DEF, TAC.ATT]);
/** May this match have the strategy m? */
export const stratOk = (b, m) => stratsOf(b.alt).includes(m);

/** May this unit have a tactic mode? False for emplacements, camps, wire, tunnels, support trucks, bombers, the Cartel's special units, garrisoned/roof/estate units, units under construction, empty vehicles. */
export function tacOk(u) {
  if (!u || u.dead || u.home) return false;
  const d = UNITS[u.t];
  if (!d) return false;
  if (d.bld || d.immobile || d.camp || d.wire || d.tunnel || d.shelter || d.support || d.bomber) return false;
  if (u.t === "bsv") return false;
  const w = WEAPONS[u.w];
  if (w && (w.smug || w.extort || w.boss)) return false;
  if (u.w === "grb") return false; // the tunnel digger
  if (u.esc !== undefined) return false; // guard of the boss
  if (u.gar !== undefined || u.roof !== undefined || u.est !== undefined) return false;
  if (u.cons > 0 || u.empty) return false;
  return true;
}

/** May THIS unit have the strategy m? The defensive stance is for soldiers on foot. */
export const tacFits = (m, u) => tacOk(u) && (m === TAC.GUARD ? u.t === "sol" && u.w !== "gur" : m === TAC.TAKE ? !(UNITS[u.t].armor && !UNITS[u.t].air) || ROAD_BOUND.has(u.t) : true); // "conquer": of the ground vehicles only the tanks, which drive round the goal (Bene 31.12.2026)
/** The defensive stance reaches this much further; the retreat ends this far from the own end. */
export const GUARD_RANGE = 100, HOME_LINE = 300;
export const tacReach = (b, u) => (b.alt && u.tac === TAC.GUARD && tacFits(TAC.GUARD, u) ? GUARD_RANGE : 0);

/** New "Classic": units with the strategy attack are this much faster, on the march as well (Bene 27.12.2026). */
export const ATTACK_SPEED = 0.1;
export const tacRush = (b, u) => (b.alt && u.tac === TAC.ATT && tacOk(u) ? 1 + ATTACK_SPEED : 1);

/** x of the defence line of a team: the edge of the town facing the enemy (60 inside); without a town the middle line (150 on the own side). */
export function defenseLine(b, team) {
  const w = b.w ?? FIELD_W;
  if (b.city?.length) {
    const box = cityBox(b.city);
    return team === 0 ? box.x1 - 60 : box.x0 + 60;
  }
  return team === 0 ? w / 2 - 150 : w / 2 + 150;
}

const MID = new Set(["kol", "zar", "shm", "plz", "lob", "btr", "pkr", "apc", "mini"]);
const LIGHT = new Set(["tgr", "hmr", "tec", "nar", "pkr"]);
const ROCKET = new Set(["bab", "vol", "dar"]);
/** How far in front of the defence line (towards the enemy) a unit stands: infantry 0, light vehicles +150, tanks +350, Mastodon +300, rocket launchers -300. */
export function tacDepth(u) {
  const t = u.t, d = UNITS[t];
  if (ROCKET.has(t)) return -300;
  if (t === "mas") return 300;
  if (MID.has(t)) return 350;
  if (LIGHT.has(t) || d?.light) return 150;
  return 0;
}

// ---- defence area (Ben 22.12.2026): instead of one line the defenders spread over an area behind the town edge, each with a place that looks out on the open field ----
/** x of the front edge of the town (the very edge the line lies 60 inside of). */
export const tacEdge = (b, team) => defenseLine(b, team) + (team === 0 ? 1 : -1) * 60;
/** Integer hash to [0,1): the scatter of the places is decided by the unit id and a counter only (no random numbers: the simulation stays deterministic). */
export function tacHash(a, n) {
  let h = Math.imul((a | 0) + 0x9e3779b9, 0x85ebca6b) ^ Math.imul((n | 0) + 0x7f4a7c15, 0xc2b2ae35);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
/** How far BEHIND the town edge a defender stands (min, max; negative = in front of the edge): infantry in the area 230..430, light vehicles 80..230, tanks and heavy vehicles at the edge with a free field of fire, rocket/missile launchers well back. */
export function tacBand(u) {
  const t = u.t, d = UNITS[t];
  if (ROCKET.has(t) || d?.scud || d?.rockets || d?.min) return [560, 720];
  if (t === "mas" || MID.has(t)) return [-120, 30];
  if (LIGHT.has(t) || d?.light) return [80, 230];
  return [230, 430];
}
/** Infantry on foot: the only ones that duck into cover and look out (tacBand infantry band). */
export const tacFoot = (u) => { const d = UNITS[u.t]; return !d?.air && !d?.armor && !d?.bike && tacBand(u)[0] === 230; };
/** How many of five sight lines from (x,y) towards the open field in front of the town edge are free of houses (0..5). */
export function tacView(b, x, y, team) {
  if (!b.city?.length) return 5;
  const dir = team === 0 ? 1 : -1, ex = tacEdge(b, team) + dir * 700, H_ = b.ch ?? 5064;
  let n = 0;
  for (const off of [-500, -250, 0, 250, 500]) if (!cityBlocked(b.city, x, y, ex, Math.max(0, Math.min(H_, y + off)), 8)) n++;
  return n;
}
export const VIEW_OK = 3, VIEW_COVER = 1; // a place "sees the field" with at least 3 of 5 lines free; a cover place has at most 1
