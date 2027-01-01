// House upgrades (docs/packages/haus-ausbau.md): a held house can carry emplacements on its roof (artillery, machine gun nest, anti-tank), take in up to five
// infantrymen as a garrison (rally camp), and be fortified (steel plates, double health). Pure rules, shared by server, browsers and tests.
// The order only books the upgrade (`b.hup`, a new array each time because rtPreview works on a shallow copy); `houseUpStep` makes it real in the next step.
import { Q, UNITS, simUnit } from "./sim.js";
import { priceIn } from "./rt-cards.js";
import { mark, own } from "./estate.js";
import { REC, recAt, recBuild, recCheck } from "./recruit-house.js";
import { gaps, toField, upright } from "./tilt.js";
import { boxesOf } from "./city.js";

export const UP = {
  keys: ["mor", "mg", "pak", "bunker", "pool", "depot", "undepot", "wrb"], // depot: the smugglers' warehouse of the Cartel, one per player (Bene 23.12.2026, V665); undepot gives it up
  depotPrice: 200_000, depotBack: 0.5, // building it, and the share that comes back when it is given up // no rally camp on a house (Ben 17.12.2026); of the three emplacements only ONE per house, the bunker and the pool always on top
  bunkerPrice: 200_000, // steel plates round the façade (Ben 17.12.2026)
  poolPrice: 1_000_000, // a pool on the roof of the Cartel boss's hideout (Bene 20.12.2026): "A pool. Only for the flex." Pure show, no effect on the fight
  bunkerHp: 2, // times the health of the house
  roofRange: 100, // everything on a roof sees and shoots this much further (high ground)
  garrison: 5, // men in one house
  join: 120, // an infantryman this close to the wall of a house with a garrison joins it
  buildTicks: 300, // the same 5 s as every emplacement (RT.buildTicks)
};

/** Price of an upgrade: the card price of the emplacement, or the fixed price of the bunker plates or the pool. */
const FIXED = { bunker: UP.bunkerPrice, pool: UP.poolPrice, depot: UP.depotPrice, undepot: 0, get wrb() { return REC.price; } };
export const upPrice = (key, alt) => FIXED[key] ?? priceIn(key, alt);
/** Is the upgrade an emplacement on the roof (one per house, counts to the limits of the fortifications)? The bunker plates and the pool are not. */
export const isRoofKey = (key) => FIXED[key] === undefined;
/** The smugglers' warehouse of a player: the index of the building, -1 when he has none. It goes with the house: fallen, or taken by the enemy (houseTaken). */
export function depotOf(b, player) {
  const city = b.city;
  if (!city) return -1;
  for (let i = 0; i < city.length; i++) if (city[i].dp === player && !city[i].dead) return i;
  return -1;
}

const lcg = (seed) => { let s = seed >>> 0; return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296; }; // the generator of world-kit.js (the sim must not import the picture)
/** The top roof of a building in field units: its middle, half sizes and height (a kit unit is Q field units, a storey 58, the deck 1.5). From two storeys up the top storey is smaller and
 *  sits against a corner; its place is drawn from the seed in the same order as buildHouse in world-house.js, so everything on the roof stands ON that top roof, not inside the storey. */
export function topBox(c) {
  if (c.cs !== undefined) { const t = topBox(upright(c)), [x, y] = turnedOn(c, t.x, t.y); return { ...t, x, y }; } // a turned house: the roof turns with it
  if (c.east) return { x: c.x, y: c.y, hw: c.hw * 0.7, hh: c.hh * 0.7, z: c.roofZ }; // a building of the town of Vostokgorod: its real roof (map-town.js eastBox)
  if (c.top) return { x: c.x + c.top[0], y: c.y + c.top[1], hw: c.top[2], hh: c.top[3], z: Q * (2 + c.fl * 58 + 1.5) }; // a large building of the map editor names its own roof (map-assets.js)
  const w = (2 * c.hw) / Q - 2, d = (2 * c.hh) / Q - 2;
  let tx = 0, ty = 0, tw = w, td = d;
  if (c.fl >= 2) {
    const r = lcg(c.seed); r(); if (r() >= 0.5) r(); r(); // wall, wall2 (a second pick when it differs), roof colour
    const fw = 0.55 + r() * 0.45, fd = 0.55 + r() * 0.45; tw = w * fw; td = d * fd;
    tx = (w - tw) / 2 * (r() < 0.5 ? -1 : 1) * (fw < 0.99 ? 1 : 0); ty = (d - td) / 2 * (r() < 0.5 ? -1 : 1) * (fd < 0.99 ? 1 : 0);
  }
  return { x: c.x + tx * Q, y: c.y + ty * Q, hw: (tw * Q) / 2, hh: (td * Q) / 2, z: Q * (2 + c.fl * 58 + 1.5) };
}
/** A place given for the house standing straight -> where it lies when the house is turned (tilt.js). */
const turnedOn = (c, x, y) => (c.cs === undefined ? [x, y] : toField(c, x - c.x, y - c.y));
/** Height (field units) of the top roof of a building (what stands on the roof is drawn this high). */
export const roofZ = (c) => topBox(c).z;

