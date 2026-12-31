// road-net.js - where the roads of a map run, as a net of small cells (painted road and bridge cells, curved roads, the streets of the official maps), laid once per match.
// The blocks of houses of the order "conquer" end at it (blocks.js). Vehicles are not bound to it (Bene 31.12.2026); how they choose their way: ROOM in city.js. Pure rules, no random numbers.
import { roadPath } from './road-line.js';
import { inside } from './tilt.js';

const S = 50; // one cell of the net, field units
const ENDS = 1500; // a road that stops this close to an end of the field leads on to it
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
  const at = new Int32Array(cols * rows).fill(-1);
  for (let c = 0; c < on.length; c++) if (on[c]) at[c] = c;
  // a net needs a road from one end of the field to the other
  const seen = new Uint8Array(on.length);
  for (let j = 0; j < rows; j++) {
    if (!on[j] || seen[j]) continue;
    const todo = [j]; seen[j] = 1;
    while (todo.length) {
      const c = todo.pop(), i = Math.floor(c / rows), r = c % rows;
      if (i >= cols - 2) return { size: S, cols, rows, at };
      for (const [q, ok] of [[c - 1, r > 0], [c + 1, r < rows - 1], [c - rows, i > 0], [c + rows, i < cols - 1]]) if (ok && on[q] && !seen[q]) { seen[q] = 1; todo.push(q); }
    }
  }
  return null;
}
/** { size: cell edge, cols, rows, at: per cell (column * rows + row) -1 where no road runs }, or null on a map without a road from end to end. */
export function roadNet(b) {
  if (!b.city) return null;
  let n = NETS.get(b.city);
  if (n === undefined) NETS.set(b.city, (n = build(b)));
  return n;
}
