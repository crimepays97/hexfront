// op-path.js - how the squads of the mode "Operation" (op.js) walk: one path field per goal of a squad, shared by everybody who goes there, on cells of 20. sim.js asks opGoal() where a unit goes
// and opFoe() whether it goes after the enemy it sees. Pure rules, no random numbers. Only units with `u.sq` (their squad) in a battle with `b.op` are touched; no other mode knows this file.
import { PADS, cityBlocked } from './city.js';

const C = 20, FAR = 1e9;
// The price of every path cell comes from the map (groundCost in op-map.js): this file is part of the rules of every match and must not pull the map editor in with it.
/** What a step costs (per mille of ten): in the middle of a road, at its kerb, on the paving of the parade ground, anywhere else. Roads are so much cheaper that a squad takes them even when the straight line is shorter (Bene 25.12.2026). */
export const COST = { road: 10, kerb: 13, paved: 18, land: 36 };
/** May a unit go straight from (x0, y0) to (x1, y1)? Only when that costs no more than the way of the field (`way`): so nobody cuts across the lawn to save a corner of the street. */
function straight(b, x0, y0, x1, y1, way, rows) {
  const l = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(l / C)), cost = b.op.cost; let sum = 0;
  for (let q = 0; q < n; q++) { const t = (q + 0.5) / n; sum += cost[Math.floor((x0 + (x1 - x0) * t) / C) * rows + Math.floor((y0 + (y1 - y0) * t) / C)] ?? COST.land; }
  return (sum / n) * (l / C) <= way * 1.08 + 30;
}
/** The free cells for a body of path class cls. */
function grid(b, cls) {
  const g = b.op.grids, ver = b.cityVer || 0; if (g[cls]?.ver === ver) return g[cls];
  const cols = Math.ceil(b.w / C), rows = Math.ceil(b.ch / C), shut = new Uint8Array(cols * rows), pad = PADS[cls];
  for (const c of b.city) {
    if (c.dead) continue;
    const i0 = Math.max(0, Math.floor((c.x - c.hw - pad) / C)), i1 = Math.min(cols - 1, Math.floor((c.x + c.hw + pad) / C)), j0 = Math.max(0, Math.floor((c.y - c.hh - pad) / C)), j1 = Math.min(rows - 1, Math.floor((c.y + c.hh + pad) / C));
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) if (Math.abs((i + 0.5) * C - c.x) < c.hw + pad && Math.abs((j + 0.5) * C - c.y) < c.hh + pad) shut[i * rows + j] = 1;
  }
  return (g[cls] = { ver, cols, rows, shut });
}
/** The places of a goal: free cells in its area. to: { x, y, r } a round area, or { x, y, box: [x, y, half w, half h] } the ground along the walls of a building. */
function places(g, to) {
  const out = [], [bx, by, bw, bh] = to.box ?? [to.x, to.y, to.r, to.r];
  for (let i = Math.max(1, Math.floor((bx - bw - 80) / C)); i <= Math.min(g.cols - 2, Math.floor((bx + bw + 80) / C)); i++) {
    for (let j = Math.max(1, Math.floor((by - bh - 80) / C)); j <= Math.min(g.rows - 2, Math.floor((by + bh + 80) / C)); j++) {
      if (g.shut[i * g.rows + j]) continue;
      const x = (i + 0.5) * C, y = (j + 0.5) * C;
      if (to.box) { const dx = Math.max(0, Math.abs(x - bx) - bw), dy = Math.max(0, Math.abs(y - by) - bh); if (Math.hypot(dx, dy) < 80) out.push([x, y]); } else if (Math.hypot(x - to.x, y - to.y) < to.r * 0.8) out.push([x, y]);
    }
  }
  return out;
}
function build(b, to, cls) {
  const g = grid(b, cls), { cols, rows, shut } = g, price = b.op.cost, B = 64, dist = new Int32Array(cols * rows).fill(FAR), bk = Array.from({ length: B }, () => []), spots = places(g, to); let n = 0; // B: more than the dearest step
  for (const [x, y] of spots) { const id = Math.floor(x / C) * rows + Math.floor(y / C); dist[id] = 0; bk[0].push(id); n++; }
  for (let d = 0; n; d++) {
    for (const q = bk[d % B]; q.length;) {
      const id = q.pop(); n--; if (dist[id] !== d) continue;
      const i = (id / rows) | 0, j = id - i * rows;
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
        const a = i + di, e = j + dj;
        if ((!di && !dj) || a < 0 || e < 0 || a >= cols || e >= rows || shut[a * rows + e] || (di && dj && (shut[i * rows + e] || shut[a * rows + j]))) continue;
        const o = a * rows + e, step = (price[o] + price[id]) >> 1, v = d + (di && dj ? (step * 181) >> 7 : step); if (v < dist[o]) { dist[o] = v; bk[v % B].push(o); n++; }
      }
    }
  }
  return { ver: b.cityVer || 0, dist, spots, cols, rows };
}
/** The path field to a goal. When a house has fallen it is made anew, one field a tick; until then the old one serves. */
export function wayTo(b, to, cls) {
  const list = b.op.ways, key = to.id + ':' + cls, f = list.get(key);
  if (f && (f.ver === (b.cityVer || 0) || b.op.made === b.tick)) return f;
  b.op.made = b.tick; const w = build(b, to, cls); if (list.size > 60) list.delete(list.keys().next().value);
  list.set(key, w); return w;
}
const cellOf = (f, x, y) => [Math.max(0, Math.min(f.cols - 1, Math.floor(x / C))), Math.max(0, Math.min(f.rows - 1, Math.floor(y / C)))];
/** Length of the way a squad takes from (x, y) to the goal in field units (along the streets, so longer than the straight line), Infinity: there is none. */
export function wayLength(b, to, cls, x, y) {
  const f = wayTo(b, to, cls), [i0, j0] = cellOf(f, x, y), at = (i, j) => (i < 0 || j < 0 || i >= f.cols || j >= f.rows ? FAR : f.dist[i * f.rows + j]); let i = i0, j = j0, best = FAR, len = 0;
  for (let a = -2; a <= 2; a++) for (let e = -2; e <= 2; e++) if (at(i0 + a, j0 + e) < best) { best = at(i0 + a, j0 + e); i = i0 + a; j = j0 + e; }
  if (best >= FAR) return Infinity;
  for (let v = best; v > 0; ) { let bi = i, bj = j; for (let a = -1; a <= 1; a++) for (let e = -1; e <= 1; e++) if ((a || e) && !(a && e && (at(i + a, j) >= FAR || at(i, j + e) >= FAR)) && at(i + a, j + e) < v) { v = at(i + a, j + e); bi = i + a; bj = j + e; } if (bi === i && bj === j) break; len += Math.hypot(bi - i, bj - j) * C; i = bi; j = bj; }
  return len;
}

