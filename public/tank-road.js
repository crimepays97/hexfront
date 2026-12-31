// tank-road.js - in the new Classic the big vehicles drive on the roads only (Bene 31.12.2026: "große Fahrzeuge (all Panzer) bewegen sich nur noch auf Straßen").
// Once per match a net of small cells is laid over the roads of the map (painted road and bridge cells, curved roads, the streets of the official maps). A bound vehicle finds its way on
// that net; where the road does not lead all the way, it stops at the nearest point of it. Off the road (it comes out of its base, or was pushed) it drives to the nearest road first.
// A map without a road from end to end binds nobody. Pure rules, no random numbers.
import { roadPath } from './road-line.js';
import { cityBlocked, cityBox, cityTo } from './city.js';
import { inside } from './tilt.js';

/** Who is bound: all tanks, the carriers among them. */
export const ROAD_BOUND = new Set(['kol', 'zar', 'plz', 'shm', 'mini', 'mas', 'lob', 'btr', 'pkr', 'apc']);
const S = 50; // one cell of the net, field units
const ENDS = 1500; // a road that stops this close to an end of the field leads on to it
const STAY = { x: 0, y: 0 }, CACHE = 64;
const NETS = new WeakMap(); // b.city -> the net, or null

function build(b) {
  const city = b.city, map = city?.$map;
  if (!map) return null;
  const cols = Math.ceil(b.w / S), rows = Math.ceil(b.ch / S), on = new Uint8Array(cols * rows);
  // the cells whose middle lies in the box (and passes `test`) get the value v
  const paint = (x0, y0, x1, y1, v, test) => {
    for (let i = Math.max(0, Math.ceil(x0 / S - 0.5)); i < cols && (i + 0.5) * S <= x1; i++)
      for (let j = Math.max(0, Math.ceil(y0 / S - 0.5)); j < rows && (j + 0.5) * S <= y1; j++)
        if (!test || test((i + 0.5) * S, (j + 0.5) * S)) on[i * rows + j] = v;
  };
  for (const layer of [map.layers?.road, map.layers?.bridge])
    for (const k in layer ?? {}) { const c = Math.floor(k / 1000), r = k % 1000; paint(c * 100, r * 100, c * 100 + 99, r * 100 + 99, 1); }
  const line = (pts, half) => {
    for (let n = 0; n + 1 < pts.length; n++) {
      const [ax, ay] = pts[n], dx = pts[n + 1][0] - ax, dy = pts[n + 1][1] - ay, l = dx * dx + dy * dy;
      paint(Math.min(ax, ax + dx) - half, Math.min(ay, ay + dy) - half, Math.max(ax, ax + dx) + half, Math.max(ay, ay + dy) + half, 1, (x, y) => {
        const t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0, ex = x - ax - dx * t, ey = y - ay - dy * t;
        return ex * ex + ey * ey <= half * half;
      });
    }
  };
  for (const q of map.roads ?? []) line(roadPath(q.p, 50).map(([x, y]) => [Math.round(x), Math.round(y)]), (82 + (q.n - 1) * 100) / 2); // (the width as roadWidth in map-data.js)
  for (const q of city.$streets ?? []) line(q.pts, q.half);
  for (const [x0, y0, x1, y1] of city.$roadRects ?? []) paint(x0, y0, x1, y1, 1);
  for (const c of city) paint(c.x - c.hw, c.y - c.hh, c.x + c.hw, c.y + c.hh, 0, (x, y) => inside(c, x, y, 0)); // what stands there is no road
  for (let j = 0; j < rows; j++) {
    let a = 0, z = cols - 1;
    while (a < cols && !on[a * rows + j]) a++;
    while (z >= 0 && !on[z * rows + j]) z--;
    if (a < cols && a * S < ENDS) for (let i = 0; i < a; i++) on[i * rows + j] = 1;
    if (z >= 0 && (cols - 1 - z) * S < ENDS) for (let i = z + 1; i < cols; i++) on[i * rows + j] = 1;
  }
  const at = new Int32Array(cols * rows).fill(-1), list = [];
  for (let c = 0; c < on.length; c++) if (on[c]) { at[c] = list.length; list.push(c); }
  const n = list.length, nb = new Int32Array(n * 8).fill(-1), rim = new Uint8Array(n), comp = new Int32Array(n).fill(-1);
  const has = (i, j) => (i >= 0 && j >= 0 && i < cols && j < rows ? at[i * rows + j] : -1);
  for (let k = 0; k < n; k++) {
    const i = Math.floor(list[k] / rows), j = list[k] % rows;
    let m = 0;
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      if (!di && !dj) continue;
      const q = has(i + di, j + dj);
      if (q < 0) rim[k] = 1;
      else if (!di || !dj || (has(i + di, j) >= 0 && has(i, j + dj) >= 0)) nb[k * 8 + m] = q; // no cutting corners
      m++;
    }
  }
  // only what hangs together from one end of the field to the other
  const good = [];
  for (let k = 0; k < n; k++) {
    if (comp[k] >= 0) continue;
    const id = good.length, todo = [k];
    let lo = cols, hi = 0;
    comp[k] = id;
    while (todo.length) {
      const c = todo.pop(), i = Math.floor(list[c] / rows);
      lo = Math.min(lo, i); hi = Math.max(hi, i);
      for (let m = 0; m < 8; m++) { const q = nb[c * 8 + m]; if (q >= 0 && comp[q] < 0) { comp[q] = id; todo.push(q); } }
    }
    good.push(lo <= 1 && hi >= cols - 2);
  }
  return good.some(Boolean) ? { size: S, cols, rows, at, list, nb, rim, comp, good, fields: new Map(), near: new Map() } : null;
}
export function roadNet(b) {
  if (!b.city) return null;
  let n = NETS.get(b.city);
  if (n === undefined) NETS.set(b.city, (n = build(b)));
  return n;
}
/** Is this unit one that stays on the roads in this match? */
export const roadBound = (b, u) => !!(b.alt && ROAD_BOUND.has(u.t) && roadNet(b));

