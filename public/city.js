// The town in the middle of the field (real-time match). Pure and deterministic: the same code runs on the server side of the
// replay and in both browsers, nothing here uses the clock or Math.random. Plan: docs/packages/stadt-haeuserkampf.md
//
// Scale (measured against the units): a soldier is about 14 field units; the base buildings are about 200 deep and two to three
// storeys high. A street must let a tank (about 130 long, 58 wide) pass: lanes along the field are at least 150, cross streets 165.

import { inside, gaps, corners, toHouse, toField } from './tilt.js';

/** Share of the way from the middle to the machine-gun nest that the town covers (to each side). */
export const CITY_REACH = 0.5;
/** Infantry in the town moves at this fraction of its normal pace: no MARCH sprint between the houses. */
export const CITY_PACE = 1.0;

const ALLEY = 56; // narrowest passage between two groups of houses (infantry only); the avenues are 170 wide (a tank passes)
const AVE = 85; // half width of the avenues

function lcg(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** The houses of the town. Not a grid: groups of one to three houses (single, L, U round a back yard, pair with a passage) are thrown
 *  down at random with at least ALLEY between groups, an avenue along the field and one across the middle stay free. The plan is made
 *  for the near half and turned by 180 degrees for the other (fair for both). Every house is one rectangle of the simulation;
 *  `comp` tells which group it belongs to. The array also carries `yards` (back yards) and `avenues` for the picture. */
export function makeCity(w, h, nestX, grow = 1) { // grow: the town this much longer along the field, with as many more houses (RT.altTown)
  const reach = (w / 2 - nestX) * CITY_REACH * grow, cx = w / 2, r = lcg(20261214);
  const xMin = cx - reach - 90, xMax = cx - AVE - 10, yMin = 60, yMax = h - 60, aveY = Math.round(h * 0.3);
  const wings = [], yards = [];
  const near = (a, b, g) => Math.abs(a.x - b.x) - a.hw - b.hw < g && Math.abs(a.y - b.y) - a.hh - b.hh < g;
  const ok = (ws) => ws.every((a) => a.x - a.hw >= xMin && a.x + a.hw <= xMax && a.y - a.hh >= yMin && a.y + a.hh <= yMax && Math.abs(a.y - aveY) - a.hh >= AVE) && ws.every((a) => wings.every((b) => !near(a, b, ALLEY)));
  const sz = () => ({ hw: Math.round(45 + r() * 70), hh: Math.round(40 + r() * 65) });
  const turn = (ws, ys, px, py, sw, sv) => { // local (u,v) to the field: optionally swapped and mirrored
    const m = (o) => (sw ? { ...o, x: px + sv * o.y, y: py + o.x, hw: o.hh, hh: o.hw } : { ...o, x: px + o.x, y: py + sv * o.y });
    return [ws.map(m), ys.map(m)];
  };
  let comps = 0; const groups = Math.round(((46 * h) / 5064) * (w / 11400) * grow); // a wider field (two against two) or a longer one (Classic Alternativ) has as many more groups of houses
  for (let n = 0; n < 5000 && comps < groups; n++) {
    const px = xMin + r() * (xMax - xMin), py = yMin + r() * (yMax - yMin), kind = r(), sw = r() < 0.5, sv = r() < 0.5 ? -1 : 1;
    let ws = [], ys = [];
    if (kind < 0.45) ws = [{ x: 0, y: 0, ...sz() }];
    else if (kind < 0.68) { // L: a second house touches the side of the first and sticks out
      const a = sz(), b = sz(), sx = r() < 0.5 ? -1 : 1, sy = r() < 0.5 ? -1 : 1;
      ws = [{ x: 0, y: 0, ...a }, { x: sx * (a.hw + b.hw), y: Math.round(sy * (a.hh + b.hh) * (0.3 + r() * 0.4)), ...b }];
    } else if (kind < 0.84) { // U: two arms round a back yard that is open on one side
      const bw = Math.round(32 + r() * 16), bh = Math.round(55 + r() * 45), aw = 2 * bw + 40 + Math.round(r() * 30), ah = Math.round(34 + r() * 20);
      ws = [{ x: 0, y: 0, hw: aw, hh: ah }, { x: -(aw - bw), y: ah + bh, hw: bw, hh: bh }, { x: aw - bw, y: ah + bh, hw: bw, hh: bh }];
      ys = [{ x: 0, y: ah + bh, hw: aw - 2 * bw, hh: bh }];
    } else { // two houses with a narrow passage between them
      const a = sz(), b = sz(), gap = 52 + Math.round(r() * 14);
      ws = [{ x: 0, y: 0, ...a }, { x: a.hw + gap + b.hw, y: Math.round((r() - 0.5) * 70), ...b }];
    }
    [ws, ys] = turn(ws, ys, Math.round(px), Math.round(py), sw, sv);
    ws.forEach((q) => { q.x = Math.round(q.x); q.y = Math.round(q.y); });
    if (!ok(ws)) continue;
    const comp = comps++;
    for (const q of ws) wings.push({ ...q, comp });
    for (const q of ys) yards.push({ x: Math.round(q.x), y: Math.round(q.y), hw: q.hw, hh: q.hh, comp });
  }
  const city = []; city.h = h; // (the width the town was made for)
  const mk = (q, mirror) => {
    const x = mirror ? w - q.x : q.x, y = mirror ? h - q.y : q.y, k = r();
    const fl = k < 0.35 ? 1 : k < 0.9 ? 2 : 3; // like the base: mostly one or two storeys, rarely three
    return { x, y, hw: q.hw, hh: q.hh, fl, roof: Math.floor(r() * 5), seed: Math.floor(r() * 1e6), comp: q.comp + (mirror ? 100 : 0), mirror, mh: 500 + fl * 300, hp: 500 + fl * 300, dead: false, dieTick: -1 };
  };
  for (const q of wings) city.push(mk(q, false));
  for (const q of wings) city.push(mk(q, true));
  // market stalls: low counters against the walls of the houses, with their own random stream (the plan of the houses stays as it was).
  // A stall is a small solid thing like a house (men walk round it, a tank flattens it, shells break it) but does not stop shots.
  const r2 = lcg(777), stalls = [], gapOf = (a, b) => Math.max(Math.abs(a.x - b.x) - a.hw - b.hw, Math.abs(a.y - b.y) - a.hh - b.hh);
  for (const q of wings) {
    if (r2() > 0.45) continue;
    const [nx, ny] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(r2() * 4)], run = nx ? q.hh : q.hw, v = Math.round((r2() - 0.5) * 2 * Math.max(0, run - 34));
    if (run < 40) continue;
    const dp = 12, wd = 30, x = nx ? q.x + nx * (q.hw + dp + 1) : q.x + v, y = nx ? q.y + v : q.y + ny * (q.hh + dp + 1);
    const s = { x, y, hw: nx ? dp : wd, hh: nx ? wd : dp };
    const ahead = { x: x + nx * (dp + 46), y: y + ny * (dp + 46), hw: nx ? 40 : wd, hh: nx ? wd : 40 }; // the way in front of the counter has to stay open
    const inside = s.x - s.hw >= xMin && s.x + s.hw <= xMax && s.y - s.hh >= yMin && s.y + s.hh <= yMax && Math.abs(s.y - aveY) - s.hh >= AVE;
    const clear = wings.every((b) => b === q || gapOf(s, b) >= ALLEY) && wings.every((b) => b === q ? true : gapOf(ahead, b) >= 6) && stalls.every((b) => gapOf(s, b) >= 40);
    if (inside && clear) stalls.push({ ...s, nx, ny, comp: q.comp });
  }
  const mkS = (q, mirror) => ({ x: mirror ? w - q.x : q.x, y: mirror ? h - q.y : q.y, hw: q.hw, hh: q.hh, fl: 0, roof: 0, seed: Math.floor(r2() * 1e6), comp: -1, mirror, stall: 1, low: 1, nx: mirror ? -q.nx : q.nx, ny: mirror ? -q.ny : q.ny, mh: 220, hp: 220, dead: false, dieTick: -1 });
  for (const q of stalls) city.push(mkS(q, false));
  for (const q of stalls) city.push(mkS(q, true));
  city.forEach((c, i) => { c.id = i; });
  city.yards = [...yards.map((q) => ({ ...q })), ...yards.map((q) => ({ ...q, x: w - q.x, y: h - q.y, comp: q.comp + 100 }))];
  city.avenues = [{ x: cx, y: h / 2, hw: AVE, hh: h / 2 }, { x: cx - reach / 2 - 45, y: aveY, hw: reach / 2 + 45, hh: AVE }, { x: cx + reach / 2 + 45, y: h - aveY, hw: reach / 2 + 45, hh: AVE }];
  return city;
}

