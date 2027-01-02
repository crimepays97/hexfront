// type-levels.js - the commander level and the levels of unit types in the new "Classic" (docs/features/classic-alternativ.md, Bene 26.12.2026). Pure rules, only in a match with b.alt.
// b.cxp[player] = worth in $ all his units collected; b.clv[player] = the commander level already announced; b.research[player].ul[card] = level of a type (2 or 3), next to `spot`, because every price asks there (rt-cards.js unitPrice).
// The free points are not stored: commander level - 1 minus the levels and the stages of the research star bought. The tiers (b.research[player].tr, rt-cards.js tierOf) cost no point.
import { UNIT_CARDS, cardPrice, needsJunta, tierOf, tierShut, tierTop, unitPrice } from "./rt-cards.js";
import { XP, xlOf } from "./xp.js";
import { BOSS, FORT_KINDS } from "./sim.js";
import { bossGain, bossIn } from "./houses.js";
import { ALT_RES } from "./squad.js";
import { sitPoints } from "./situation.js";
import { STAR, STAR_KEYS } from "./research-star.js";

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
/** What the next level of a type costs right now, in $. */
export function levelCost(key, fac, lv, others = 0) { return Math.round(((XP.flat[lv - 1] + XP.buy[lv - 1] * baseOf(key, fac)) * (1 + XP.grow * others)) / 1000) * 1000; }
/** The commander of a player: { lv, xp, from, next (null on the highest level), part (0..1 of the way to the next level), points (free ones) }. */
export function commander(b, p) {
  const v = b.cxp?.[p] ?? 0, S = XP.steps;
  let lv = 1; while (lv < S.length && v >= S[lv]) lv++;
  const from = S[lv - 1], next = S[lv] ?? null, spent = Object.values(b.research?.[p]?.ul ?? {}).reduce((n, l) => n + l - 1, 0) + Object.values(b.research?.[p]?.st ?? {}).reduce((n, l) => n + l, 0);
  return { lv, xp: Math.floor(v / XP.per), from: from / XP.per, next: next === null ? null : next / XP.per, part: next === null ? 1 : (v - from) / (next - from), points: Math.max(0, lv - 1 - spent + sitPoints(b, p)) };
}
/** Everything a window shows about a type: { lv, top, cost, gate, points, ready, wait }. ready = a free point and the commander level for it, money aside; wait = there is a point, only the commander level is missing (Bene 29.12.2026: the card has to say so). */
export function typeInfo(b, p, key) {
  const r = b.research[p], lv = levelOf(b, p, key), top = lv >= XP.top, c = commander(b, p);
  const others = Object.keys(r.ul ?? {}).filter((k) => k !== key).length, gate = top ? null : XP.gate[lv], can = !top && c.points > 0 && !tierShut(key, r) && !needsJunta(key, b.factions?.[p], r); // a locked type cannot be lifted
  return { lv, top, cost: top ? null : levelCost(key, b.factions?.[p], lv + 1, others), gate, points: c.points, ready: can && c.lv >= gate, wait: can && c.lv < gate };
}
/** The order { type: "lvup", key }: takes a point and the money for the next level of a type. The units themselves follow in typeStep, so that the preview never touches them. */
export function levelBuy(b, p, key) {
  if (!b.alt || !hasLevels(key)) return "bad";
  const i = typeInfo(b, p, key);
  if (i.top) return "bad";
  if (tierShut(key, b.research[p])) return "tier";
  if (needsJunta(key, b.factions?.[p], b.research[p])) return "junta";
  if (!i.points) return "point";
  if (!i.ready) return "cmdlv";
  if (b.money[p] < i.cost) return "money";
  b.money[p] -= i.cost;
  b.research = b.research.map((r, k) => (k === p ? { ...r, ul: { ...r.ul, [key]: i.lv + 1 } } : r)); // new objects: rtPreview works on a shallow copy
  return null;
}
/** Everything a window shows about the research star of a player: { points (free ones), used (strands taken), max, strands: [{ key, de, en, unit, sign, values, stage (0 to 3), value (of the stage, 0 without one), next (of the next stage, null at the top), top, open (false: it would be a fifth strand), ready, why ('' | 'bad' | 'strands' | 'point') }] }. */
export function starInfo(b, p) {
  const st = b.research?.[p]?.st ?? {}, used = Object.keys(st).length, points = b.alt ? commander(b, p).points : 0;
  const strands = STAR.list.map((s) => {
    const stage = st[s.key] ?? 0, top = stage >= s.values.length, open = stage > 0 || used < STAR.strands;
    const why = !b.alt || top ? "bad" : !open ? "strands" : points < STAR.points ? "point" : "";
    return { ...s, stage, value: stage ? s.values[stage - 1] : 0, next: top ? null : s.values[stage], top, open, ready: !why, why };
  });
  return { points, used, max: STAR.strands, strands };
}
/** The order { type: "star", key }: takes a point, no money, for the next stage of a strand; it works at once (rt.js and sim.js read b.research[p].st). */
export function starBuy(b, p, key) {
  if (!b.alt || !STAR_KEYS.includes(key)) return "bad";
  const why = starInfo(b, p).strands.find((s) => s.key === key).why;
  if (why) return why;
  b.research = b.research.map((r, k) => (k === p ? { ...r, st: { ...r.st, [key]: (r.st?.[key] ?? 0) + 1 } } : r)); // new objects: rtPreview works on a shallow copy
  return null;
}
/** The tiers of a player: { open: the highest open one, next (null when all are open), cost of it in $ }. */
export const tierInfo = (b, p) => { const open = tierOf(b.research?.[p]), next = open < tierTop(b.factions?.[p]) ? open + 1 : null; return { open, next, cost: next ? XP.tier[next] : null }; };
/** The order { type: "tierup" }: opens the next tier (II, III, IV, in this order) for money alone (XP.tier, Bene 28.12.2026). */
export function tierBuy(b, p) {
  if (!b.alt) return "bad";
  const i = tierInfo(b, p);
  if (!i.next) return "bad";
  if (b.money[p] < i.cost) return "money";
  b.money[p] -= i.cost;
  b.research = b.research.map((r, k) => (k === p ? { ...r, tr: i.next } : r)); // new objects, as in levelBuy
  return null;
}
/** Adds worth in $ to the commander's pot (kills, losses, and a part of the money the Cartel's couriers and racketeers bring in), more while the Cartel boss sits in his hideout. */
export function gain(b, p, v) { if (b.cxp && v > 0) b.cxp[p] += v * XP.gain * (bossIn(b, p) ? 1 + BOSS.xp * bossGain(b, p) : 1) * (1 + (b.boon?.[p & 1]?.xp ?? 0)); }
/** Taking a house or the big square is worth a little, too. `ev`: only the events of this tick. */
export function takeGain(b, ev) { if (b.cxp) for (const e of ev) if (e.k === "take") gain(b, e.team, XP.house); else if (e.k === "plaza") gain(b, e.team, XP.plaza); }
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
/** Ten times a second: the fallen are counted once, a new commander level is announced, and the units in the field follow the level of their type. (No names for kills any more: Bene, 29.12.2026.) */
export function typeStep(b, ev) {
  let by = null;
  for (const u of b.units) {
    if (u.dead && !u.home && !u.xpd) {
      u.xpd = 1;
      const v = worthOf(b, u);
      if (v) {
        if (hasLevels(u.card)) gain(b, u.own ?? u.team, v * XP.loss);
        by ??= new Map(b.units.map((o) => [o.id, o]));
        const k = by.get(u.killer);
        if (k && k.team !== u.team && hasLevels(k.card)) gain(b, k.own ?? k.team, v);
      }
    }
    if (u.dead || u.home || u.born === undefined || !hasLevels(u.card)) continue;
    if (toLevel(b, u)) ev.push({ k: "lvl", u, team: u.team, lv: u.xl, x: u.x, y: u.y });
  }
  for (const p of [0, 1]) { const lv = commander(b, p).lv; if (lv > b.clv[p]) { b.clv[p] = lv; ev.push({ k: "cmd", team: p, lv }); } }
}
