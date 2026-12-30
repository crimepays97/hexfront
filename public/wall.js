// wall.js - field works of the mode "Classic Alternativ" (docs/features/stellungssystem.md): sandbag and HESCO blocks on a grid of 100 that join up with
// their neighbours, and the one man each block gives cover to. Pure geometry and rules, shared by the simulation (sim.js, rt.js) and the picture.
export const WALL = {
  cell: 100, // the grid emplacements stand on, the same as in the map editor (Bene 26.12.2026)
  max: 60, // blocks a side may have; they do not count towards the limit of the emplacements
  range: 680, range0: 200, // more range for the man in position (Bene 26.12.2026); tripled with all ranges (Ben 30.12.2026), Tauziehen keeps range0
  back: 27, // how far behind the middle of the block he kneels
  turn: 2.4, idle: 1.3, // how fast he swings round to a target and back to the front (radians per second)
  stop: 3, // seconds an enemy walks against a block before he shoots at it although nobody is behind it
};
export const WALL_CARDS = ["bag", "hes"];
export const isWall = (t) => WALL_CARDS.includes(t);
/** The middle of the grid cell a coordinate lies in. */
export const gridAt = (v) => Math.floor(v / WALL.cell) * WALL.cell + WALL.cell / 2;
/** The eight neighbours of a cell; bit i of a mask stands for DIRS[i] (field directions: x along the field, y across). */
export const DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
/** Emplacements a wall runs up to: guns with a crew. */
const GUNS = new Set(["mg", "pak", "mor"]);
const keyAt = (team, x, y) => team + ":" + Math.floor(x / WALL.cell) + ":" + Math.floor(y / WALL.cell);

/** What stands on the grid: { byId, men (block id -> its man), at(team, x, y) -> type of the block or gun | undefined }. `extra`: a block that is only being placed. */
export function wallIndex(units, extra) {
  const cells = new Map(), byId = new Map(), men = new Map();
  for (const u of units) {
    if (u.dead || u.home || u.hp <= 0) continue;
    if (u.cov !== undefined) men.set(u.cov, u);
    if (isWall(u.t)) { byId.set(u.id, u); cells.set(keyAt(u.team, u.x, u.y), u.t); } else if (GUNS.has(u.t) && u.roof === undefined) cells.set(keyAt(u.team, u.x, u.y), u.t);
  }
  for (const x of [extra].flat()) if (x && (isWall(x.t) || GUNS.has(x.t))) cells.set(keyAt(x.team, x.x, x.y), x.t); // what is about to be placed: one, or a whole drawn row
  return { byId, men, at: (team, x, y) => cells.get(keyAt(team, x, y)) };
}

/** Where the arms of a block point: { mask, guns (arms that end at a gun), open (arms that end in the open) }. Side by side comes first; a slanted arm joins two
 *  blocks that touch only at a corner. A lone block lies across the field, and the last block of a row runs on straight. */
export function wallLinks(w, ix) {
  const has = DIRS.map(([dx, dy]) => ix.at(w.team, w.x + dx * WALL.cell, w.y + dy * WALL.cell));
  let mask = 0, guns = 0, open = 0;
  for (let i = 0; i < 8; i++) {
    if (!has[i] || (i & 1 && (!isWall(has[i]) || has[(i + 7) & 7] || has[(i + 1) & 7]))) continue;
    mask |= 1 << i;
    if (!isWall(has[i])) guns |= 1 << i;
  }
  if (!mask) mask = open = (1 << 2) | (1 << 6);
  else if (!(mask & (mask - 1))) { const i = Math.log2(mask), o = (i + 4) & 7; mask |= 1 << o; open |= 1 << o; }
  return { mask, guns, open };
}

/** The look of a block for model-wall.js: its arms, which of them meet the other kind of block, the breastwork of its man, and one of two variants. */
export function wallLook(w, ix) {
  const { mask, guns, open } = wallLinks(w, ix), n = (v) => Math.floor(v / WALL.cell);
  let other = 0;
  for (let i = 0; i < 8; i++) if (mask >> i & 1 && !(open >> i & 1)) { const t = ix.at(w.team, w.x + DIRS[i][0] * WALL.cell, w.y + DIRS[i][1] * WALL.cell); if (isWall(t) && t !== w.t) other |= 1 << i; }
  return [mask, guns, open, other, ix.men.has(w.id) ? wallSlot(w, ix).shield : 0, (n(w.x) + n(w.y)) & 1].join(".");
}

/** The place of the man behind a block: { x, y, shield }. He looks at the enemy end. Where the wall itself runs to the rear he kneels beside it; `shield`: the arm
 *  (a bit) the block needs so that he has something in front of him, 0 when the wall already gives it. */
export function wallSlot(w, ix) {
  const d = w.team === 0 ? 1 : -1, rear = d === 1 ? 4 : 0, { mask } = wallLinks(w, ix), on = (i) => (mask >> i) & 1;
  if (!on(rear)) return { x: w.x - d * WALL.back, y: w.y, shield: 0 };
  const s = on(2) ? 1 : on(6) ? -1 : 1;
  return { x: w.x - d * WALL.back, y: w.y + s * 31, shield: on(2) || on(6) ? 0 : 1 << 2 };
}

/** Soldiers with a job of their own (rider, Cartel boss, smuggler, digger) never take a position. */
const BUSY = new Set(["gur", "bos", "smu", "grb"]);
export const canMan = (u) => u.t === "sol" && !!u.w && !BUSY.has(u.w) && !u.dead && !u.home && !u.flee && !u.ghost && u.hp > 0 &&
  u.gar === undefined && u.roof === undefined && u.esc === undefined && u.sm === undefined && !u.yard && u.cov === undefined;
/** Strategy "man a position": the nearest free own block for each of these soldiers, the closest pairs first (ties by the ids, so every machine agrees).
 *  Whoever finds no free block is left out. Returns [[unit, block], ...]; changes nothing. */
export function postPairs(units, list) {
  const ix = wallIndex(units), pairs = [], free = [...ix.byId.values()].filter((w) => !ix.men.has(w.id));
  for (const u of list) if (canMan(u)) for (const w of free) if (w.team === u.team) pairs.push([(w.x - u.x) * (w.x - u.x) + (w.y - u.y) * (w.y - u.y), u.id, w.id, u, w]);
  pairs.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
  const men = new Set(), taken = new Set(), out = [];
  for (const [, uid, wid, u, w] of pairs) if (!men.has(uid) && !taken.has(wid)) { men.add(uid); taken.add(wid); out.push([u, w]); }
  return out;
}
/** Behind a block a man covers the half circle towards the enemy end (180 degrees). */
export const outOfArc = (u, e) => !!u.ic && (u.team === 0 ? e.x < u.x : e.x > u.x);
/** Up, and on with the orders he has (tactic mode, march). */
export function leaveWall(u) { u.cov = undefined; u.ic = 0; u.cs = 0; u.tg = null; }