/** The part of the field the town occupies. */
export function cityBox(city) {
  if (city.$town) return city.$town; // a map of the editor (map-data.js): only its houses are the town, not its water
  if (city.$box && city.$boxN === city.length) return city.$box; // cached on the list: fog asks for it for every pair of units
  let x0 = 1e9, x1 = -1e9;
  for (const c of city) { x0 = Math.min(x0, c.x - c.hw); x1 = Math.max(x1, c.x + c.hw); }
  city.$box = { x0, x1 }; city.$boxN = city.length;
  return city.$box;
}

/** How far the fog of a side reaches back over the middle line: up to the edge of the town (0 without a town). */
export function fogReach(city, w) {
  if (!city || !city.length) return 0;
  const box = cityBox(city);
  return Math.max(0, Math.max(w / 2 - box.x0, box.x1 - w / 2));
}
/** 1 on open ground, down to 0.75 deep inside the town: units see a little less far between the houses (ramp over 300 from the edge). */
export function townSight(city, x) {
  if (!city || !city.length) return 1;
  const box = cityBox(city), depth = Math.min(x - box.x0, box.x1 - x);
  return depth <= 0 ? 1 : 1 - 0.25 * Math.min(1, depth / 300);
}

/** Is a point inside a standing house (grown by pad)? */
// A steep slope of a map with heights (c.steep, map-town.js) stops vehicles and lets men through. Who asks about walls without naming a path class is told
// beforehand whether the one who walks is a vehicle (sim.js, once per unit and tick); the fields of the paths know it from their class. Maps without heights have no such box.
let WHEELS = false;
export const cityAsk = (vehicle) => { WHEELS = !!vehicle; };
export function cityHit(city, x, y, pad = 0) {
  for (const c of city) if (!c.dead && !(c.steep && !WHEELS) && inside(c, x, y, pad)) return c;
  return null;
}

/** Height of the top of a house in field units (a kit unit is 1.15 field units, a storey 58, the deck 1.5; the same numbers as roofZ in house-up.js, for the whole footprint). */
export const houseTop = (c) => (c.east ? c.roofZ : 1.15 * (2 + (c.fl || 0) * 58 + 1.5)); // east: a building of the map editor in its real height (map-town.js eastBox)
/** Line of sight from a roof: from (ax,ay) at height az to (bx,by) at height bz. A house only blocks when its top is above the line where the line crosses it
 *  (low houses are looked over, high ones block), the house the eye stands on (own) never does. Plain loop over the houses, only used for the few eyes on roofs. */
export function cityBlockedHigh(city, ax, ay, az, bx, by, bz = 0, own = null) {
  const dx = bx - ax, dy = by - ay;
  for (const c of city) {
    if (c === own || c.dead || c.low || c.open) continue;
    let x0 = c.x - c.hw, x1 = c.x + c.hw, y0 = c.y - c.hh, y1 = c.y + c.hh;
    if ((ax < x0 && bx < x0) || (ax > x1 && bx > x1) || (ay < y0 && by < y0) || (ay > y1 && by > y1)) continue;
    let px = ax, py = ay, vx = dx, vy = dy;
    if (c.cs !== undefined) { const [sx, sy] = toHouse(c, ax, ay), [ex, ey] = toHouse(c, bx, by); px = sx; py = sy; vx = ex - sx; vy = ey - sy; x0 = -c.ow; x1 = c.ow; y0 = -c.oh; y1 = c.oh; } // a turned house: the line seen from the house
    let t0 = 0, t1 = 1;
    if (Math.abs(vx) < 1e-9) { if (px < x0 || px > x1) continue; }
    else { let a = (x0 - px) / vx, e = (x1 - px) / vx; if (a > e) { const t = a; a = e; e = t; } if (a > t0) t0 = a; if (e < t1) t1 = e; if (t0 > t1) continue; }
    if (Math.abs(vy) < 1e-9) { if (py < y0 || py > y1) continue; }
    else { let a = (y0 - py) / vy, e = (y1 - py) / vy; if (a > e) { const t = a; a = e; e = t; } if (a > t0) t0 = a; if (e < t1) t1 = e; if (t0 > t1) continue; }
    const zIn = az + (bz - az) * t0, zOut = az + (bz - az) * t1;
    if (houseTop(c) > Math.min(zIn, zOut)) return true;
  }
  return false;
}

/** Does the straight line from (ax,ay) to (bx,by) cross a standing house? Shooters inside a house are not blocked by their own. */
export function cityBlocked(city, ax, ay, bx, by, pad = 0) {
  return !!cityFirst(city, ax, ay, bx, by, pad, true);
}

// A lookup grid over the houses (they never move): a line of sight or a unit only looks at the houses near it instead of at all of
// them. The results are exactly those of the plain loop (test/city-index.test.ts), so both players' matches stay identical.
const IC = 160, GROW = 64, NEAR = 320; // cell size; houses are listed with this margin for lines (pad <= GROW) and this one for pushing
const indexes = new WeakMap();
/** (speed, 02.01.2027) All entries of a town in one shape: made in different places (houses, wings, water, slopes) they had 17 shapes, and every look at a wall, the most frequent question of the
 *  rules, had to search for its fields. The same values in the same places of the list; for a town just made, before anybody keeps one of its entries. */
export function oneShape(city) {
  for (let i = 0; i < city.length; i++) city[i] = Object.assign({ x: undefined, y: undefined, hw: undefined, hh: undefined, fl: undefined, roof: undefined, seed: undefined, style: undefined, mirror: undefined, stall: undefined, low: undefined, open: undefined, water: undefined, steep: undefined, cliff: undefined, mh: undefined, hp: undefined, dead: undefined, dieTick: undefined, rot: undefined, cs: undefined, sn: undefined, ow: undefined, oh: undefined, model: undefined, turn: undefined, w0: undefined, h0: undefined, top: undefined, comp: undefined, item: undefined, id: undefined, east: undefined, part: undefined, roofZ: undefined, boon: undefined, ost: undefined, wv: undefined }, city[i]);
  return city;
}
function indexOf(city) {
  let ix = indexes.get(city);
  if (ix && ix.n === city.length) return ix;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const c of city) { x0 = Math.min(x0, c.x - c.hw - NEAR); x1 = Math.max(x1, c.x + c.hw + NEAR); y0 = Math.min(y0, c.y - c.hh - NEAR); y1 = Math.max(y1, c.y + c.hh + NEAR); }
  const cols = Math.ceil((x1 - x0) / IC) + 1, rows = Math.ceil((y1 - y0) / IC) + 1;
  const fill = (grow, keep = null) => {
    const cells = Array.from({ length: cols * rows }, () => []);
    city.forEach((c, k) => {
      if (keep && !keep(c)) return;
      const i1 = Math.floor((c.x + c.hw + grow - x0) / IC), j1 = Math.floor((c.y + c.hh + grow - y0) / IC);
      for (let i = Math.max(0, Math.floor((c.x - c.hw - grow - x0) / IC)); i <= i1; i++)
        for (let j = Math.max(0, Math.floor((c.y - c.hh - grow - y0) / IC)); j <= j1; j++) cells[i * rows + j].push(k); // in city order
    });
    return cells;
  };
  ix = { n: city.length, x0, y0, x1, y1, cols, rows, line: fill(GROW), sight: fill(GROW, (c) => !c.low), push: fill(NEAR), seen: new Int32Array(city.length), q: 0 };
  indexes.set(city, ix);
  return ix;
}

/** The first standing house on the line from (ax,ay) to (bx,by), or null. `any`: whichever is found first will do. */
export function cityFirst(city, ax, ay, bx, by, pad = 0, any = false) {
  if (!city.length) return null;
  const ix = indexOf(city), dx = bx - ax, dy = by - ay;
  if (pad > GROW) return firstPlain(city, ax, ay, bx, by, pad);
  if ((ax < ix.x0 && bx < ix.x0) || (ax > ix.x1 && bx > ix.x1) || (ay < ix.y0 && by < ix.y0) || (ay > ix.y1 && by > ix.y1)) return null;
  const q = ++ix.q, seen = ix.seen, rows = ix.rows, lines = pad ? ix.line : ix.sight; // a look or a shot (pad 0) is never stopped by what is low (enters): those are not even listed for it (V846; Citadel: 795 of 1110 are slopes and water)
  const col = (x) => Math.max(0, Math.min(ix.cols - 1, Math.floor((x - ix.x0) / IC)));
  const row = (y) => Math.max(0, Math.min(rows - 1, Math.floor((y - ix.y0) / IC)));
  const lo = Math.min(ax, bx), hi = Math.max(ax, bx), first = col(lo), last = col(hi), dir = dx < 0 ? -1 : 1;
  let best = -1, bt = 2;
  for (let i = dir > 0 ? first : last; i >= first && i <= last; i += dir) { // column by column, in the direction of the line
    let ya = ay, yb = by, out = 1;
    if (first !== last) {
      const sx0 = Math.max(lo, ix.x0 + i * IC), sx1 = Math.min(hi, ix.x0 + (i + 1) * IC);
      const u = i === first ? lo : sx0, v = i === last ? hi : sx1;
      ya = ay + (dy * (u - ax)) / dx; yb = ay + (dy * (v - ax)) / dx;
      out = ((dir > 0 ? v : u) - ax) / dx;
    }
    for (let j = row(Math.min(ya, yb) - 1), j1 = row(Math.max(ya, yb) + 1); j <= j1; j++) {
      for (const k of lines[i * rows + j]) {
        if (seen[k] === q) continue;
        seen[k] = q;
        const t = enters(city[k], ax, ay, bx, by, dx, dy, pad);
        if (t < bt || (t === bt && k < best)) { bt = t; best = k; if (any) return city[k]; }
      }
    }
    if (bt < out - 1e-6) break; // nothing in the columns further on can be entered earlier
  }
  return best < 0 ? null : city[best];
}

