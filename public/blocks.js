// blocks.js - in the new Classic "conquer" sends units to a block of houses, not to a single one (Bene 31.12.2026).
// A block is what stands together on one side of the streets: houses whose walls are close and between which no road runs, cut in two while it is too big, a lone house added to the
// block beside it. The same for both sides and computed once per match from the houses and the roads of the map. Pure rules, no random numbers.
import { roadNet } from './road-net.js';

/** link: houses this close belong together; most: houses of a block; side: its longest edge; lone: how far a single house looks for a block to join. The lengths grow with the
 *  houses of the map (their typical longest side), so that the slabs of Vostokgorod form blocks like the cottages of a town. */
export const BLOCK = { link: 320, most: 8, side: 1500, lone: 800 };
/** Since 02.01.2027 (Bene) neighbouring blocks are joined into residential areas: which ones depends on how the houses stand, not on a grid. reach: how far apart two parts may be (a street between them is no
 *  border any more); most, side: how large an area gets. Never across the middle of the field, and never so that its rectangle covers the middle of another part (they are drawn and clicked). */
export const DISTRICT = { reach: 700, most: 26, side: 2800 };
const GROW = { link: 1.4, side: 3, lone: 2 };
const BLOCKS = new WeakMap();

const mid = (q) => [(q[0] + q[1]) / 2, (q[2] + q[3]) / 2];
const inside = (q, p) => p[0] > q[0] && p[0] < q[1] && p[1] > q[2] && p[1] < q[3];
function join(bb, parts, half, grow) {
  const list = parts.map((ks) => ({ ks: [...ks], q: boxOf(bb, ks) }));
  const side = Math.max(DISTRICT.side, grow * 2), reach = Math.max(DISTRICT.reach, grow);
  for (;;) {
    let best = null;
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
      const a = list[i], c = list[j], d = gap(a.q, c.q);
      if (d > reach || a.ks.length + c.ks.length > DISTRICT.most || (best && d > best.d) || mid(a.q)[0] < half !== mid(c.q)[0] < half) continue;
      const u = union(a.q, c.q), n = longest(u);
      if (n > side || (best && d === best.d && n >= best.n) || list.some((o) => o !== a && o !== c && inside(u, mid(o.q)))) continue;
      best = { i, j, d, n, u };
    }
    if (!best) return list.map((p) => p.ks);
    list[best.i] = { ks: [...list[best.i].ks, ...list[best.j].ks], q: best.u };
    list.splice(best.j, 1);
  }
} // b.hz.bb -> { list, of }

const gap = (p, q) => Math.hypot(Math.max(p[0] - q[1], q[0] - p[1], 0), Math.max(p[2] - q[3], q[2] - p[3], 0));
const union = (a, q) => [Math.min(a[0], q[0]), Math.max(a[1], q[1]), Math.min(a[2], q[2]), Math.max(a[3], q[3])];
const boxOf = (bb, ks) => ks.reduce((a, k) => union(a, bb[k]), [Infinity, -Infinity, Infinity, -Infinity]);
const longest = (q) => Math.max(q[1] - q[0], q[3] - q[2]);

/** Does a road run between the two houses? Looked at along the straight line between their nearest points. */
function road(net, p, q) {
  if (!net) return false;
  const near = (a, b0, b1) => Math.max(b0, Math.min(b1, a));
  const ax = near((q[0] + q[1]) / 2, p[0], p[1]), ay = near((q[2] + q[3]) / 2, p[2], p[3]), bx = near(ax, q[0], q[1]), by = near(ay, q[2], q[3]);
  const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 25);
  for (let i = 1; i < n; i++) {
    const c = Math.floor((ax + ((bx - ax) * i) / n) / net.size), r = Math.floor((ay + ((by - ay) * i) / n) / net.size);
    if (c >= 0 && r >= 0 && c < net.cols && r < net.rows && net.at[c * net.rows + r] >= 0) return true;
  }
  return false;
}
function cut(bb, ks, size, out) {
  const q = boxOf(bb, ks);
  if (ks.length <= 1 || (ks.length <= BLOCK.most && longest(q) <= size.side)) return void out.push(ks);
  const i = q[1] - q[0] >= q[3] - q[2] ? 0 : 2, s = [...ks].sort((a, c) => bb[a][i] + bb[a][i + 1] - bb[c][i] - bb[c][i + 1] || a - c), h = s.length >> 1;
  cut(bb, s.slice(0, h), size, out);
  cut(bb, s.slice(h), size, out);
}
function build(b, houses) {
  const bb = b.hz.bb, net = roadNet(b), up = new Map(houses.map((k) => [k, k]));
  const typical = houses.map((k) => longest(bb[k])).sort((a, c) => a - c)[houses.length >> 1] ?? 0, size = {};
  for (const key in GROW) size[key] = Math.max(BLOCK[key], typical * GROW[key]);
  const top = (k) => { while (up.get(k) !== k) { up.set(k, up.get(up.get(k))); k = up.get(k); } return k; };
  for (let i = 0; i < houses.length; i++) for (let j = i + 1; j < houses.length; j++) {
    const p = bb[houses[i]], q = bb[houses[j]];
    if (gap(p, q) <= size.link && top(houses[i]) !== top(houses[j]) && !road(net, p, q)) up.set(top(houses[i]), top(houses[j]));
  }
  const groups = new Map();
  for (const k of houses) (groups.get(top(k)) ?? groups.set(top(k), []).get(top(k))).push(k);
  const parts = [];
  for (const ks of groups.values()) cut(bb, ks, size, parts);
  // a lone house joins the nearest block on its side of the road that still has room
  for (const lone of parts.filter((p) => p.length === 1)) {
    let best = null, bd = size.lone;
    for (const p of parts) {
      if (p === lone || !p.length || p.length >= BLOCK.most || longest(union(boxOf(bb, p), bb[lone[0]])) > size.side) continue;
      for (const k of p) { const d = gap(bb[k], bb[lone[0]]); if (d < bd && !road(net, bb[k], bb[lone[0]])) { bd = d; best = p; } }
    }
    if (best && lone.length) { best.push(lone[0]); lone.length = 0; }
  }
  const list = join(bb, parts.filter((p) => p.length), b.w / 2, size.side).map((ks) => ({ ks: ks.sort((a, c) => a - c), q: boxOf(bb, ks) })).sort((a, c) => a.ks[0] - c.ks[0]);
  const of = new Map();
  list.forEach((bl, i) => bl.ks.forEach((k) => of.set(k, i)));
  return { list, of };
}
/** The blocks of this match: { list: [{ ks: house complexes, q: [x0, x1, y0, y1] }], of: house complex -> block }. `plain`: which complexes are ordinary houses (conquer.js). */
export function blocksOf(b, plain) {
  let v = b.hz && BLOCKS.get(b.hz.bb);
  if (!v && b.hz) BLOCKS.set(b.hz.bb, (v = build(b, b.hz.bb.map((_, k) => k).filter(plain))));
  return v ?? { list: [], of: new Map() };
}
