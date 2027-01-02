// conquer.js - what the strategy "conquer" (tactics.js TAC.TAKE, new "Classic" only, Bene 28.12.2026, docs/features/erobern-714.md) can be sent to: the square, the hospital, the bazaar,
// the filling stations, the radio masts and the supply crate from the moment its place is known. Every other house can be a goal too (Bene 30.12.2026): it is chosen with a click on it
// and carries no arrow (goalsOf lists only the marked goals, there are a hundred houses). Since 31.12.2026 (Bene) it is not the single house but its block (blocks.js): the units
// share out its houses. Pure rules; how a unit walks there: sim.js goalStep.
import { HOUSE, houseGap, houseIn, houseArea } from "./houses.js";
import { areaIn } from "./take-area.js";
import { postR } from "./outpost.js";
import { PROBE } from "./probe.js";
import { BOONS } from "./boons.js";
import { blocksOf } from "./blocks.js";

/** The name of a goal in an order: sq the square, p<n> a post, h<n> a house complex, b<n> a block of houses, d<tick> the crate that lands at this tick (so an order never slips over to the next one). */
export const goalId = (v) => typeof v === "string" && /^(sq|[phb]\d{1,4}|d\d{1,7})$/.test(v);

/** An ordinary house (not the hospital or the bazaar): it is taken as part of its block, never by name. */
export const plainHouse = (b, k) => { const bon = b.hz?.bon?.[k]; return !bon || !!BOONS[bon].small; };
/** The blocks of this match (blocks.js). */
export const blocks = (b) => blocksOf(b, (k) => plainHouse(b, k));
const block = (b, n) => {
  const bl = blocks(b).list[n];
  if (!bl) return null;
  const q = bl.q, own = bl.ks.every((k) => b.hz.own[k] === b.hz.own[bl.ks[0]]) ? b.hz.own[bl.ks[0]] : -1;
  return { id: "b" + n, kind: "block", ks: bl.ks, x: (q[0] + q[1]) / 2, y: (q[2] + q[3]) / 2, own, x0: q[0], x1: q[1], y0: q[2], y1: q[3] };
};
/** The block of a house as a goal, or null (no ordinary house, or the whole block is side's already). */
export function blockGoalOf(b, side, k) {
  const n = blocks(b).of.get(k), g = n === undefined ? null : block(b, n);
  return g && g.own !== side ? g : null;
}
const house = (b, k) => {
  const mem = b.hz?.mem[k], bon = b.hz?.bon?.[k], kind = mem && (bon && !BOONS[bon].small ? bon : "house"), q = kind && b.hz.bb[k];
  const ar = q && houseArea(b, k); // the map shapes its area (take-area.js)
  return q ? { id: "h" + k, kind, k, x: (q[0] + q[1]) / 2, y: (q[2] + q[3]) / 2, own: b.hz.own[k], x0: q[0], x1: q[1], y0: q[2], y1: q[3], ...(ar ? { ar } : {}) } : null;
};
const round = (id, kind, z, r, own) => ({ id, kind, x: z.x, y: z.y, own, r, x0: z.x - r, x1: z.x + r, y0: z.y - r, y1: z.y + r });
/** One goal: { id, kind, x, y, own (side, -1 nobody), x0..y1 (its box), r (a round one), k (a house) }, or null when there is none of that name (any more). */
export function targetOf(b, id) {
  if (!goalId(id)) return null;
  const n = +id.slice(1);
  if (id === "sq") { const z = b.plaza; return z ? { id, kind: "square", x: (z.x0 + z.x1) / 2, y: (z.y0 + z.y1) / 2, own: z.own, x0: z.x0, x1: z.x1, y0: z.y0, y1: z.y1 } : null; }
  if (id[0] === "p") { const z = b.posts?.[n]; return z ? { ...round(id, z.kind, z, postR(z), z.own), ...(z.area ? { ar: z.area } : {}) } : null; }
  if (id[0] === "b") return block(b, n);
  if (id[0] === "d") return b.drop?.at === n ? round(id, "crate", b.drop, PROBE.drop.r, -1) : null;
  return house(b, n);
}
/** The residential areas side can send units to (more than one house, not all its own): they are framed while the goal is chosen. */
export const areaGoals = (b, side) => blocks(b).list.map((bl, n) => (bl.ks.length > 1 ? block(b, n) : null)).filter((g) => g && g.own !== side);
/** The area under a point of the field, its streets and yards included (the smaller one where two rectangles meet), or null. */
export const areaAt = (b, side, x, y) => areaGoals(b, side).filter((g) => x >= g.x0 && x <= g.x1 && y >= g.y0 && y <= g.y1).sort((a, c) => (a.x1 - a.x0) * (a.y1 - a.y0) - (c.x1 - c.x0) * (c.y1 - c.y0))[0] ?? null;
/** The marked goals side can send units to now: everything that is there and not its own, without the ordinary houses (those: houseGoalAt, or targetOf by name). */
export function goalsOf(b, side) {
  const ids = [...(b.drop ? ["d" + b.drop.at] : []), ...(b.hz?.mem ?? []).flatMap((_, k) => (house(b, k)?.kind !== "house" ? ["h" + k] : [])), ...(b.posts ?? []).map((_, i) => "p" + i), "sq"];
  return ids.map((id) => targetOf(b, id)).filter((g) => g && g.own !== side);
}
/** Does a unit at (x, y) count as standing at the goal? The same areas in which it is taken. */
export const atGoal = (b, g, x, y) => (g.k !== undefined ? houseIn(b, g.k, x, y) : g.ar ? areaIn(g.ar, x, y) : g.ks ? x >= g.x0 - HOUSE.zone && x <= g.x1 + HOUSE.zone && y >= g.y0 - HOUSE.zone && y <= g.y1 + HOUSE.zone : g.r ? (x - g.x) ** 2 + (y - g.y) ** 2 <= g.r * g.r : x >= g.x0 && x <= g.x1 && y >= g.y0 && y <= g.y1);
/** The goal under a point of the field (the crate first: it can lie on the square), or null. */
export const goalAt = (b, side, x, y) => goalsOf(b, side).find((g) => atGoal(b, g, x, y)) ?? houseGoalAt(b, side, x, y);
/** The house under this point (the nearest wall wins) as a goal: an ordinary house stands for its block; null when side has it all already. */
export function houseGoalAt(b, side, x, y) {
  let best = null, gap = HOUSE.zone;
  (b.hz?.mem ?? []).forEach((_, k) => { if (b.hz.own[k] === side && !plainHouse(b, k)) return; const q = b.hz.bb[k]; if (x < q[0] - gap || x > q[1] + gap || y < q[2] - gap || y > q[3] + gap) return; const d = houseGap(b, k, x, y); if (d <= gap) { gap = d; best = k; } });
  return best === null ? null : plainHouse(b, best) ? blockGoalOf(b, side, best) : house(b, best);
}

/** After the rules of the places: who had a goal that is taken now, or gone (the crate), fights as usual again; the same for the order for new units. */
export function conquerStep(b) {
  if (!b.alt) return;
  const seen = {}, over = (id, side) => (seen[id + "/" + side] ??= ((g) => !g || g.own === side)(targetOf(b, id)));
  for (const u of b.units) if (u.to !== undefined && (u.tac !== 5 || over(u.to, u.team))) { if (u.tac === 5) u.tac = 0; u.to = u.tq = undefined; u.at = false; }
  b.tacTo?.forEach((id, p) => { if (id && (b.tacNext[p] !== 5 || over(id, p & 1))) { if (b.tacNext[p] === 5) b.tacNext[p] = 0; b.tacTo[p] = null; } });
}
