// recruit-house.js - the recruiting house of La Familia (Bene 27.12.2026, docs/features/karte-rekrutierungshaus-708.md): a held house is turned into the new spawn point. Pure rules, shared by server, browsers and tests.
// Only in the new "Classic". It is a unit (`wrb`, the `shelter` kind of the boss hideout: 2000 HP, enemies attack it like the hideout) on the roof of its house. While it stands the house cannot be taken, only
// shot at; destroyed, the spawn point is gone and the house is an ordinary one again. One per player: a new one takes the place of the old one. b.rec: per player { i: building, k: house, id: unit } or null.
import { simUnit } from "./sim.js";
import { houseTop } from "./city.js";
import { own } from "./estate.js";
import { topBox } from "./house-up.js";

export const REC = { price: 500_000, build: 300, gap: 40 }; // build: ticks (5 s like every emplacement); gap: the first row comes out this far behind the wall
const ROOF = ["mor", "mg", "pak", "pool", "depot"];

/** Does house k carry a recruiting house? */
export const recAt = (b, k) => !!b.rec?.some((r) => r && r.k === k);
/** The recruiting house of a player (its unit), or null. */
export const recOf = (b, p) => { const r = b.rec?.[p]; return r ? b.units.find((u) => u.id === r.id && !u.dead && u.hp > 0) ?? null : null; };

/** Why house k (building i) cannot become one, or null. `has`: what the building carries already. */
export function recCheck(b, p, i, k, has) {
  if (!b.alt) return "bad";
  if (b.factions?.[p] !== "cartel") return "faction";
  if (recAt(b, k) || has.wrb) return "built";
  const boss = (u) => (u.cargo && u.ck === k) || u.bk === k;
  if (b.city[i].model || ROOF.some((q) => has[q]) || b.hz.inside?.some((s) => s?.k === k) || b.units.some((u) => !u.dead && boss(u))) return "recplace";
  return null;
}
/** The order becomes real: the old one goes, the new one is built up. */
export function recBuild(b, p, team, i, k) {
  const c = b.city[i], t = topBox(c), old = b.rec?.[p];
  if (old) b.units = b.units.filter((u) => u.id !== old.id);
  const u = simUnit(b, { id: b.nid++, t: "wrb", team, own: b.duo ? p : undefined, x: c.x, y: c.y, a: team === 0 ? 0 : Math.PI }, 0);
  u.rz = houseTop(c); u.cons = REC.build;
  u.hd = [c.hw, c.hh, t.x - c.x, t.y - c.y, t.hw, t.hh]; // the measures of its house, for the model
  b.units.push(u);
  b.rec = b.money.map((_, q) => (q === p ? { i, k, id: u.id } : b.rec?.[q] ?? null));
  b.exitSel = b.money.map((_, q) => (q === p ? u.id : b.exitSel?.[q] ?? null)); // it was built to be used
}
/** Once per step: a house that fell takes it along; destroyed, the place is free again. */
export function recStep(b, ev) {
  if (!b.rec) return;
  for (const [p, r] of b.rec.entries()) {
    if (!r) continue;
    const u = b.units.find((q) => q.id === r.id);
    if (u && !u.dead && (b.city[r.i].dead || b.hz.own[r.k] !== (p & 1))) u.hp = 0;
    if (u && !u.dead && u.hp > 0) continue;
    b.rec = b.rec.map((q, i) => (i === p ? null : q));
    ev.push({ k: "recdown", team: p & 1, own: p, x: b.city[r.i].x, y: b.city[r.i].y });
  }
}
/** Where the first row comes out: behind the wall towards the own end. */
export const recDoor = (b, u) => { const r = b.rec?.[own(u)], c = r && b.city[r.i]; return { x: u.x - (u.team === 0 ? 1 : -1) * ((c ? c.hw : 0) + REC.gap), y: u.y }; };
/** The measures of its house for the model, in model units (`scale`: field units per model unit, `lift`: height of the roof as it is drawn, field units). */
export function recruitLook(u, scale, lift) {
  if (!u.hd) return "";
  const [w, d, tx, ty, tw, td] = u.hd, s = u.team === 0 ? 1 : -1, r = (v) => Math.round((v / scale) * 10) / 10;
  return [r(w), r(d), r(lift), r(tx * s), r(ty * s), r(tw), r(td)].join("_");
}
