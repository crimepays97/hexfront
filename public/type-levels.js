// type-levels.js - levels of unit types in the new "Classic" (docs/features/classic-alternativ.md, Bene 26.12.2026). Pure rules, only in a match with b.alt.
// b.tx[player][card] = worth in $ collected for this type; b.research[player].ul[card] = its level (2 or 3), next to `spot`, because every price asks there (rt-cards.js unitPrice).
import { UNIT_CARDS, cardPrice, unitPrice } from "./rt-cards.js";
import { XP, xlOf } from "./xp.js";
import { FORT_KINDS } from "./sim.js";
import { ALT_RES } from "./squad.js";

const NONE = new Set(["bos", "med", "rad", "spw"]); // the boss and the two trucks without a weapon stay on level I
export const hasLevels = (key) => UNIT_CARDS.includes(key) && !NONE.has(key);
export const levelOf = (b, p, key) => b.research?.[p]?.ul?.[key] ?? 1;
/** The price of a card without research, bazaar and level: the fixed measure for XP and for the price of a level. */
export const baseOf = (key, fac) => unitPrice(key, fac, ALT_RES);
/** What a unit is worth when it falls. The recruits of one card share its price; emplacements count by their price; what was never paid for is worth nothing. */
export function worthOf(b, u) {
  const p = u.own ?? u.team;
  if (UNIT_CARDS.includes(u.card) && u.card !== "bos") return baseOf(u.card, b.factions?.[p]) / (u.card === "rek" ? (b.research[p].wehr ? 3 : 2) : 1);
  return FORT_KINDS.has(u.t) ? u.paid ?? cardPrice(u.t) : 0;
}
/** XP needed for a level and what it costs right now (all in the display unit XP and in $). */
export const needOf = (key, fac, lv) => Math.round((XP.steps[lv - 1] * baseOf(key, fac)) / XP.per);
export function levelCost(key, fac, lv, others = 0) { return Math.round((XP.buy[lv - 1] * baseOf(key, fac) * (1 + XP.grow * others)) / 1000) * 1000; }
/** Everything a window shows about a type: { lv, xp, from, next, cost, ready }. next = null on the highest level. */
export function typeInfo(b, p, key) {
  const r = b.research[p], fac = b.factions?.[p], lv = levelOf(b, p, key), xp = Math.floor((b.tx?.[p]?.[key] ?? 0) / XP.per + 1e-6), top = lv >= XP.steps.length;
  const next = top ? null : needOf(key, fac, lv + 1), others = Object.keys(r.ul ?? {}).filter((k) => k !== key).length;
  return { lv, xp, from: needOf(key, fac, lv), next, cost: top ? null : levelCost(key, fac, lv + 1, others), ready: !top && xp >= next };
}
/** The order { type: "lvup", key }: pays for the next level of a type. The units themselves follow in typeStep, so that the preview never touches them. */
export function levelBuy(b, p, key) {
  if (!b.alt || !hasLevels(key)) return "bad";
  const i = typeInfo(b, p, key);
  if (i.next === null) return "bad";
  if (!i.ready) return "xp";
  if (b.money[p] < i.cost) return "money";
  b.money[p] -= i.cost;
  b.research = b.research.map((r, k) => (k === p ? { ...r, ul: { ...r.ul, [key]: i.lv + 1 } } : r)); // new objects: rtPreview works on a shallow copy
  return null;
}
/** Adds worth in $ to a type (kills, losses, and the money the Cartel's couriers and racketeers bring in). */
export function gain(b, p, key, v) {
  if (!b.tx || !(v > 0) || !hasLevels(key)) return;
  b.tx[p][key] = (b.tx[p][key] ?? 0) + v;
}
/** Sets a unit on the level of its type. fresh: it just appears, with full health; else its greatest health grows and it is NOT healed (Bene). */
export function toLevel(b, u, fresh) {
  const lv = levelOf(b, u.own ?? u.team, u.card), was = xlOf(u);
  if (lv <= was) return false;
  const mh = (u.mh * (1 + XP.hp * (lv - 1))) / (1 + XP.hp * (was - 1));
  if (fresh) u.hp *= mh / u.mh;
  u.mh = mh; u.xl = lv;
  (b.stat[u.id] ??= { dmg: 0, kills: 0 }).lv = lv; // damage() in sim.js looks here
  return true;
}
/** Ten times a second: the fallen are counted once, the units in the field follow the level of their type, and who has enough kills gets his name. */
export function typeStep(b, ev) {
  let by = null;
  for (const u of b.units) {
    if (u.dead && !u.home && !u.xpd) {
      u.xpd = 1;
      const v = worthOf(b, u);
      if (v) {
        gain(b, u.own ?? u.team, u.card, v * XP.loss);
        by ??= new Map(b.units.map((o) => [o.id, o]));
        const k = by.get(u.killer);
        if (k && k.team !== u.team) gain(b, k.own ?? k.team, k.card, v);
      }
    }
    if (u.dead || u.home || u.born === undefined || !hasLevels(u.card)) continue;
    if (toLevel(b, u)) ev.push({ k: "lvl", u, team: u.team, lv: u.xl, x: u.x, y: u.y });
    if (!u.nm && (b.stat[u.id]?.kills ?? 0) >= XP.name) { u.nm = 1; ev.push({ k: "named", u, team: u.team, x: u.x, y: u.y }); }
  }
}