/** Where (0..1) the line enters this standing house; 2: not at all. */
function enters(c, ax, ay, bx, by, dx, dy, pad) {
  if (c.dead || ((c.low || c.open) && !pad) || (c.steep && !WHEELS)) return 2; // a low stall does not stop shots (pad > 0 is a walking test: it does stop a man); a steep slope only stops vehicles
  let x0 = c.x - c.hw - pad, x1 = c.x + c.hw + pad, y0 = c.y - c.hh - pad, y1 = c.y + c.hh + pad;
  if ((ax < x0 && bx < x0) || (ax > x1 && bx > x1) || (ay < y0 && by < y0) || (ay > y1 && by > y1)) return 2; // cheap reject
  if (c.cs !== undefined) { const [sx, sy] = toHouse(c, ax, ay), [ex, ey] = toHouse(c, bx, by); ax = sx; ay = sy; dx = ex - sx; dy = ey - sy; x0 = -c.ow - pad; x1 = c.ow + pad; y0 = -c.oh - pad; y1 = c.oh + pad; } // a turned house: the line seen from the house
  let t0 = 0, t1 = 1;
  if (Math.abs(dx) < 1e-9) { if (ax < x0 || ax > x1) return 2; }
  else { let a = (x0 - ax) / dx, b = (x1 - ax) / dx; if (a > b) { const t = a; a = b; b = t; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) return 2; }
  if (Math.abs(dy) < 1e-9) { if (ay < y0 || ay > y1) return 2; }
  else { let a = (y0 - ay) / dy, b = (y1 - ay) / dy; if (a > b) { const t = a; a = b; b = t; } if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 > t1) return 2; }
  return t0;
}

function firstPlain(city, ax, ay, bx, by, pad) {
  let best = null, bt = 2;
  for (const c of city) { const t = enters(c, ax, ay, bx, by, bx - ax, by - ay, pad); if (t < bt) { bt = t; best = c; } }
  return best;
}

/** Takes a unit out of the walls it was pushed into. */
const SLOPES = new WeakMap(); // city -> its cliffs and steep slopes
/** On a map with heights: does the straight way between two places cross a cliff (or, for a vehicle, a steep slope)? The last way out of a stuck unit (sim.js freeSpot) must not jump one. */
export function slopeBetween(city, ax, ay, bx, by) {
  if (!city.$relief) return false;
  let l = SLOPES.get(city); if (!l) SLOPES.set(city, (l = city.filter((c) => c.cliff || c.steep)));
  for (const c of l) if (enters(c, ax, ay, bx, by, bx - ax, by - ay, 1) <= 1) return true;
  return false;
}
export function cityPush(city, u, rad) {
  if (!city.length) return;
  const ix = indexOf(city), i = Math.floor((u.x - ix.x0) / IC), j = Math.floor((u.y - ix.y0) / IC);
  if (i < 0 || j < 0 || i >= ix.cols || j >= ix.rows) return; // further than NEAR from every house
  for (const k of ix.push[i * ix.rows + j]) {
    const c = city[k];
    if (c.dead || (c.steep && !WHEELS)) continue;
    if (c.cs !== undefined) { pushTurned(c, u, rad); continue; }
    const dx = u.x - c.x, dy = u.y - c.y, ex = c.hw + rad, ey = c.hh + rad;
    if (Math.abs(dx) >= ex || Math.abs(dy) >= ey) continue; // cheap reject
    const nx = Math.max(-c.hw, Math.min(c.hw, dx)), ny = Math.max(-c.hh, Math.min(c.hh, dy)); // nearest point of the wall
    const ox = dx - nx, oy = dy - ny, d2 = ox * ox + oy * oy;
    if (d2 > 0) { // outside the box: a circle of radius rad round the nearest point
      if (d2 >= rad * rad) continue;
      const d = Math.sqrt(d2), k2 = rad / d;
      u.x = c.x + nx + ox * k2; u.y = c.y + ny + oy * k2;
    } else if (ex - Math.abs(dx) < ey - Math.abs(dy)) u.x = c.x + (dx < 0 ? -ex : ex); // inside: out by the shortest way
    else u.y = c.y + (dy < 0 ? -ey : ey);
  }
}

/** The same as in cityPush for a turned house: worked out from the house, then laid back on the field. */
function pushTurned(c, u, rad) {
  let [dx, dy] = toHouse(c, u.x, u.y);
  const ex = c.ow + rad, ey = c.oh + rad;
  if (Math.abs(dx) >= ex || Math.abs(dy) >= ey) return;
  const nx = Math.max(-c.ow, Math.min(c.ow, dx)), ny = Math.max(-c.oh, Math.min(c.oh, dy)), ox = dx - nx, oy = dy - ny, d2 = ox * ox + oy * oy;
  if (d2 > 0) {
    if (d2 >= rad * rad) return;
    const k2 = rad / Math.sqrt(d2); dx = nx + ox * k2; dy = ny + oy * k2;
  } else if (ex - Math.abs(dx) < ey - Math.abs(dy)) dx = dx < 0 ? -ex : ex;
  else dy = dy < 0 ? -ey : ey;
  [u.x, u.y] = toField(c, dx, dy);
}

/** All boxes of the building `c` belongs to, the drawn one first (map-town.js wingsOf: a wing follows its house in the list, `part` is its number). A house of one box: just that one. */
export function boxesOf(b, c) {
  const i0 = c.part ? b.city.indexOf(c) - c.part : c.east !== undefined || c.ost !== undefined ? b.city.indexOf(c) : -1, h = i0 < 0 ? c : b.city[i0];
  if (!h || i0 < 0) return [c];
  const l = [h]; for (let n = 1; b.city[i0 + n]?.part === n; n++) l.push(b.city[i0 + n]);
  return l;
}

/** A blast hurts every standing house it reaches; a house that runs out of HP falls (the picture reads `dieTick`). */
/** wave: the blast wave of the atom bomb; the house then falls away from it (c.wv = the direction, looks only). */
/** spare: a Set of buildings this blast does not touch. */
export function cityBlast(b, x, y, reach, dm, ev, wave, spare) {
  if (!b.city) return;
  let hit = null; // the boxes of a building already hurt by this blast: it has one health (V817)
  for (const c of b.city) {
    if (c.dead || spare?.has(c) || (c.part && hit?.includes(c))) continue;
    const [dx, dy] = c.cs === undefined ? [Math.max(Math.abs(x - c.x) - c.hw, 0), Math.max(Math.abs(y - c.y) - c.hh, 0)] : gaps(c, x, y);
    if (dx * dx + dy * dy > reach * reach) continue;
    if (wave) c.wv = Math.atan2(c.y - y, c.x - x);
    hit = hurt(b, c, dm, ev);
  }
}

/** A building of several boxes (a hospital and its wings) has one health and falls as a whole, as it is drawn (V817): before, its wings went on standing unseen, stopped shots and threw
 *  their shadow into the fog. Returns its boxes. */
function hurt(b, c, dm, ev) {
  if (c.hp === Infinity) return null; // water, main buildings and town walls of an editor map: not even the atom bomb (map-data.js)
  const all = boxesOf(b, c), hp = c.hp - dm;
  for (const o of all) o.hp = hp;
  if (hp > 0) return all;
  for (const o of all) {
    o.dead = true;
    o.dieTick = b.tick;
    if (c.wv !== undefined) o.wv = c.wv;
    for (const u of b.units) if (!u.dead && (u.roof === o.id || u.gar === o.id)) u.hp = 0; // the roof emplacements and the garrison go down with the house
    ev.push({ k: "bld", id: o.id, x: o.x, y: o.y, hw: o.hw, hh: o.hh, ...(o.wv === undefined ? {} : { wv: o.wv }) });
  }
  b.cityVer = (b.cityVer || 0) + 1; // the paths of the infantry have to be found again
  return all;
}

// ---- paths: one distance field per direction over the cells of the town, found again whenever a house falls ----
const NAV_CELL = 10; // a map may ask for coarser cells (city.$cell, maps/outpost.js): a large town then costs no more to search
/** How far the centre of a body keeps from a wall in the path field: [men, vehicles]. Larger than the body (HB in sim.js: man 16, tank 44),
 *  so a unit that follows the path is never pushed off it. A vehicle needs 2 x 48: it passes the avenues, not the narrow lanes. */
