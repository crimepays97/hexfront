// The town in the middle of the field (real-time match). Pure and deterministic: the same code runs on the server side of the
// replay and in both browsers, nothing here uses the clock or Math.random. Plan: docs/packages/stadt-haeuserkampf.md
//
// Scale (measured against the units): a soldier is about 14 field units; the base buildings are about 200 deep and two to three
// storeys high. A street must let a tank (about 130 long, 58 wide) pass: lanes along the field are at least 150, cross streets 165.

/** Share of the way from the middle to the machine-gun nest that the town covers (to each side). */
export const CITY_REACH = 0.5;
/** Infantry in the town moves at this fraction of its normal pace: no MARCH sprint between the houses. */
export const CITY_PACE = 0.85;

const COLS = 6, ROWS = 8; // lots of the town: along the field and across it
const PITCH_X = 380, PITCH_Y = 410; // lot size: house (up to 215 x 260) plus street

function lcg(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** The houses of the town; the plan is the same in every match and turned by 180 degrees for the other side (fair for both). */
export function makeCity(w, h, nestX) {
  const reach = (w / 2 - nestX) * CITY_REACH;
  const cx = w / 2, cy = h / 2;
  const r = lcg(20261214);
  const lots = [];
  for (let c = 0; c < COLS; c++) {
    for (let row = 0; row < ROWS; row++) {
      const k = c * ROWS + row, mk = (COLS - 1 - c) * ROWS + (ROWS - 1 - row); // the lot that mirrors this one
      if (mk < k) continue; // generated with its twin
      const spec = { gap: r() < 0.2, hw: 82 + r() * 26, hh: 100 + r() * 30, fl: 2 + (r() < 0.4 ? 1 : 0), roof: Math.floor(r() * 3), seed: Math.floor(r() * 1e6) };
      lots.push({ c, row, k, ...spec });
      if (mk !== k) lots.push({ c: COLS - 1 - c, row: ROWS - 1 - row, k: mk, ...spec, seed: spec.seed + 1, mirror: true });
    }
  }
  lots.sort((p, q) => p.k - q.k);
  const city = [];
  for (const l of lots) {
    if (l.gap) continue;
    const x = cx + (l.c - (COLS - 1) / 2) * PITCH_X, y = cy + (l.row - (ROWS - 1) / 2) * PITCH_Y;
    if (Math.abs(x - cx) > reach + 120) continue;
    city.push({ id: city.length, x: Math.round(x), y: Math.round(y), hw: Math.round(l.hw), hh: Math.round(l.hh), fl: l.fl, roof: l.roof, seed: l.seed, mirror: !!l.mirror,
      mh: 700 + l.fl * 250, hp: 700 + l.fl * 250, dead: false, dieTick: -1 });
  }
  return city;
}

/** The part of the field the town occupies. */
export function cityBox(city) {
  let x0 = 1e9, x1 = -1e9;
  for (const c of city) { x0 = Math.min(x0, c.x - c.hw); x1 = Math.max(x1, c.x + c.hw); }
  return { x0, x1 };
}

/** Is a point inside a standing house (grown by pad)? */
export function cityHit(city, x, y, pad = 0) {
  for (const c of city) if (!c.dead && Math.abs(x - c.x) < c.hw + pad && Math.abs(y - c.y) < c.hh + pad) return c;
  return null;
}

/** Does the straight line from (ax,ay) to (bx,by) cross a standing house? Shooters inside a house are not blocked by their own. */
export function cityBlocked(city, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay;
  for (const c of city) {
    if (c.dead) continue;
    const x0 = c.x - c.hw, x1 = c.x + c.hw, y0 = c.y - c.hh, y1 = c.y + c.hh;
    if ((ax < x0 && bx < x0) || (ax > x1 && bx > x1) || (ay < y0 && by < y0) || (ay > y1 && by > y1)) continue; // cheap reject
    let t0 = 0, t1 = 1;
    for (const [p, d, lo, hi] of [[ax, dx, x0, x1], [ay, dy, y0, y1]]) {
      if (Math.abs(d) < 1e-9) { if (p < lo || p > hi) { t0 = 2; break; } continue; }
      let a = (lo - p) / d, b = (hi - p) / d;
      if (a > b) [a, b] = [b, a];
      t0 = Math.max(t0, a); t1 = Math.min(t1, b);
      if (t0 > t1) break;
    }
    if (t0 <= t1) return true;
  }
  return false;
}

/** Takes a unit out of the walls it was pushed into. */
export function cityPush(city, u, rad) {
  for (const c of city) {
    if (c.dead) continue;
    const ex = c.hw + rad, ey = c.hh + rad, dx = u.x - c.x, dy = u.y - c.y;
    if (Math.abs(dx) >= ex || Math.abs(dy) >= ey) continue;
    if (ex - Math.abs(dx) < ey - Math.abs(dy)) u.x = c.x + (dx < 0 ? -ex : ex);
    else u.y = c.y + (dy < 0 ? -ey : ey);
  }
}

/** A blast hurts every standing house it reaches; a house that runs out of HP falls (the picture reads `dieTick`). */
export function cityBlast(b, x, y, reach, dm, ev) {
  if (!b.city) return;
  for (const c of b.city) {
    if (c.dead) continue;
    const dx = Math.max(Math.abs(x - c.x) - c.hw, 0), dy = Math.max(Math.abs(y - c.y) - c.hh, 0);
    if (dx * dx + dy * dy > reach * reach) continue;
    hurt(b, c, dm, ev);
  }
}

function hurt(b, c, dm, ev) {
  c.hp -= dm;
  if (c.hp > 0) return;
  c.dead = true;
  c.dieTick = b.tick;
  b.cityVer = (b.cityVer || 0) + 1; // the paths of the infantry have to be found again
  ev.push({ k: "bld", id: c.id, x: c.x, y: c.y, hw: c.hw, hh: c.hh });
}

/** Heavy machines roll over houses and flatten them (a tank crossing one takes about half its strength; two flatten it). */
export function cityRoll(b, u, rad, dt, ev) {
  if (!b.city) return;
  for (const c of b.city) {
    if (c.dead || Math.abs(u.x - c.x) > c.hw + rad * 0.5 || Math.abs(u.y - c.y) > c.hh + rad * 0.5) continue;
    hurt(b, c, 600 * dt, ev);
  }
}

// ---- paths: one distance field per direction over the cells of the town, found again whenever a house falls ----
const CELL = 40, PAD = 24; // cell size; how far a unit keeps from a wall
const navs = new WeakMap();

function field(b, team) {
  const box = cityBox(b.city), X0 = Math.floor((box.x0 - 160) / CELL) * CELL, X1 = Math.ceil((box.x1 + 160) / CELL) * CELL;
  const cols = (X1 - X0) / CELL, rows = Math.ceil(b.ch / CELL);
  const blocked = new Uint8Array(cols * rows);
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const x = X0 + (i + 0.5) * CELL, y = (j + 0.5) * CELL;
    if (cityHit(b.city, x, y, PAD)) blocked[i * rows + j] = 1;
  }
  const dist = new Int32Array(cols * rows).fill(1e9), heap = [];
  const push = (d, i) => { heap.push(d * 100000 + i); let n = heap.length - 1; while (n) { const p = (n - 1) >> 1; if (heap[p] <= heap[n]) break; [heap[p], heap[n]] = [heap[n], heap[p]]; n = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let n = 0; for (;;) { const l = 2 * n + 1, r = l + 1; let m = n; if (l < heap.length && heap[l] < heap[m]) m = l; if (r < heap.length && heap[r] < heap[m]) m = r; if (m === n) break; [heap[m], heap[n]] = [heap[n], heap[m]]; n = m; } } return top; };
  const goal = team === 0 ? cols - 1 : 0;
  for (let j = 0; j < rows; j++) if (!blocked[goal * rows + j]) { dist[goal * rows + j] = 0; push(0, goal * rows + j); }
  while (heap.length) {
    const top = pop(), d = Math.floor(top / 100000), id = top % 100000;
    if (d > dist[id]) continue;
    const ci = Math.floor(id / rows), cj = id % rows;
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      if (!di && !dj) continue;
      const ni = ci + di, nj = cj + dj;
      if (ni < 0 || nj < 0 || ni >= cols || nj >= rows || blocked[ni * rows + nj]) continue;
      if (di && dj && (blocked[ci * rows + nj] || blocked[ni * rows + cj])) continue; // no cutting corners
      const nd = d + (di && dj ? 14 : 10), nid = ni * rows + nj;
      if (nd < dist[nid]) { dist[nid] = nd; push(nd, nid); }
    }
  }
  return { X0, X1, cols, rows, dist, blocked };
}

