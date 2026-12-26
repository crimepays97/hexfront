// probe-army.js - two more parts of the mode Classic (docs/features/probe-abwurf-akte.md): the instant order ("Sofortbefehl") and the veterans. Pure rules.
// Only runs in a match with b.probe: b.now holds the instant orders of each player, u.vet marks a veteran.
import { placesOf, unitOpen, unitPrice, unitChips, unitScrap, needsJunta, TIER } from "./rt-cards.js";
import { pointsMult } from "./probe.js";
import { XP, rankOf, xlOf } from "./xp.js";
import { UNITS } from "./sim.js";
import { FORT_KINDS } from "./sim.js";

export const NOW = { share: 0.25, places: 5 }; // part of the price of the card; places of the order one wave may bring on top (a tier IV card does not fit)
export const VET = { kills: 5, max: 5, points: 25 }; // kills that make a veteran, how many a side has at once, points for the enemy who destroys one (times the act)

/** What one instant order costs. */
export const nowCost = (b, p, key) => { const f = b.factions?.[p], r = b.research?.[p], q = (v) => Math.ceil(v * NOW.share); return { m: q(unitPrice(key, f, r)), c: q(unitChips(key, f, r)), s: q(unitScrap(key, f, r)) }; };
export const nowPlaces = (b, p) => (b.now?.[p] ?? []).reduce((a, o) => a + placesOf(o.key), 0);
export const nowCount = (b, p) => { const n = {}; for (const o of b.now?.[p] ?? []) n[o.key] = (n[o.key] ?? 0) + 1; return n; };

/** The order { type: "now", key, d }: d 1 books the unit for the next wave, -1 takes it back for all it cost. */
export function nowApply(b, p, a) {
  if (!b.now) return "bad";
  const list = b.now[p], put = (l) => { b.now = b.now.map((v, i) => (i === p ? l : v)); }; // a new array: rtPreview works on a shallow copy
  if (a.d === -1) {
    const i = list.findLastIndex((o) => o.key === a.key);
    if (i < 0) return "bad";
    b.money[p] += list[i].m; b.chips[p] += list[i].c; b.scrap[p] += list[i].s;
    put(list.filter((_, k) => k !== i));
    return null;
  }
  if (a.key === "bos" || !unitOpen(a.key, b.factions?.[p])) return "faction";
  if (needsJunta(a.key, b.factions?.[p], b.research?.[p])) return "junta";
  if (nowPlaces(b, p) + placesOf(a.key) > NOW.places) return "nowfull";
  const c = nowCost(b, p, a.key);
  if (b.money[p] < c.m) return "money";
  if (b.chips[p] < c.c) return "chips";
  if (b.scrap[p] < c.s) return "scrap";
  b.money[p] -= c.m; b.chips[p] -= c.c; b.scrap[p] -= c.s;
  put([...list, { key: a.key, ...c }]);
  return null;
}
/** The order of this wave: the standing one and what was called for once; that part is used up. */
export function nowWave(b, p) {
  if (!b.now?.[p].length) return b.queue[p];
  const q = { ...b.queue[p] };
  for (const [k, n] of Object.entries(nowCount(b, p))) q[k] = (q[k] ?? 0) + n;
  b.now = b.now.map((v, i) => (i === p ? [] : v));
  return q;
}

/** Ten times a second: who has enough kills becomes a veteran while there is room; a destroyed one pays the enemy. */
export function vetStep(b, ev) {
  if (!b.probe || b.tick % 6 !== 0) return;
  if (b.alt) return xpStep(b, ev); // the new "Classic" has levels instead of veterans
  const n = [0, 0];
  for (const u of b.units) {
    if (!u.vet || u.home) continue;
    if (!u.dead) { n[u.team]++; continue; }
    if (u.vet === 2) continue;
    u.vet = 2; // paid
    const p = VET.points * pointsMult(b);
    b.town[1 - u.team] += p;
    ev.push({ k: "vetlost", u, team: 1 - u.team, pts: p, x: u.x, y: u.y });
  }
  for (const u of b.units) if (u.born !== undefined && !u.vet && !u.dead && !u.home && n[u.team] < VET.max && (b.stat[u.id]?.kills ?? 0) >= VET.kills) { u.vet = 1; n[u.team]++; ev.push({ k: "vet", u, team: u.team, x: u.x, y: u.y }); }
}

/** Ten times a second (new "Classic"): XP from the destroyed enemies; a new level makes the man tougher at once (damage and speed: sim.js). */
function xpStep(b, ev) {
  for (const u of b.units) {
    if (u.born === undefined || u.dead || u.home || FORT_KINDS.has(u.t) || UNITS[u.t].bld || UNITS[u.t].immobile) continue;
    const kills = b.stat[u.id]?.kills ?? 0;
    if (!kills) continue;
    u.xp = kills * XP.perKill;
    const lv = rankOf(u).lv, was = xlOf(u);
    if (lv <= was) continue;
    const mh = (u.mh * (1 + XP.hp * (lv - 1))) / (1 + XP.hp * (was - 1));
    u.hp += mh - u.mh; u.mh = mh; u.xl = lv;
    b.stat[u.id].lv = lv; // damage() in sim.js looks here
    ev.push({ k: "lvl", u, team: u.team, lv, x: u.x, y: u.y });
  }
}

/** What a bot sends once with the money it does not need: the dearest card that fits. */
export function botNow(b, p, budget, rnd) {
  if (!b.now || budget < 250_000) return [];
  const keys = Object.keys(TIER).filter((k) => b.queue[p][k] > 0 && placesOf(k) <= NOW.places - nowPlaces(b, p) && nowCost(b, p, k).m <= budget / 2);
  if (!keys.length) return [];
  const key = keys[Math.floor(rnd() * keys.length)], c = nowCost(b, p, key), out = [];
  for (let left = NOW.places - nowPlaces(b, p), m = budget / 2, ch = b.chips[p], s = b.scrap[p]; left >= placesOf(key) && m >= c.m && ch >= c.c && s >= c.s; left -= placesOf(key), m -= c.m, ch -= c.c, s -= c.s) out.push({ type: "now", key, d: 1 });
  return out;
}