const mx = (net, k) => (Math.floor(net.list[k] / net.rows) + 0.5) * S;
const my = (net, k) => ((net.list[k] % net.rows) + 0.5) * S;
const cellAt = (net, x, y) => { const i = Math.floor(x / S), j = Math.floor(y / S); return i >= 0 && j >= 0 && i < net.cols && j < net.rows ? net.at[i * net.rows + j] : -1; };
/** The road cell nearest to (x, y), of the part `comp` of the net (-1: of any that runs from end to end). Looked up once per square of 100. */
function nearest(net, x, y, comp = -1) {
  const qx = Math.floor(x / 100), qy = Math.floor(y / 100), key = ((qx + 1000) * 4096 + qy + 1000) * 64 + comp + 1;
  let best = net.near.get(key);
  if (best !== undefined) return best;
  const px = qx * 100 + 50, py = qy * 100 + 50, ci = Math.floor(px / S), cj = Math.floor(py / S);
  let bd = Infinity, last = net.cols + net.rows;
  best = -1;
  for (let r = 0; r <= last; r++) {
    for (let di = -r; di <= r; di++) {
      const i = ci + di, step = Math.abs(di) === r ? 1 : 2 * r; // the ring only
      if (i < 0 || i >= net.cols) continue;
      for (let dj = -r; dj <= r; dj += step || 1) {
        const j = cj + dj, k = j >= 0 && j < net.rows ? net.at[i * net.rows + j] : -1;
        if (k < 0 || (comp < 0 ? !net.good[net.comp[k]] : net.comp[k] !== comp)) continue;
        const d = (mx(net, k) - px) * (mx(net, k) - px) + (my(net, k) - py) * (my(net, k) - py);
        if (d < bd) { bd = d; best = k; }
      }
    }
    if (best >= 0 && last === net.cols + net.rows) last = Math.ceil(r * 1.42) + 1; // a ring further out can still hold a nearer one
  }
  net.near.set(key, best);
  return best;
}
/** The way to the cells `from` for every cell of the net (Dial's bucket queue; the edge of a road costs more, so they keep to its middle). Kept by `key`. */
function field(net, key, from) {
  let f = net.fields.get(key);
  if (f) return f;
  f = new Int32Array(net.list.length).fill(1e9);
  const bk = Array.from({ length: 23 }, () => []);
  let open = 0;
  for (const k of from()) { f[k] = 0; bk[0].push(k); open++; }
  for (let d = 0; open; d++) {
    const q = bk[d % 23];
    while (q.length) {
      const c = q.pop(); open--;
      if (f[c] !== d) continue;
      for (let m = 0; m < 8; m++) {
        const k = net.nb[c * 8 + m];
        if (k < 0) continue;
        const nd = d + (m === 1 || m === 3 || m === 4 || m === 6 ? 10 : 14) + (net.rim[k] ? 8 : 0);
        if (nd < f[k]) { f[k] = nd; bk[nd % 23].push(k); open++; }
      }
    }
  }
  if (net.fields.size >= CACHE) net.fields.delete(net.fields.keys().next().value);
  net.fields.set(key, f);
  return f;
}
const clear = (net, ax, ay, bx, by) => {
  const n = Math.ceil(Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay)) / (S / 2));
  for (let i = 1; i < n; i++) if (cellAt(net, ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n) < 0) return false;
  return true;
};
const toward = (dx, dy) => { const l = Math.sqrt(dx * dx + dy * dy); return l < 1 ? STAY : { x: dx / l, y: dy / l }; };

/** The direction a bound vehicle drives in. `to`: the side whose far end it marches to (0: the east end), or a point { x, y }.
 *  { x: 0, y: 0 }: it is as near as the road brings it and stands. null: the road has nothing to say, it goes the way it was told. */