function nav(b, team) {
  let n = navs.get(b);
  if (!n || n.ver !== (b.cityVer || 0)) { n = { ver: b.cityVer || 0, f: [null, null] }; navs.set(b, n); }
  return (n.f[team] ??= field(b, team));
}

/** Where a walking unit of `team` heads for in the town: the next point of the shortest way round the houses, or null outside. */
export function cityWay(b, u) {
  if (!b.city?.length) return null;
  const f = nav(b, u.team);
  if (u.x < f.X0 || u.x >= f.X1) return null;
  let ci = Math.floor((u.x - f.X0) / CELL), cj = Math.min(f.rows - 1, Math.max(0, Math.floor(u.y / CELL)));
  const step = (i, j) => {
    let bi = i, bj = j, bd = f.dist[i * f.rows + j];
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      const ni = i + di, nj = j + dj;
      if ((!di && !dj) || ni < 0 || nj < 0 || ni >= f.cols || nj >= f.rows || f.blocked[ni * f.rows + nj]) continue;
      if (di && dj && (f.blocked[i * f.rows + nj] || f.blocked[ni * f.rows + j])) continue;
      const d = f.dist[ni * f.rows + nj];
      if (d < bd) { bd = d; bi = ni; bj = nj; }
    }
    return [bi, bj];
  };
  [ci, cj] = step(ci, cj);
  [ci, cj] = step(ci, cj);
  return { x: f.X0 + (ci + 0.5) * CELL, y: (cj + 0.5) * CELL, inside: u.x > f.X0 + 80 && u.x < f.X1 - 80 };
}

/** Pace of a soldier in the town: moves in bursts and holds in between, every man in his own rhythm (bounding from corner to corner). */
export function cityPace(b, u) {
  const ph = (b.tick + u.id * 17) % 110;
  return ph < 28 ? 0.3 : CITY_PACE;
}