/** Where a unit of a squad goes now: { x, y } the next point of its way, or { hold: true }. air: it flies straight. */
export function opGoal(b, u, cls, air) {
  const s = b.op.squads[u.team][u.sq], to = s.hunt ?? s.to; if (!to || s.hold) return { hold: true };
  const f = wayTo(b, to, air ? 0 : cls); if (!f.spots.length) return { hold: true };
  if (u.opTo !== to.id || u.opV !== f.ver) { u.opTo = to.id; u.opV = f.ver; u.opAt = false; u.opW = null; u.opP = f.spots[Math.floor(((u.id * 0.6180339887) % 1) * f.spots.length)]; } // every man has a place of his own there
  const [px, py] = u.opP, near = Math.hypot(px - u.x, py - u.y);
  if (near < (u.opAt ? 110 : 30)) { u.opAt = true; return { hold: true }; }
  u.opAt = false; if (air) return { x: px, y: py };
  u.cwt = b.tick; // sim.js houseAhead leaves the walls to this field
  if (u.opW && b.tick < u.opW.t && Math.hypot(u.opW.x - u.x, u.opW.y - u.y) > 14) return u.opW;
  const go = (x, y) => (u.opW = { x, y, t: b.tick + 8 + (u.id % 5) }), pad = PADS[cls] - 4;
  let [i, j] = cellOf(f, u.x, u.y); const at = (a, e) => (a < 0 || e < 0 || a >= f.cols || e >= f.rows ? FAR : f.dist[a * f.rows + e]);
  if (at(i, j) >= FAR) { // pushed into the edge of a wall: out to the nearest cell that leads on
    let best = null, bd = Infinity;
    for (let r = 1; r <= 6 && !best; r++) for (let a = -r; a <= r; a++) for (let e = -r; e <= r; e++) { if (Math.max(Math.abs(a), Math.abs(e)) !== r || at(i + a, j + e) >= FAR) continue; const v = at(i + a, j + e) + Math.hypot(a, e) * 20; if (v < bd) { bd = v; best = [i + a, j + e]; } }
    return best ? go((best[0] + 0.5) * C, (best[1] + 0.5) * C) : { hold: true };
  }
  if (near < 700 && !cityBlocked(b.city, u.x, u.y, px, py, pad) && straight(b, u.x, u.y, px, py, at(i, j), f.rows)) return go(px, py);
  if (at(i, j) === 0) { // in the area, but his own place is behind a wall: he stays where he is
    if (near < 700 && !cityBlocked(b.city, u.x, u.y, px, py, pad)) return go(px, py);
    u.opAt = true; u.opP = [u.x, u.y]; return { hold: true };
  }
  const way = [], here = at(i, j), free = (q) => !cityBlocked(b.city, u.x, u.y, q[0], q[1], pad) && straight(b, u.x, u.y, q[0], q[1], here - q[2], f.rows);
  for (let n = 0; n < 12; n++) {
    let bi = i, bj = j, v = at(i, j);
    for (let a = -1; a <= 1; a++) for (let e = -1; e <= 1; e++) { if ((!a && !e) || (a && e && (at(i + a, j) >= FAR || at(i, j + e) >= FAR))) continue; const q = at(i + a, j + e); if (q < v) { v = q; bi = i + a; bj = j + e; } }
    if (bi === i && bj === j) break;
    i = bi; j = bj; way.push([(i + 0.5) * C, (j + 0.5) * C, v]);
  }
  for (let n = way.length - 1; n > 0; n -= 2) if (free(way[n])) return go(way[n][0], way[n][1]);
  return way.length ? go(way[0][0], way[0][1]) : { hold: true };
}
const CHASE = 260; // how far beyond its range a unit leaves its way for an enemy
/** Does a unit of a squad go for this enemy? In its range always. A little farther away on a free line, not while it holds, and at its goal only when it is under fire; else it keeps to its way. */
export function opFoe(b, u, e, range, support, air) {
  if (support) return null;
  if (Math.hypot(e.x - u.x, e.y - u.y) <= range) return e;
  const s = b.op.squads[u.team][u.sq]; if (s.hold || !s.to) return null;
  if (u.opAt && !(u.ht !== undefined && b.tick - u.ht < 180)) return null;
  return air || (Math.hypot(e.x - u.x, e.y - u.y) <= range + CHASE && !cityBlocked(b.city, u.x, u.y, e.x, e.y, 16)) ? e : null;
}