/** The index of the complex a building belongs to (-1 for stalls and when there are no houses). */
export function complexOf(b, i) {
  const h = b.hz;
  if (!h || !h.mem) return -1;
  for (let k = 0; k < h.mem.length; k++) if (h.mem[k].includes(i)) return k;
  return -1;
}

/** What the building carries already, pending orders included. */
export function upsOf(b, i) {
  const c = b.city?.[i], has = { ...(c?.up ?? {}) };
  if (c?.bk) has.bunker = 1;
  if (b.rec?.some((r) => r?.i === i)) has.wrb = 1;
  for (const o of b.hup ?? []) if (o.i === i) has[o.key] = 1;
  return has;
}

/** Would this upgrade be accepted? Error code or null (the client uses it to refuse a click). */
export function houseUpCheck(b, team, a) {
  const c = Number.isInteger(a?.i) ? b.city?.[a.i] : null;
  if (!c || c.stall || c.dead || !UP.keys.includes(a.key)) return "bad";
  const k = complexOf(b, a.i);
  if (k < 0 || b.hz.own[k] !== (team & 1)) return "own"; // only houses the own side holds
  const has = upsOf(b, a.i);
  if (a.key === "undepot") return c.dp === team ? null : "bad";
  if (has[a.key]) return "built";
  if (a.key === "wrb") { const no = recCheck(b, team, a.i, k, has); if (no) return no; }
  else if (a.key !== "bunker" && recAt(b, k)) return "recplace"; // its roof and its door are taken
  if (a.key === "depot") {
    if (b.factions?.[team] !== "cartel") return "faction";
    if (depotOf(b, team) >= 0 || (b.hup ?? []).some((o) => o.key === "depot" && own(o) === team)) return "depot"; // one per player
  }
  if (isRoofKey(a.key) && (has.mor || has.mg || has.pak)) return "built"; // one emplacement on the roof
  if (a.key === "pool" && b.hz.inside?.[team]?.k !== k) return "pool"; // only the house that carries the boss's hideout
  if (b.money[team] < upPrice(a.key, b.alt)) return "money";
  return null;
}

/** The place on the roof of an emplacement: the three kinds stand side by side. */
export function roofSpot(c, key) {
  const t = topBox(upright(c)), step = Math.min(34, t.hw * 0.7), n = key === "mor" ? -1 : key === "pak" ? 1 : 0, [x, y] = turnedOn(c, t.x + n * step, t.y);
  return { x, y };
}
/** The place of a man of the garrison (slot 0..4): two rows along the roof. */
export function garrisonSpot(c, slot) {
  const t = topBox(upright(c)), sx = Math.min(24, (t.hw * 0.9) / 2), sy = Math.min(16, t.hh * 0.45), [x, y] = turnedOn(c, t.x + (slot - 2) * sx, t.y + (slot % 2 ? sy : -sy));
  return { x, y };
}

/** Books the order (money out, upgrade pending). */
export function houseUpBook(b, team, a) {
  b.money[team] -= a.key === "undepot" ? -UP.depotPrice * UP.depotBack : upPrice(a.key, b.alt);
  b.hup = [...(b.hup ?? []), { i: a.i, key: a.key, ...mark(b, team) }];
}