export const PADS = [18, 48, 50]; // third: the Mastodon
/** Room for a vehicle (new Classic, Bene 31.12.2026): before it settles on a way it asks whether it gets through there with room to spare. A cell nearer than ROOM[cls] to a wall, or in
 *  the way of a tree or boulder, is narrow; a step through it costs DEAR times as much. So it takes the next best way round over open ground, and squeezes through a narrow place only where
 *  no other way leads or the way round is many times longer. Grid values: 1 a wall is near, 2 a solid piece of scenery, 3 both. */
export const ROOM = [0, 66, 70], DEAR = 8;
const TREE_ROOM = 48; // from the rim of a tree to the middle of the vehicle
function narrowCells(b, cls, X0, Y0, cols, rows, CELL) {
  if (!b.alt || !ROOM[cls]) return null;
  const near = new Uint8Array(cols * rows), pad = ROOM[cls];
  const each = (x0, x1, y0, y1, test, v) => {
    const i0 = Math.max(0, Math.floor((x0 - X0) / CELL)), i1 = Math.min(cols - 1, Math.floor((x1 - X0) / CELL)), j0 = Math.max(0, Math.floor((y0 - Y0) / CELL)), j1 = Math.min(rows - 1, Math.floor((y1 - Y0) / CELL));
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) if (test(X0 + (i + 0.5) * CELL, Y0 + (j + 0.5) * CELL)) near[i * rows + j] |= v;
  };
  for (const c of b.city) if (!c.dead) each(c.x - c.hw - pad, c.x + c.hw + pad, c.y - c.hh - pad, c.y + c.hh + pad, (x, y) => inside(c, x, y, pad), 1);
  for (const d of b.city.deco ?? []) if (d.solid) { const r = d.r + TREE_ROOM; each(d.x - r, d.x + r, d.y - r, d.y + r, (x, y) => (x - d.x) * (x - d.x) + (y - d.y) * (y - d.y) < r * r, 2); }
  return near;
}
/** How many narrow cells the straight line from a to b crosses (one look per cell). */
function narrowOn(f, Y0, cell, ax, ay, bx, by) {
  const n = Math.max(1, Math.ceil(Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay)) / cell)); let c = 0;
  for (let k = 1; k <= n; k++) {
    const i = Math.floor((ax + ((bx - ax) * k) / n - f.X0) / cell), j = Math.floor((ay + ((by - ay) * k) / n - Y0) / cell);
    if (i >= 0 && j >= 0 && i < f.cols && j < f.rows && f.near[i * f.rows + j]) c++;
  }
  return c;
}
/** May the way be shortened to its n-th cell? Only when the straight line is no narrower than the way itself. */
const asRoomy = (f, Y0, cell, x, y, way, n, px, py) => { if (!f.near) return true; let c = 0; for (let k = 1; k <= n; k++) if (f.near[way[k][0] * f.rows + way[k][1]]) c++; return narrowOn(f, Y0, cell, x, y, px, py) <= c; };
/** Does the straight line from a to b lead a vehicle through a narrow place? Where it starts and the last bit to the goal do not count: it may stand at a wall, and a house is taken at its wall. */
export function cityTight(b, cls, ax, ay, bx, by) {
  if (!b.alt || !ROOM[cls] || !b.city?.length) return false;
  const f = nav(b, 0, cls), L = Math.sqrt((bx - ax) * (bx - ax) + (by - ay) * (by - ay)), n = Math.ceil((L - 120) / f.cell); let open = false;
  for (let k = 0; k <= n; k++) {
    const i = Math.floor((ax + ((bx - ax) * k * f.cell) / L - f.X0) / f.cell), j = Math.floor((ay + ((by - ay) * k * f.cell) / L) / f.cell);
    if (!(i >= 0 && j >= 0 && i < f.cols && j < f.rows && f.near[i * f.rows + j])) open = true; else if (open) return true;
  }
  return false;
}
const navs = new WeakMap();

function field(b, team, cls, n, to) { // n: the grids both sides share { bl: blocked, nr: narrow }; to: { x0, x1, y0, y1 }: the way to this area instead of the one to the end of the town
  const PAD = PADS[cls], blockedOf = n.bl;
  const CELL = b.city.$cell ?? NAV_CELL, box = b.city.$nav ?? cityBox(b.city), X0 = Math.floor((box.x0 - 160) / CELL) * CELL, X1 = Math.ceil((box.x1 + 160) / CELL) * CELL;
  const cols = (X1 - X0) / CELL, rows = Math.ceil(b.ch / CELL);
  const blocked = blockedOf[cls] ?? new Uint8Array(cols * rows);
  if (!blockedOf[cls]) for (const c of b.city) { // every standing house, grown by PAD, marks its cells
    if (c.dead || (c.steep && cls === 0)) continue; // (a steep slope is ground for men)
    const i0 = Math.max(0, Math.floor((c.x - c.hw - PAD - X0) / CELL)), i1 = Math.min(cols - 1, Math.floor((c.x + c.hw + PAD - X0) / CELL));
    const j0 = Math.max(0, Math.floor((c.y - c.hh - PAD) / CELL)), j1 = Math.min(rows - 1, Math.floor((c.y + c.hh + PAD) / CELL));
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const x = X0 + (i + 0.5) * CELL, y = (j + 0.5) * CELL;
      if (inside(c, x, y, PAD)) blocked[i * rows + j] = 1;
    }
  }
  const near = (n.nr[cls] ??= narrowCells(b, cls, X0, 0, cols, rows, CELL)), RING = near ? 14 * DEAR + 1 : 15;
  // Dial's bucket queue: the steps cost 10 or 14, so 15 rotating buckets do (more where narrow cells cost more); the distances are the same numbers as with a heap (they are the unique shortest ones)
  const dist = new Int32Array(cols * rows).fill(1e9), bk = Array.from({ length: RING }, () => []);
  let pending = 0;
  const goal = team === 0 ? cols - 1 : 0;
  if (to) for (let i = Math.max(0, Math.floor((to.x0 - X0) / CELL)); i <= Math.min(cols - 1, Math.floor((to.x1 - X0) / CELL)); i++) for (let j = Math.max(0, Math.floor(to.y0 / CELL)); j <= Math.min(rows - 1, Math.floor(to.y1 / CELL)); j++) { if (!blocked[i * rows + j]) { dist[i * rows + j] = 0; bk[0].push(i * rows + j); pending++; } }
  else for (let j = 0; j < rows; j++) if (!blocked[goal * rows + j]) { dist[goal * rows + j] = 0; bk[0].push(goal * rows + j); pending++; }
  for (let d = 0; pending; d++) {
    const q = bk[d % RING];
    while (q.length) {
      const id = q.pop(); pending--;
      if (dist[id] !== d) continue;
      const ci = (id / rows) | 0, cj = id - ci * rows;
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
        if (!di && !dj) continue;
        const ni = ci + di, nj = cj + dj;
        if (ni < 0 || nj < 0 || ni >= cols || nj >= rows || blocked[ni * rows + nj]) continue;
        if (di && dj && (blocked[ci * rows + nj] || blocked[ni * rows + cj])) continue; // no cutting corners
        const nid = ni * rows + nj, nd = d + (di && dj ? 14 : 10) * (near && near[nid] ? DEAR : 1);
        if (nd < dist[nid]) { dist[nid] = nd; bk[nd % RING].push(nid); pending++; }
      }
    }
  }
  blockedOf[cls] = blocked; // the same grid serves both teams
  return { cell: CELL, X0, X1, cols, rows, dist, blocked, near };
}