export function roadWay(b, u, to) {
  const net = roadNet(b);
  if (!net) return null;
  let at = cellAt(net, u.x, u.y);
  if (at >= 0 && !net.good[net.comp[at]]) at = -1;
  for (let r = 1; r <= 2 && at < 0; r++) for (let di = -r; di <= r && at < 0; di++) for (let dj = -r; dj <= r && at < 0; dj++) {
    const k = cellAt(net, u.x + di * S, u.y + dj * S); // just beside it counts as on it
    if (k >= 0 && net.good[net.comp[k]]) at = k;
  }
  if (at < 0) {
    let k = nearest(net, u.x, u.y);
    if (k < 0) return null;
    // it turns in at a slant, towards where it is headed: as far along as it is off the road
    const off = Math.sqrt((mx(net, k) - u.x) * (mx(net, k) - u.x) + (my(net, k) - u.y) * (my(net, k) - u.y)), ahead = typeof to === 'number' ? (to === 0 ? b.w : 0) : to.x;
    const slant = nearest(net, u.x + Math.max(-off, Math.min(off, ahead - u.x)), u.y);
    if (slant >= 0) k = slant;
    let x = mx(net, k), y = my(net, k);
    if (cityBlocked(b.city, u.x, u.y, x, y, 20)) { // a house between it and the road: round it, this once by the old search
      const w = cityTo(b, u, 1, x, y);
      if (w.hold) return null; // that search only knows the town: go on as told until the road is in sight
      x = w.x; y = w.y;
    }
    return toward(x - u.x, y - u.y);
  }
  const comp = net.comp[at], end = typeof to === 'number';
  let f;
  if (end) f = field(net, 'E' + to + '/' + comp, () => net.list.flatMap((c, k) => (net.comp[k] === comp && (to === 0 ? Math.floor(c / net.rows) >= net.cols - 2 : Math.floor(c / net.rows) <= 1) ? [k] : [])));
  else { const g = nearest(net, to.x, to.y, comp); if (g < 0) return null; f = field(net, g, () => [g]); }
  if (f[at] === 0) return end ? null : toward(mx(net, at) - u.x, my(net, at) - u.y);
  let cur = at, aim = at;
  for (let n = 0; n < 8; n++) {
    let next = cur;
    for (let m = 0; m < 8; m++) { const k = net.nb[cur * 8 + m]; if (k >= 0 && f[k] < f[next]) next = k; }
    if (next === cur) break;
    cur = next;
    if (n === 0 || clear(net, u.x, u.y, mx(net, cur), my(net, cur))) aim = cur; else break;
  }
  return toward(mx(net, aim) - u.x, my(net, aim) - u.y);
}
/** Where a patrol round the box (x0..x1, y0..y1) turns: the road nearest to eight places round it, in their order round the box, without doubles and without those the road
 *  reaches only by a long way round. A goal at one street only: up and down that street in front of it. With no road near: the one nearest point. null on a map without roads. */
export function roadRound(b, x0, y0, x1, y1) {
  const net = roadNet(b);
  if (!net) return null;
  const key = x0 + '/' + y0 + '/' + x1 + '/' + y1;
  let out = (net.rounds ??= new Map()).get(key);
  if (out) return out;
  const off = (p) => Math.max(x0 - p.x, p.x - x1, 0) + Math.max(y0 - p.y, p.y - y1, 0), mid = (x0 + x1) / 2, half = (y0 + y1) / 2, w = x0 - 120, e = x1 + 120, n = y0 - 120, s = y1 + 120;
  const found = [[w, n], [mid, n], [e, n], [e, half], [e, s], [mid, s], [w, s], [w, half]].flatMap(([px, py]) => {
    const k = nearest(net, px, py);
    if (k < 0) return [];
    const p = { x: mx(net, k), y: my(net, k), k };
    return off(p) <= 900 ? [p] : [];
  });
  out = [];
  if (found.length) {
    const home = found.reduce((a, p) => (off(p) < off(a) ? p : a)), f = field(net, home.k, () => [home.k]);
    for (const p of found) {
      const straight = Math.sqrt((p.x - home.x) * (p.x - home.x) + (p.y - home.y) * (p.y - home.y));
      if (f[p.k] * (S / 10) > 2.5 * straight + 800 || out.some((o) => (o.x - p.x) * (o.x - p.x) + (o.y - p.y) * (o.y - p.y) < 250 * 250)) continue;
      out.push({ x: p.x, y: p.y });
    }
  }
  if (!out.length) { const k = nearest(net, mid, half); if (k >= 0) out.push({ x: mx(net, k), y: my(net, k) }); } // no road near: it covers from the nearest one
  net.rounds.set(key, out);
  return out;
}
/** Is the point p further from the road than `reach`, so that a bound vehicle never gets there? */
export function roadFar(b, u, p, reach) {
  if (!roadBound(b, u)) return false;
  const net = roadNet(b), k = nearest(net, p.x, p.y);
  return k >= 0 && (mx(net, k) - p.x) * (mx(net, k) - p.x) + (my(net, k) - p.y) * (my(net, k) - p.y) > reach * reach;
}
/** What a bound vehicle gets in place of a way round the houses (city.js cityWay): whether it is in the town; x, y lie straight ahead. */
export function roadTown(b, u) {
  const t = b.city.$nav ?? (b.city.$box ??= cityBox(b.city));
  return { x: u.x + (u.team === 0 ? 100 : -100), y: u.y, inside: u.x > t.x0 - 80 && u.x < t.x1 + 80, open: false, road: true };
}