/** Once per step, before the fight: pending upgrades become real. */
export function houseUpStep(b) {
  if (!b.hup?.length) return;
  const todo = b.hup;
  b.hup = [];
  for (const o of todo) {
    const c = b.city[o.i];
    if (!c || c.dead) continue;
    if (o.key === "depot") { c.dp = own(o); c.up = { ...(c.up ?? {}), depot: 1 }; continue; }
    if (o.key === "undepot") { dropDepot(c); continue; }
    if (o.key === "wrb") { const k = complexOf(b, o.i); if (b.hz.own[k] === o.team) recBuild(b, own(o), o.team, o.i, k); else b.money[own(o)] += REC.price; continue; } // lost in the same moment: the money comes back
    if (o.key === "bunker") { for (const p of boxesOf(b, c)) { p.bk = 1; p.hp += p.mh; p.mh *= UP.bunkerHp; } continue; } // all boxes of the building: it has one health
    if (o.key === "pool") { // an extension of the hideout's model (model-shelter.js), no unit of its own: the hideout `bun` on this house gets `pool`, a later hideout on this house too (enterBoss)
      c.up = { ...(c.up ?? {}), pool: 1 };
      const ins = b.hz.inside?.[own(o)], sh = ins && ins.k === complexOf(b, o.i) ? b.units.find((u) => u.id === ins.sid) : null;
      if (sh) sh.pool = 1;
      continue;
    }
    c.up = { ...(c.up ?? {}), [o.key]: 1 };
    if (o.key === "camp") { if (!(b.hcamp ?? []).includes(o.i)) b.hcamp = [...(b.hcamp ?? []), o.i]; continue; }
    const p = roofSpot(c, o.key), u = simUnit(b, { id: b.nid++, t: o.key, team: o.team, own: o.own, x: p.x, y: p.y }, 0.25);
    u.card = o.key;
    if (b.alt) u.paid = upPrice(o.key, true);
    u.roof = o.i;
    u.rz = roofZ(c); // drawn this high (render3d.js)
    u.cons = UP.buildTicks;
    b.units.push(u);
  }
}

function dropDepot(c) {
  if (c.dp === undefined) return;
  delete c.dp;
  const up = { ...c.up };
  delete up.depot;
  c.up = up;
}

/** A house falls: everything on its roof and in it goes down with it. */
export function houseFell(b, i) {
  for (const u of b.units) if (!u.dead && (u.roof === i || u.gar === i)) u.hp = 0;
}

/** The house changed hands: the emplacements on the roof go to the new holder, the old garrison leaves. */
export function houseTaken(b, k, team) {
  const mem = b.hz.mem[k];
  for (const i of mem) if (b.city[i].dp !== undefined && (b.city[i].dp & 1) !== team) dropDepot(b.city[i]); // a warehouse does not change hands: it is lost
  let heir; // two against two: the partner whose man stands closest to the house gets what is on its roof
  if (b.duo) { const bb = b.hz.bb[k], cx = (bb[0] + bb[1]) / 2, cy = (bb[2] + bb[3]) / 2; let bd = 1e18; for (const u of b.units) { if (u.team !== team || u.dead || u.home || UNITS[u.t].bld) continue; const d = (u.x - cx) * (u.x - cx) + (u.y - cy) * (u.y - cy); if (d < bd) { bd = d; heir = own(u); } } heir ??= team; }
  for (const u of b.units) {
    if (u.dead) continue;
    if (mem.includes(u.roof) && u.team !== team) { u.team = team; u.tg = null; if (heir !== undefined) u.own = heir; }
    if (mem.includes(u.gar) && u.team !== team) { u.gar = undefined; u.gs = undefined; u.rz = undefined; }
  }
}

const canJoin = (u) => u.t === "sol" && !u.dead && !u.home && !u.empty && !u.flee && !(u.cons > 0) && u.hp > 0 && u.evac === undefined && u.gar === undefined && u.cp === undefined && !u.tac; // (a unit with a tactic mode never joins a garrison: attack ignores houses, defence holds its place)
const wallGap = (c, x, y) => { const [dx, dy] = gaps(c, x, y); return Math.sqrt(dx * dx + dy * dy); };

/** Once per step: infantry of the holder close to a house with a garrison goes in (up to five). */
export function garrisonPlan(b) {
  if (!b.hcamp?.length) return;
  for (const i of b.hcamp) {
    const c = b.city[i];
    if (!c || c.dead) continue;
    const k = complexOf(b, i), team = k < 0 ? -1 : b.hz.own[k];
    if (team < 0) continue;
    const used = new Set();
    for (const u of b.units) if (u.gar === i && !u.dead && u.team === team) used.add(u.gs);
    if (used.size >= UP.garrison) continue;
    for (const u of b.units) {
      if (u.team !== team || !canJoin(u) || wallGap(c, u.x, u.y) > UP.join) continue;
      let s = 0;
      while (used.has(s)) s++;
      if (s >= UP.garrison) break;
      used.add(s);
      u.gar = i; u.gs = s; u.tg = null; u.rz = roofZ(c);
    }
  }
}

/** A man of the garrison stands on its place on the roof (or dies when the house is gone). Returns false when he is no garrison man any more. */
export function garrisonPlace(b, u) {
  const c = b.city[u.gar];
  if (!c || c.dead) { u.hp = 0; return false; }
  const p = garrisonSpot(c, u.gs ?? 0);
  u.x = p.x; u.y = p.y;
  return true;
}