// ---- a house fell: the fields are mended round the gap instead of found anew over the whole town (V789) ----
// A fall only frees cells, so ways only get shorter. Dijkstra from the cells round the freed ones gives the very numbers a search from scratch
// gives (shortest distances are unique), at the cost of the cells that really change. Before, every fall cost a search of the whole town for
// every class and side, and of the window of every house somebody walks to: about 100 ms in one tick on a large map.
const deadOf = (city) => Uint8Array.from(city, (c) => (c.dead ? 1 : 0));
/** The houses that fell since `was` (deadOf) was taken; null when the list is not the same any more (then everything is found anew). */
function fallenSince(city, was) {
  if (!was || was.length !== city.length) return null;
  const out = [];
  for (let i = 0; i < city.length; i++) { const d = city[i].dead ? 1 : 0; if (d !== was[i]) { if (!d) return null; out.push(city[i]); } }
  return out.length ? out : null;
}
/** Clears in `blocked` the cells the fallen houses held and no standing house holds (the marking rule of the fields); returns their ids (i * rows + j). */
function freeCells(city, fallen, PAD, CELL, X0, Y0, cols, rows, blocked) {
  const out = [];
  for (const c of fallen) {
    const i0 = Math.max(0, Math.floor((c.x - c.hw - PAD - X0) / CELL)), i1 = Math.min(cols - 1, Math.floor((c.x + c.hw + PAD - X0) / CELL));
    const j0 = Math.max(0, Math.floor((c.y - c.hh - PAD - Y0) / CELL)), j1 = Math.min(rows - 1, Math.floor((c.y + c.hh + PAD - Y0) / CELL));
    if (i1 < i0 || j1 < j0) continue;
    const near = city.filter((o) => !o.dead && !(o.steep && PAD === PADS[0]) && Math.abs(o.x - c.x) < o.hw + c.hw + 2 * PAD + CELL && Math.abs(o.y - c.y) < o.hh + c.hh + 2 * PAD + CELL);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const id = i * rows + j; if (!blocked[id]) continue;
      const x = X0 + (i + 0.5) * CELL, y = Y0 + (j + 0.5) * CELL;
      let held = false; for (const o of near) if (inside(o, x, y, PAD)) { held = true; break; }
      if (!held) { blocked[id] = 0; out.push(id); }
    }
  }
  return out;
}
/** The same for the grid of the narrow places: [the grid after the fall, the cells that are no longer narrow]. A tree keeps its cells narrow. */
function widen(city, fallen, cls, CELL, X0, Y0, cols, rows, near) {
  if (!near) return [null, []];
  const nr = near.slice(), out = freeCells(city, fallen, ROOM[cls], CELL, X0, Y0, cols, rows, nr).filter((id) => { if (near[id] & 2) { nr[id] = 2; return false; } return true; });
  return [nr, out];
}
/** dist: the distances before the fall, blocked: the cells after it, freed: the ids that became free. INF: no way (and the cap of a house field).
 *  dear: the step factor of a column (the boss's long drive) or null; near: the narrow cells or null; source(i, j): is this free cell a goal of the field? */
function mend(dist, blocked, cols, rows, freed, INF, dear, near, source) {
  const dearAt = (i, id) => (dear ? dear[i] : 1) * (near && near[id] ? DEAR : 1);
  const hd = [], hi = []; // a heap of [distance, cell]
  const push = (d, id) => { let k = hd.length; hd.push(d); hi.push(id); while (k > 0) { const p = (k - 1) >> 1; if (hd[p] <= d) break; hd[k] = hd[p]; hi[k] = hi[p]; k = p; } hd[k] = d; hi[k] = id; };
  const pop = () => { const n = hd.length - 1, d = hd[n], id = hi[n]; hd.pop(); hi.pop(); if (n > 0) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= n) break; if (c + 1 < n && hd[c + 1] < hd[c]) c++; if (hd[c] >= d) break; hd[k] = hd[c]; hi[k] = hi[c]; k = c; } hd[k] = d; hi[k] = id; } };
  const seen = new Set();
  const look = (ci, cj) => { // the best way into this cell from its neighbours as they stand (a freed cell opens ways into itself and, round its corners, between its neighbours)
    const id = ci * rows + cj; if (ci < 0 || cj < 0 || ci >= cols || cj >= rows || blocked[id] || seen.has(id)) return;
    seen.add(id);
    let best = source(ci, cj) ? 0 : dist[id]; const f = dearAt(ci, id);
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      if (!di && !dj) continue;
      const mi = ci + di, mj = cj + dj;
      if (mi < 0 || mj < 0 || mi >= cols || mj >= rows || blocked[mi * rows + mj]) continue;
      if (di && dj && (blocked[ci * rows + mj] || blocked[mi * rows + cj])) continue; // no cutting corners
      const dm = dist[mi * rows + mj]; if (dm >= INF) continue;
      const nd = dm + (di && dj ? 14 : 10) * f;
      if (nd < INF && nd < best) best = nd;
    }
    if (best < dist[id]) { dist[id] = best; push(best, id); }
  };
  for (const id of freed) { const ci = (id / rows) | 0, cj = id - ci * rows; for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) look(ci + di, cj + dj); }
  while (hd.length) {
    const d = hd[0], id = hi[0]; pop();
    if (dist[id] !== d) continue;
    const ci = (id / rows) | 0, cj = id - ci * rows;
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      if (!di && !dj) continue;
      const ni = ci + di, nj = cj + dj;
      if (ni < 0 || nj < 0 || ni >= cols || nj >= rows || blocked[ni * rows + nj]) continue;
      if (di && dj && (blocked[ci * rows + nj] || blocked[ni * rows + cj])) continue;
      const nid = ni * rows + nj, nd = d + (di && dj ? 14 : 10) * dearAt(ni, nid);
      if (nd < INF && nd < dist[nid]) { dist[nid] = nd; push(nd, nid); }
    }
  }
}
/** The fields of the town after a fall, mended from those before it; null: find them anew. */
function navMended(b, n, ver) {
  const fallen = fallenSince(b.city, n.was); if (!fallen) return null;
  const CELL = b.city.$cell ?? NAV_CELL, box = b.city.$nav ?? cityBox(b.city), X0 = Math.floor((box.x0 - 160) / CELL) * CELL, X1 = Math.ceil((box.x1 + 160) / CELL) * CELL, cols = (X1 - X0) / CELL, rows = Math.ceil(b.ch / CELL);
  const out = { ver, f: PADS.map(() => [null, null]), bl: [], nr: [], was: deadOf(b.city) };
  for (let cls = 0; cls < PADS.length; cls++) {
    const any = n.f[cls][0] ?? n.f[cls][1]; if (!n.bl[cls] || !any) continue;
    if (any.cell !== CELL || any.X0 !== X0 || any.X1 !== X1 || any.cols !== cols || any.rows !== rows) return null;
    const bl = n.bl[cls].slice(), freed = freeCells(b.city, fallen, PADS[cls], CELL, X0, 0, cols, rows, bl);
    const [nr, wider] = widen(b.city, fallen, cls, CELL, X0, 0, cols, rows, n.nr[cls]), moved = wider.length ? freed.concat(wider) : freed;
    out.bl[cls] = bl; out.nr[cls] = nr;
    for (let team = 0; team < 2; team++) {
      const f = n.f[cls][team]; if (!f) continue;
      const dist = f.dist.slice(), goal = team === 0 ? cols - 1 : 0;
      if (moved.length) mend(dist, bl, cols, rows, moved, 1e9, null, nr, (i) => i === goal);
      out.f[cls][team] = { cell: CELL, X0, X1, cols, rows, dist, blocked: bl, near: nr };
    }
  }
  return out;
}
/** The fields to the houses after a fall: those whose window the fallen houses do not touch stay, the others are mended. */
function houseMended(b, m, ver) {
  const fallen = fallenSince(b.city, m.was); if (!fallen) return null;
  const out = { ver, f: new Map(), was: deadOf(b.city) };
  for (const [key, f] of m.f) {
    if (!f) continue; // no way to it then: asked anew
    const wide = key >= 1e6 ? Math.floor(key / 1e6) - 1 : -1, rest = key - (wide >= 0 ? 1e6 * (1 + wide) : 0), cls = rest % 4, k = (rest - cls) / 4, PAD = PADS[cls], M = Math.max(PAD, f.near ? ROOM[cls] : 0);
    const hit = fallen.filter((c) => !(c.x + c.hw + M < f.X0 || c.x - c.hw - M > f.X1 || c.y + c.hh + M < f.Y0 || c.y - c.hh - M > f.Y1));
    if (!hit.length) { out.f.set(key, f); continue; }
    const bl = f.blocked.slice(), freed = freeCells(b.city, hit, PAD, HCELL, f.X0, f.Y0, f.cols, f.rows, bl), dist = f.dist.slice(), [nr, wider] = widen(b.city, hit, cls, HCELL, f.X0, f.Y0, f.cols, f.rows, f.near), moved = wider.length ? freed.concat(wider) : freed;
    if (moved.length) {
      let dear = null; if (wide >= 0) { dear = new Uint8Array(f.cols); for (let i = 0; i < f.cols; i++) dear[i] = (wide === 0 ? f.X0 + (i + 0.5) * HCELL > b.w / 2 : f.X0 + (i + 0.5) * HCELL < b.w / 2) ? 2 : 1; }
      const mem = b.hz.mem[k], reach = PAD + HCELL * 1.5;
      mend(dist, bl, f.cols, f.rows, moved, HINF, dear, nr, (i, j) => { const x = f.X0 + (i + 0.5) * HCELL, y = f.Y0 + (j + 0.5) * HCELL; for (const idx of mem) { const c = b.city[idx]; if (Math.hypot(...gaps(c, x, y)) <= reach) return true; } return false; });
    }
    out.f.set(key, { X0: f.X0, X1: f.X1, Y0: f.Y0, Y1: f.Y1, cols: f.cols, rows: f.rows, dist, blocked: bl, near: nr });
  }
  return out;
}
/** For the tests: the fields kept for this battle as they stand. */
export const fieldsOf = (b) => ({ nav: navs.get(b) ?? null, house: hfields.get(b) ?? null });

