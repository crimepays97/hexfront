// sit-look.js - reads the state of a match of the new "Classic" and says how much each situation card is worth to each side right now (Bene 27.12.2026). Pure rules, no random numbers.
// situation.js draws with these weights: a card that could do nothing has weight 0 and never comes up; who is far behind gets a card of the group COMEBACK for sure.
import { UNITS, WEAPONS, armorOf } from "./sim.js";
import { cityBox } from "./city.js";
import { cardPrice, TIER, tacOpen } from "./rt-cards.js";

/** Cards that help the side that is behind. They only come up as a side's own card, never on the shared places: the leader would profit as well. */
export const COMEBACK = new Set(["einzug", "leih", "rache", "falle"]);
export const LOOK = {
  far: 0.35, // from this much behind (0 level, 1 hopeless) the own card is always one of COMEBACK
  near: 0.15, // from this much behind the comeback cards grow more likely
  part: { points: 0.45, houses: 0.35, army: 0.3 }, // what "behind" is made of
  floor: { points: 600, houses: 0.3, army: 150_000 }, // differences are measured against at least this much, so that the first minute decides nothing
  calm: 75, // seconds without a house changing hands: a stalemate
};
const clamp = (v, a, z) => Math.max(a, Math.min(z, v));
export const foot = (u) => u.t === "sol" && !WEAPONS[u.w]?.boss;
export const wheels = (u) => { const d = UNITS[u.t]; return !!d.armor && !d.air && !d.bld && !d.immobile; };
const alive = (u) => !u.dead && !u.home && !u.empty && !(u.cons > 0) && u.hp > 0;

/** What each side has: [{ points, houses, army ($), foot, wheels, heavy ($ of the armoured vehicles), town (units in the town), behind (-1..1) }, ...]. */
export function look(b) {
  const box = b.city?.length ? cityBox(b.city) : null, all = b.hz?.ids.length || 1;
  const s = [0, 1].map((t) => ({ points: b.town[t], houses: b.hz?.n?.[t] ?? 0, army: 0, foot: 0, wheels: 0, heavy: 0, town: 0, n: 0 }));
  for (const u of b.units) {
    if (!alive(u) || u.born === undefined || !u.card) continue;
    const m = s[u.team], v = cardPrice(u.card) / (u.card === "rek" ? 2 : 1);
    m.n++; m.army += v;
    if (foot(u)) m.foot++; else if (wheels(u)) { m.wheels++; if (armorOf(u.t) >= 10) m.heavy += v; }
    if (box && u.x > box.x0 && u.x < box.x1 && !UNITS[u.t].air) m.town++;
  }
  const gap = (k, t, floor) => (s[1 - t][k] - s[t][k]) / Math.max(s[0][k], s[1][k], floor), P = LOOK.part, F = LOOK.floor;
  for (const t of [0, 1]) s[t].behind = clamp(P.points * gap("points", t, F.points) + P.houses * gap("houses", t, F.houses * all) + P.army * gap("army", t, F.army), -1, 1);
  s.all = all;
  s.calm = b.sit?.moved ? (b.tick - b.sit.moved) / 60 : 0; // seconds since a house last changed hands
  return s;
}
/** A moment that asks for cards: a side is far behind, a K.O. is running, or nothing moves any more. */
export const moment = (b, s = look(b)) => !!b.ko || Math.abs(s[0].behind) >= LOOK.far || s.calm >= LOOK.calm;

/** How much card k is worth to side t now: 0 = could do nothing, about 1 = fits, more = just right. s = look(b). */
export function worth(b, t, k, s) {
  const m = s[t], e = s[1 - t], lag = Math.max(0, m.behind), lead = Math.max(0, -m.behind), held = m.houses / s.all;
  switch (k) {
    // the cards of Classic that work without a standing order
    case "grab": return m.n ? 0.4 + (1 - held) * 0.8 : 0;
    case "red": return m.houses || e.houses ? 0.3 + held + lead : 0;
    case "bounty": return e.heavy > 0 ? 0.5 + Math.min(1, e.heavy / 400_000) : 0;
    case "third": return (b.tactics?.[t] ? ["strike", "emp", "gunship", "nuke"].some((x) => !b.tactics[t].includes(x) && tacOpen(x, b.factions?.[t])) : false) ? 0.7 : 0;
    case "salvage": return m.wheels ? 0.3 + Math.min(1, m.wheels / 6) : 0;
    // those of 27.12.2026
    case "chef": return 0.7 + lead * 0.8; // giving up income for later suits the one who is not under pressure
    case "keil": return m.wheels >= 3 ? 0.4 + Math.min(1.2, m.wheels / 8) : 0;
    case "wette": return b.money[t] >= 60_000 && s.all > 1 ? (Math.abs(m.houses - e.houses) <= s.all * 0.25 ? 1 : 0.35) : 0; // most exciting when it is close
    case "steuer": return m.houses >= 3 ? 0.4 + held * 1.4 : 0;
    case "pipe": return b.oilLv?.[1 - t] > 0 ? 0.5 + 0.2 * Math.max(0, b.oilLv[1 - t] - (b.oilLv[t] ?? 0)) : 0;
    case "knacker": return m.foot >= 3 && e.heavy > 0 ? 0.6 + Math.min(1.4, e.heavy / 300_000) : 0;
    case "adler": return m.foot >= 4 ? 0.4 + Math.min(1, m.foot / 20) + (s.calm > 40 ? 0.3 : 0) : 0;
    case "tunnel": return m.houses > 0 ? 0.6 + (s.calm > 40 ? 0.5 : 0) : 0;
    case "trommel": return m.town + e.town >= 8 ? clamp(0.2 + s.calm / 90 + (e.town - m.town) / 20, 0.1, 1.8) : 0; // breaks a stalemate, best for whoever has fewer men in there
    case "platz": return b.plaza && m.n ? 0.7 + (b.plaza.own === t ? 0.2 : 0) : 0;
    // comeback
    case "einzug": return (b.workers?.[t] ?? 0) >= 4 ? 0.3 + (m.foot < 8 ? 0.5 : 0) + lag : 0;
    case "leih": return 0.3 + lag * 2.5;
    case "rache": return m.n >= 5 ? 0.3 + lag * 1.5 : 0;
    case "falle": return m.houses >= 2 ? 0.5 + lag + (e.town > m.town ? 0.3 : 0) : 0;
    default: return 0;
  }
}
/** The weight for the draw of a side's own card: the comeback cards grow with how far it is behind. */
export const ownWeight = (b, t, k, s) => { const lag = s[t].behind; return worth(b, t, k, s) * (COMEBACK.has(k) ? (lag >= LOOK.near ? 1 + 5 * lag : 0.5) : 1); };