function nav(b, team, cls) {
  let n = navs.get(b); const ver = b.cityVer || 0;
  if (n && n.ver !== ver) { n = navMended(b, n, ver); if (n) navs.set(b, n); }
  if (!n) { n = { ver, f: PADS.map(() => [null, null]), bl: [], nr: [], was: deadOf(b.city) }; navs.set(b, n); }
  return (n.f[cls][team] ??= field(b, team, cls, n));
}

/** The nearest point to (x, y) where a body of path class `cls` clears every standing house (tactic modes: a defence place must lie on the paths). Rings of growing size, integer steps, no random numbers. */
export function cityFreeNear(b, cls, x, y) {
  if (!b.city?.length) return { x, y };
  const PAD = PADS[cls], free = (px, py) => { for (const c of b.city) if (!c.dead && !(c.steep && cls === 0) && inside(c, px, py, PAD)) return false; return true; };
  if (free(x, y)) return { x, y };
  for (let r = 10; r <= 400; r += 10) {
    let best = null, bd = 1e18;
    for (let i = -r; i <= r; i += 10) for (const [px, py] of [[x + i, y - r], [x + i, y + r], [x - r, y + i], [x + r, y + i]]) {
      if (py < 5 || py > b.ch - 5) continue;
      const dd = (px - x) * (px - x) * 0.5 + (py - y) * (py - y); // moving along the line (x) is cheaper than moving across it: the places keep their spread
      if (dd < bd && free(px, py)) { bd = dd; best = { x: px, y: py }; }
    }
    if (best) return best;
  }
  return { x, y };
}

/** Can a body of path class `cls` stand at (x, y) and walk from there to the enemy end of the town (not inside the grown houses, not in a closed yard)? Tactic modes: a defence place has to be reachable. */
export function cityReach(b, cls, team, x, y) {
  if (!b.city?.length) return true;
  const f = nav(b, team, cls);
  if (x < f.X0 || x >= f.X1) return true;
  const i = Math.floor((x - f.X0) / f.cell), j = Math.min(f.rows - 1, Math.max(0, Math.floor(y / f.cell)));
  return !f.blocked[i * f.rows + j] && f.dist[i * f.rows + j] < 1e9;
}

/** Reused memory of the path search (one search at a time, never nested). */
const AS = { stamp: 0, size: 0, cost: null, seen: null, from: null, hk: new Int32Array(1 << 14), hv: new Int32Array(1 << 14) };
function astar(n) {
  if (AS.size < n) { AS.size = n; AS.cost = new Int32Array(n); AS.seen = new Int32Array(n); AS.from = new Int32Array(n); AS.stamp = 0; }
  return AS;
}
/** A way round the houses from (ax,ay) to (bx,by) for a body of path class `cls` (A* over the same blocked cells as the path fields, then pulled straight: only the corners stay). Returns the list of points to walk to, the last being the goal; null if there is no way or the goal lies outside the town grid.
 *  Used by the tactic modes: a defence place lies anywhere in the town, not on the way to the enemy end that cityWay follows. */
export function cityPath(b, cls, team, ax, ay, bx, by) {
  if (!b.city?.length) return null;
  const f = nav(b, team, cls), { cols, rows, blocked } = f, PAD = PADS[cls];
  const ci = (x) => Math.max(0, Math.min(cols - 1, Math.floor((x - f.X0) / f.cell))), cj = (y) => Math.max(0, Math.min(rows - 1, Math.floor(y / f.cell)));
  // the start may sit in a blocked cell (a man at a wall): the nearest free cell within 3
  const near = (i, j) => { if (!blocked[i * rows + j]) return [i, j]; for (let r = 1; r <= 3; r++) for (let di = -r; di <= r; di++) for (let dj = -r; dj <= r; dj++) { const ni = i + di, nj = j + dj; if (ni >= 0 && nj >= 0 && ni < cols && nj < rows && !blocked[ni * rows + nj]) return [ni, nj]; } return null; };
  const s = near(ci(ax), cj(ay)), g = near(ci(bx), cj(by));
  if (!s || !g) return null;
  const sid = s[0] * rows + s[1], gid = g[0] * rows + g[1], gi = g[0], gj = g[1];
  // typed arrays on reused memory (a stamp instead of a reset); the heap sifts exactly like the old array heap, so equal costs break the same way and the way found stays the same
  const nCells = cols * rows, S = astar(nCells), stamp = ++S.stamp, cost = S.cost, seen = S.seen, from = S.from;
  let hn = 0, hk = S.hk, hv = S.hv;
  const hf = (i, j) => { const dx = Math.abs(i - gi), dy = Math.abs(j - gj); return 10 * (dx + dy) - 6 * Math.min(dx, dy); };
  const push = (k, v) => {
    if (hn === hk.length) { const gk = new Int32Array(hn * 2), gv = new Int32Array(hn * 2); gk.set(hk); gv.set(hv); hk = S.hk = gk; hv = S.hv = gv; }
    let n = hn++;
    while (n) { const p = (n - 1) >> 1; if (hk[p] <= k) break; hk[n] = hk[p]; hv[n] = hv[p]; n = p; }
    hk[n] = k; hv[n] = v;
  };
  const pop = () => { // returns the id of the smallest key
    const top = hv[0], lk = hk[--hn], lv = hv[hn];
    if (hn) { let n = 0; for (;;) { const l = 2 * n + 1; if (l >= hn) break; const r = l + 1, m = r < hn && hk[r] < hk[l] ? r : l; if (hk[m] >= lk) break; hk[n] = hk[m]; hv[n] = hv[m]; n = m; } hk[n] = lk; hv[n] = lv; }
    return top;
  };
  const nar = f.near, tmap = cls && !nar ? (f.tight ??= new Uint8Array(nCells)) : null; // 0 unknown, 1 open, 2 narrow: a lane that is only just wide enough (cached per field)
  const T = Math.round(50 / f.cell); const tight = (i, j) => {
    const q = i * rows + j, c = tmap[q]; if (c) return c === 2;
    let r = false;
    for (let di = -T; di <= T && !r; di += T) for (let dj = -T; dj <= T; dj += T) { const ni = i + di, nj = j + dj; if ((di || dj) && ni >= 0 && nj >= 0 && ni < cols && nj < rows && blocked[ni * rows + nj]) { r = true; break; } }
    tmap[q] = r ? 2 : 1; return r;
  };
  seen[sid] = stamp; cost[sid] = 0; from[sid] = -1;
  push(hf(s[0], s[1]), sid);
  let found = false;
  for (let n = 0; hn && n < (b.sand ? 600000 : 80000); n++) {
    const id = pop();
    if (id === gid) { found = true; break; }
    const i = Math.floor(id / rows), j = id % rows, c = cost[id];
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      if (!di && !dj) continue;
      const ni = i + di, nj = j + dj;
      if (ni < 0 || nj < 0 || ni >= cols || nj >= rows || blocked[ni * rows + nj]) continue;
      if (di && dj && (blocked[i * rows + nj] || blocked[ni * rows + j])) continue;
      const nid = ni * rows + nj, nc = c + (di && dj ? 14 : 10) * (nar && nar[nid] ? DEAR : 1) + (tmap && tight(ni, nj) ? 40 : 0); // vehicles keep away from lanes that are only just wide enough
      if (nc < (seen[nid] === stamp ? cost[nid] : 1e9)) { seen[nid] = stamp; cost[nid] = nc; from[nid] = id; push(nc + hf(ni, nj), nid); }
    }
  }
  if (!found) return null;
  const cells = [];
  for (let id = gid; id !== -1; id = from[id]) cells.push([f.X0 + (Math.floor(id / rows) + 0.5) * f.cell, (id % rows + 0.5) * f.cell]);
  cells.reverse();
  const pts = [], pad = PAD - 2; // pulled straight: from the last corner to the farthest cell that is still in the open
  const sum = [0]; if (nar) for (const [x, y] of cells) sum.push(sum[sum.length - 1] + (nar[ci(x) * rows + cj(y)] ? 1 : 0)); // narrow cells of the way up to each of its cells: the straight line may not cross more
  let from0 = [ax, ay], k = 0;
  while (k < cells.length - 1) {
    let far = k + 1;
    for (let q = Math.min(cells.length - 1, k + 40); q > k + 1; q--) if (!cityBlocked(b.city, from0[0], from0[1], cells[q][0], cells[q][1], pad) && (!nar || narrowOn(f, 0, f.cell, from0[0], from0[1], cells[q][0], cells[q][1]) <= sum[q + 1] - sum[k + 1])) { far = q; break; }
    pts.push(cells[far]); from0 = cells[far]; k = far;
  }
  pts.push([bx, by]);
  return pts;
}

/** Where a walking unit of `team` heads for in the town: the next point of the shortest way round the houses, or null outside. */
export const cityWay = (b, u, cls = 0) => (b.city?.length ? wayOn(nav(b, u.team, cls), b, u, cls) : null);

/** The same to an area { id, x0, x1, y0, y1 } instead of the enemy end (strategy "conquer", conquer.js): one field per area, shared by all who go there. Null in it and outside the town. An area beyond the town: the way out on its side. */
export function cityWayTo(b, u, cls, to) {
  if (!b.city?.length) return null;
  const ends = nav(b, 0, cls);
  if (u.x < ends.X0 || u.x >= ends.X1) return null;
  if (to.x0 >= ends.X1) return wayOn(ends, b, u, cls);
  if (to.x1 < ends.X0) return wayOn(nav(b, 1, cls), b, u, cls);
  const n = navs.get(b), f = ((n.to ??= {})[to.id + "/" + cls] ??= field(b, 0, cls, n, to));
  const d = f.dist[Math.floor((u.x - f.X0) / f.cell) * f.rows + Math.min(f.rows - 1, Math.max(0, Math.floor(u.y / f.cell)))];
  return d === 0 ? null : wayOn(f, b, u, cls);
}

function wayOn(f, b, u, cls) {
  if (u.x < f.X0 || u.x >= f.X1) return null;
  let ci = Math.floor((u.x - f.X0) / f.cell), cj = Math.min(f.rows - 1, Math.max(0, Math.floor(u.y / f.cell)));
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
  // follow the way down for up to 7 cells and aim at the farthest point that can be walked straight (so the path is smooth, not a staircase of cells)
  // a vehicle that stands closer to a wall than the clearance of its field (PADS; the body only keeps `wall` from it, pushWalls) sits in a blocked cell: no neighbour is lower, the
  // way would be the cell itself and it stood there (the ambulance at a corner, docs/packages/vehicle-lookahead.md). It first goes to the best free cell within 4 cells.
  let pocket = false;
  if ((cls || b.sand) && f.blocked[ci * f.rows + cj]) { // (vehicles only: a man holds his place by a wall on purpose, the guards of the boss; on a map of the editor a man too, else the test below takes his blocked cell for "no way" and he stands for ever)
    let bi = -1, bj = -1, bs = Infinity;
    for (let r = 1; r <= 4 && bi < 0; r++) for (let di = -r; di <= r; di++) for (let dj = -r; dj <= r; dj++) {
      if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
      const ni = ci + di, nj = cj + dj;
      if (ni < 0 || nj < 0 || ni >= f.cols || nj >= f.rows || f.blocked[ni * f.rows + nj]) continue;
      const s = f.dist[ni * f.rows + nj] + Math.hypot(di, dj) * f.cell * 2;
      if (s < bs) { bs = s; bi = ni; bj = nj; }
    }
    if (bi >= 0) { ci = bi; cj = bj; pocket = true; }
  }
  if (b.sand && f.dist[ci * f.rows + cj] >= 1e9) return { x: u.x, y: u.y, inside: true, open: true }; // a map of the editor: no way through (water without a bridge), so it stays where it is
  const way = [[ci, cj]]; // the motorbike turns wide: it aims further ahead, else it circles a point 50 px away
  for (let n = 0, far = u.t === "bik" ? 18 : 7; n < far; n++) { const p = way[way.length - 1], q = step(p[0], p[1]); if (q[0] === p[0] && q[1] === p[1]) break; way.push(q); }
  let pick = way.length > 1 && !pocket ? 1 : 0;
  for (let n = way.length - 1; n > 1 && !pocket; n--) {
    const px = f.X0 + (way[n][0] + 0.5) * f.cell, py = (way[n][1] + 0.5) * f.cell;
    if (!cityBlocked(b.city, u.x, u.y, px, py, PADS[cls] - 2) && asRoomy(f, 0, f.cell, u.x, u.y, way, n, px, py)) { pick = n; break; }
  }
  const [wi, wj] = way[pick];
  const inside = u.x > f.X0 + 80 && u.x < f.X1 - 80;
  if (inside) u.cwt = b.tick; // (the lane look-ahead of a vehicle, `houseAhead` in sim.js, leaves the walls to the path field in the tick it was asked)
  if (!b.sand) return { x: f.X0 + (wi + 0.5) * f.cell, y: (wj + 0.5) * f.cell, inside };
  const t = cityBox(b.city); // open: the path field covers this place, but it is no town (water): marching speed, nobody stops at corners
  return { x: f.X0 + (wi + 0.5) * f.cell, y: (wj + 0.5) * f.cell, inside, open: !(u.x > t.x0 - 40 && u.x < t.x1 + 40) };
}

/** Which free cells hang together (maps of the editor only): a number per cell, so that a place beyond water without a bridge is known at once instead of searching the whole map. */
function parts(f) {
  if (f.part) return f.part;
  const { cols, rows, blocked } = f, part = (f.part = new Int32Array(cols * rows)), st = []; let n = 0;
  for (let q = 0; q < part.length; q++) {
    if (part[q] || blocked[q]) continue;
    part[q] = ++n; st.push(q);
    while (st.length) { const id = st.pop(), j = id % rows; for (const o of [j ? id - 1 : -1, j < rows - 1 ? id + 1 : -1, id - rows, id + rows]) if (o >= 0 && o < part.length && !part[o] && !blocked[o]) { part[o] = n; st.push(o); } }
  }
  return part;
}
/** A fight on a map of the editor: the next point of the way round water and walls to (x, y), wherever that lies. The way is kept for half a second. { hold: true }: there is none, the unit waits. */
export function cityTo(b, u, cls, x, y) {
  const ver = b.cityVer || 0; let p = u.mw;
  if (!p || p.ver !== ver || b.tick >= p.t || Math.hypot(p.x - x, p.y - y) > 150) {
    const f = nav(b, u.team, cls), part = parts(f), at = (ax, ay) => { const i = Math.floor((ax - f.X0) / f.cell), j = Math.floor(ay / f.cell); for (let r = 0; r <= 6; r++) for (let di = -r; di <= r; di++) for (let dj = -r; dj <= r; dj++) { const ni = Math.max(0, Math.min(f.cols - 1, i + di)), nj = Math.max(0, Math.min(f.rows - 1, j + dj)), v = part[ni * f.rows + nj]; if (v) return v; } return 0; };
    p = u.mw = { t: b.tick + 30 + (u.id % 15), ver, x, y, i: 0, pts: at(u.x, u.y) === at(x, y) ? cityPath(b, cls, u.team, u.x, u.y, x, y) : null };
  }
  if (!p.pts) return { x: u.x, y: u.y, hold: true };
  while (p.i < p.pts.length - 1 && Math.hypot(p.pts[p.i][0] - u.x, p.pts[p.i][1] - u.y) < 26) p.i++;
  return { x: p.pts[p.i][0], y: p.pts[p.i][1] };
}

// every man in the town runs on, stops for a moment at a house corner to look round and clear it, and runs on: at irregular intervals (2.5 to 9.5 s)
// and for different lengths (0.7 to 3 s, now and then 4 s), each in his own rhythm, so the groups mix up on their way through
const hash = (a, c) => { let h = (Math.imul(a + 1, 73856093) ^ Math.imul(c + 7, 19349663)) >>> 0; h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
/** The houses a place can be nearer to than 320 (NEAR), from the lookup grid: the same answer as the loop over all of them (V846: Citadel has 1110 entries, every man asked all of them). */
const housesBy = (city, u) => { if (!city.length) return NONE; const ix = indexOf(city), i = Math.floor((u.x - ix.x0) / IC), j = Math.floor((u.y - ix.y0) / IC); return i < 0 || j < 0 || i >= ix.cols || j >= ix.rows ? NONE : ix.push[i * ix.rows + j]; }, NONE = [];
const nearCorner = (city, u, d) => { for (const k of housesBy(city, u)) { const c = city[k]; if (c.dead || c.low || Math.abs(u.x - c.x) > c.hw + d + 8 || Math.abs(u.y - c.y) > c.hh + d + 8) continue; for (const [x, y] of corners(c)) if (Math.hypot(u.x - x, u.y - y) < d) return true; } return false; };
/** A map of the editor: its town is the whole strip between the first and the last house, with dunes and meadows in it. Out there nobody stops to look round (Bene 01.01.2027:
 *  it looked as if small bumps of the ground held the men up), only with a house this near (5 m, chosen by the AI). */
const LOOK_NEAR = 170;
const nearHouse = (city, u, d) => { for (const k of housesBy(city, u)) { const c = city[k]; if (!c.dead && !c.low && Math.abs(u.x - c.x) < c.hw + d && Math.abs(u.y - c.y) < c.hh + d) return true; } return false; };
/** While the man looks round (u.pz = { until, t0, dur, a0, keys, snap, creep }, sim.js `lookRound` turns his body through the glances) he creeps on at 3 to 12 % of
 *  the pace (the Hoodlum 10 to 30 %), never quite still, else CITY_PACE. Squad rhythm: men with the same id>>2 share a cycle of 5.5 s (Hoodlum 3.8 s) and the even and odd
 *  half stop one after the other, so one half moves while the other covers (bounding overwatch); not every man stops in every cycle, and where in the window and for
 *  how long is his own. The Hoodlum is twitchier: more, wider, snappier glances in a shorter stop. */
export function cityPace(b, u) {
  const t = b.tick, hz = u.w === "uzi", z = (u.pz ??= { until: -1, cyc: -1, n: 1, a0: 0, t0: 0, dur: 1, keys: [], snap: 0.4, creep: 0.05 });
  if (t < z.until) return z.creep;
  const sq = u.id >> 2, C = (hz ? 230 : 330) + Math.floor(hash(sq, 9) * (hz ? 120 : 200)), off = Math.floor(hash(sq, 3) * C), cyc = Math.floor((t + off) / C), ph = t + off - cyc * C;
  const a = ph - ((u.id & 1) * C / 2 + Math.floor(hash(u.id, cyc) * C * 0.12));
  if (cyc !== z.cyc && a >= 0 && a < C * 0.45 && (a > C * 0.2 || nearCorner(b.city, u, 46))) { // my slot: at the next corner, or late in the window anywhere
    z.cyc = cyc;
    if ((b.mapId || b.sand) && !nearHouse(b.city, u, LOOK_NEAR)) return CITY_PACE;
    if (hash(u.id, cyc + 1000) < (hz ? 0.15 : 0.35)) return CITY_PACE; // not every man stops every time
    const r = hash(u.id, z.n++), glances = hz ? 3 + Math.floor(r * 3) : 2 + Math.floor(r * 2), side = hash(u.id, z.n++) < 0.5 ? -1 : 1;
    z.keys = []; for (let i = 0; i < glances; i++) z.keys.push((i % 2 ? -side : side) * ((hz ? 0.65 : 0.5) + hash(u.id, z.n++) * (hz ? 0.8 : 0.6)));
    z.dur = (hz ? 40 : 55) + Math.floor(hash(u.id, z.n++) * (hz ? 60 : 100)) + glances * 8; z.until = t + z.dur; z.t0 = t; z.a0 = u.a ?? 0; z.snap = hz ? 0.2 : 0.38;
    z.creep = hz ? 0.1 + hash(u.id, z.n++) * 0.2 : 0.03 + hash(u.id, z.n++) * 0.09;
    return z.creep;
  }
  return CITY_PACE;
}

// ---- the way to a house (docs/packages/pathfinding-targeting.md, P1b): the fields above lead to the enemy end, so a house beside or behind a unit could not be reached
// round the walls (the unit followed the field away from it and stood or ran in circles). One field per house and class, found when first asked for and again whenever a
// house falls, only for a window round the house (the unit sees no further than range + 400), in cells of 20 (deterministic Dijkstra over the free cells).
const HCELL = 20, HSPAN = 1900, HINF = 65000;
const hfields = new WeakMap();
function houseField(b, k, cls, wide = -1) {
  let m = hfields.get(b); const ver = b.cityVer || 0;
  if (m && m.ver !== ver) { m = houseMended(b, m, ver); if (m) hfields.set(b, m); }
  if (!m) { m = { ver, f: new Map(), was: deadOf(b.city) }; hfields.set(b, m); }
  const key = k * 4 + cls + (wide >= 0 ? 1e6 * (1 + wide) : 0); // `wide` = the team of a long drive (the boss's SUV): the field covers the whole field and the enemy half costs double
  if (m.f.has(key)) return m.f.get(key);
  const PAD = PADS[cls], bb = b.hz.bb[k], span = wide >= 0 ? 12000 : HSPAN;
  const X0 = Math.max(0, Math.floor((bb[0] - span) / HCELL) * HCELL), X1 = Math.ceil((bb[1] + span) / HCELL) * HCELL;
  const Y0 = Math.max(0, Math.floor((bb[2] - span) / HCELL) * HCELL), Y1 = Math.min(Math.ceil(b.ch / HCELL) * HCELL, Math.ceil((bb[3] + span) / HCELL) * HCELL);
  const cols = (X1 - X0) / HCELL, rows = (Y1 - Y0) / HCELL;
  const blocked = new Uint8Array(cols * rows);
  for (const c of b.city) {
    if (c.dead || (c.steep && cls === 0) || c.x + c.hw + PAD < X0 || c.x - c.hw - PAD > X1 || c.y + c.hh + PAD < Y0 || c.y - c.hh - PAD > Y1) continue;
    const i0 = Math.max(0, Math.floor((c.x - c.hw - PAD - X0) / HCELL)), i1 = Math.min(cols - 1, Math.floor((c.x + c.hw + PAD - X0) / HCELL));
    const j0 = Math.max(0, Math.floor((c.y - c.hh - PAD - Y0) / HCELL)), j1 = Math.min(rows - 1, Math.floor((c.y + c.hh + PAD - Y0) / HCELL));
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const x = X0 + (i + 0.5) * HCELL, y = Y0 + (j + 0.5) * HCELL;
      if (inside(c, x, y, PAD)) blocked[i * rows + j] = 1;
    }
  }
  const near = narrowCells(b, cls, X0, Y0, cols, rows, HCELL), RING = near ? 28 * DEAR + 1 : 29;
  const dist = new Uint16Array(cols * rows).fill(HINF), bk = Array.from({ length: RING }, () => []); // Dial's bucket queue (steps of 10, 14, 20, 28: 29 rotating buckets, more with narrow cells), the same distances as with a heap
  let pending = 0;
  const push = (d, i) => { bk[d % RING].push(i); pending++; };

  let sources = 0;
  for (const idx of b.hz.mem[k]) { // the free cells right round the buildings of the complex are the goal
    const c = b.city[idx], reach = PAD + HCELL * 1.5;
    const i0 = Math.max(0, Math.floor((c.x - c.hw - reach - X0) / HCELL)), i1 = Math.min(cols - 1, Math.floor((c.x + c.hw + reach - X0) / HCELL));
    const j0 = Math.max(0, Math.floor((c.y - c.hh - reach - Y0) / HCELL)), j1 = Math.min(rows - 1, Math.floor((c.y + c.hh + reach - Y0) / HCELL));
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      if (blocked[i * rows + j] || dist[i * rows + j] === 0) continue;
      const x = X0 + (i + 0.5) * HCELL, y = Y0 + (j + 0.5) * HCELL;
      if (Math.hypot(...gaps(c, x, y)) <= reach) { dist[i * rows + j] = 0; push(0, i * rows + j); sources++; }
    }
  }
  for (let d = 0; pending; d++) {
    const q = bk[d % RING];
    while (q.length) {
    const id = q.pop(); pending--;
    if (dist[id] !== d) continue;
    const ci = (id / rows) | 0, cj = id - ci * rows;
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
      if (!di && !dj) continue;
      const ni = ci + di, nj = cj + dj;
      if (ni < 0 || nj < 0 || ni >= cols || nj >= rows || blocked[ni * rows + nj]) continue;
      if (di && dj && (blocked[ci * rows + nj] || blocked[ni * rows + cj])) continue;
      const foe = wide >= 0 && (wide === 0 ? X0 + (ni + 0.5) * HCELL > b.w / 2 : X0 + (ni + 0.5) * HCELL < b.w / 2); // the half of the enemy: dearer, so the drive keeps to the own half where it can
      const nid = ni * rows + nj, nd = d + (di && dj ? 14 : 10) * (foe ? 2 : 1) * (near && near[nid] ? DEAR : 1);
      if (nd < HINF && nd < dist[nid]) { dist[nid] = nd; push(nd, nid); }
    }
    }
  }
  const f = sources ? { X0, X1, Y0, Y1, cols, rows, dist, blocked, near } : null;
  m.f.set(key, f);
  return f;
}
/** The next point of the shortest way round the houses to the house k (its zone), or null when the unit is outside the window, already at the house, or no way exists. */
export function cityHouseWay(b, u, cls, k, far = false) {
  if (!b.city?.length || !b.hz?.bb?.[k]) return null;
  const f = houseField(b, k, cls, far ? u.team : -1);
  if (!f || u.x < f.X0 || u.x >= f.X1 || u.y < f.Y0 || u.y >= f.Y1) return null;
  const ci = Math.floor((u.x - f.X0) / HCELL), cj = Math.floor((u.y - f.Y0) / HCELL);
  if (f.dist[ci * f.rows + cj] === 0) return null;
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
  const way = [[ci, cj]];
  for (let n = 0; n < 5; n++) { const p = way[way.length - 1], q = step(p[0], p[1]); if (q[0] === p[0] && q[1] === p[1]) break; way.push(q); }
  if (way.length < 2) return null;
  let pick = 1;
  for (let n = way.length - 1; n > 1; n--) {
    const px = f.X0 + (way[n][0] + 0.5) * HCELL, py = f.Y0 + (way[n][1] + 0.5) * HCELL;
    if (!cityBlocked(b.city, u.x, u.y, px, py, PADS[cls] - 2) && asRoomy(f, f.Y0, HCELL, u.x, u.y, way, n, px, py)) { pick = n; break; }
  }
  return { x: f.X0 + (way[pick][0] + 0.5) * HCELL, y: f.Y0 + (way[pick][1] + 0.5) * HCELL };
}
