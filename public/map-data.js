// map-data.js - the maps of the map editor: format, limits, water and bridges, and a fight on such a map (docs/features/map-editor.md). Pure rules, no DOM and no three.
// A map: { v, name, w, h, layers: { water: { key: kind }, bridge, road }, items: [{ a, x, y, r, s, fl?, fac?, team?, zone? (take-area.js), boon? (a line of boons.js PICKS or 'none'; without it the usual one of the building) }], roads?: [{ k, n, p: [[x, y], …] }] (curved roads), units: [{ k, team, x, y }], ground?: painted materials, picture only (map-ground.js), height?: hills and valleys (map-height.js), bases?: [{ y, w }, { y, w }] (base-place.js), sides: [{ fac, res }, …] }
// key of a cell of 100 x 100: column * 1000 + row, so that a map keeps its cells when its size changes.
import { ASSETS, LAYERS, LAYER_NOT, FACS, footOf } from './map-assets.js';
import { cleanGround } from './map-ground.js';
import { cleanHeight } from './map-height.js';
import { CELL, keyOf, cellOf, wet, mapCity, coarse, turnBox, partsOf, houseOf, waterRects, shapes, pickable } from './map-town.js';
import { PICKS, NO_BOON } from './boons.js';
import { cleanZone } from './take-area.js';
import { cleanBases } from './base-place.js';
import { RT, createRt, rtApply, spawnOf } from './rt.js';
import { REK, WIKI_CARDS } from './rt-cards.js';
import { makeHouses } from './houses.js';
import { simUnit, statsFor, UNITS } from './sim.js';
import { duelCards, duelNodes, toggleResearch, priceOf } from './duel-sim.js';
import { ALT_RES } from './squad.js';
import { overlap, tilted } from './tilt.js';
import { roadPath } from './road-line.js';

export { CELL, keyOf, cellOf, wet, mapCity, turnBox, partsOf, houseOf, waterRects };
export const MAP_V = 1;
/** Height of the water surface in the picture (field units). The editor digs a bed and fills it; a match has its own closed ground at height 0, so there the water lies just above it (below the decks of the bridges). */
export const waterLevel = (inMatch) => (inMatch ? 0.15 : -15);
/** Smallest, largest and starting size, and how much one map may hold (chosen by the AI; large enough for the copy of Vostokgorod, a town that large is searched in cells of 20: map-town.js coarse). */
export const LIM = { w: [1000, 32000, 6000], h: [1000, 24000, 4000], items: 4000, units: 300, roads: 200, points: 60, knots: 12 };

export const cellAt = (x, y) => keyOf(Math.floor(x / CELL), Math.floor(y / CELL));
const num = (v, lo, hi, d) => (Number.isFinite(+v) && v !== null && v !== '' ? Math.max(lo, Math.min(hi, +v)) : d);
export const sizeOf = (v, [lo, hi, d]) => Math.round(num(v, lo, hi, d) / CELL) * CELL;
export const newMap = (w = LIM.w[2], h = LIM.h[2]) => ({ v: MAP_V, name: '', w, h, layers: Object.fromEntries(Object.keys(LAYERS).map((l) => [l, {}])), items: [], units: [], sides: [{ fac: 'aegis', res: {} }, { fac: 'krasny', res: {} }] });
/** Older versions of the format become the present one here, one step per version (empty so far). */
const STEPS = {};
/** Anything (old storage, a file) -> a map the editor and the rules can use. Unknown assets, cells outside and too many things fall away. */
export function cleanMap(m) {
  const d = newMap();
  if (!m || typeof m !== 'object') return d;
  for (let v = +m.v || 1; v < MAP_V && STEPS[v]; v++) m = STEPS[v](m);
  const w = sizeOf(m.w, LIM.w), h = sizeOf(m.h, LIM.h), out = { ...d, name: String(m.name ?? '').slice(0, 40), w, h };
  for (const l of Object.keys(LAYERS)) for (const [key, kind] of Object.entries(m.layers?.[l] ?? {})) { const [c, r] = cellOf(+key); if (LAYERS[l][kind] && Number.isInteger(+key) && c >= 0 && r >= 0 && c < w / CELL && r < h / CELL) out.layers[l][+key] = kind; }
  for (const k of Object.keys(out.layers.bridge)) if (!(k in out.layers.water)) delete out.layers.bridge[k]; // a bridge stands in water
  for (const i of Array.isArray(m.items) ? m.items : []) {
    const a = ASSETS[i?.a]; if (!a || !Number.isFinite(i.x) || !Number.isFinite(i.y) || i.x < 0 || i.y < 0 || i.x > w || i.y > h || out.items.length >= LIM.items) continue;
    const o = { a: a.id, x: Math.round(i.x), y: Math.round(i.y), r: ((Math.round(num(i.r, -1e6, 1e6, 0)) % 360) + 360) % 360, s: Math.floor(num(i.s, 0, 1e9, 0)) };
    if (a.floors) o.fl = Math.round(num(i.fl, a.minFl ?? 1, a.floors, a.fl ?? 1));
    if (a.fac) { o.fac = FACS.includes(i.fac) ? i.fac : 'aegis'; o.team = i.team === 1 ? 1 : 0; }
    if (a.one && out.items.some((q) => q.a === a.id)) continue; // only one of these a map (the great radio tower)
    if (shapes(a)) { const z = cleanZone(i.zone); if (z) o.zone = z; } // the area in which it is taken, when the map shapes it (take-area.js)
    if (pickable(a) && (i.boon === NO_BOON || PICKS.includes(i.boon))) o.boon = i.boon;
    out.items.push(o);
  }
  for (const u of Array.isArray(m.units) ? m.units : []) if (UNIT_KEYS.has(u?.k) && Number.isFinite(u.x) && Number.isFinite(u.y) && u.x >= 0 && u.y >= 0 && u.x <= w && u.y <= h && out.units.length < LIM.units) out.units.push({ k: u.k, team: u.team === 1 ? 1 : 0, x: Math.round(u.x), y: Math.round(u.y) });
  const roads = cleanRoads(m.roads, w, h); if (roads.length) out.roads = roads;
  const ground = cleanGround(m.ground, w, h); if (ground) out.ground = ground;
  const height = cleanHeight(m.height, w, h); if (height) out.height = height; // hills and valleys (map-height.js)
  const bases = cleanBases(m.bases, h); if (bases) out.bases = bases; // where the bases stand and how wide they spawn
  out.sides = [0, 1].map((t) => { const s = m.sides?.[t] ?? {}, fac = s.fac === null || FACS.includes(s.fac) ? s.fac : d.sides[t].fac; let res = {}; for (const n of duelNodes(fac)) if (s.res?.[n.k] && !res[n.k]) res = toggleResearch(res, n.k, fac); return { fac, res }; });
  return out;
}
/** Curved roads (Bene 31.12.2026): { k: kind of road, n: lanes, p: [[x, y], …] } - a smooth line through these points. Looks only, no rule reads them. */
function cleanRoads(list, w, h) {
  const out = [];
  for (const q of Array.isArray(list) ? list : []) {
    if (out.length >= LIM.roads || !LAYERS.road[q?.k]) continue;
    const p = [];
    for (const pt of Array.isArray(q.p) ? q.p : []) { if (p.length >= LIM.points || !Number.isFinite(pt?.[0]) || !Number.isFinite(pt?.[1])) continue; const x = Math.round(Math.max(0, Math.min(w, pt[0]))), y = Math.round(Math.max(0, Math.min(h, pt[1]))), l = p[p.length - 1]; if (!l || Math.hypot(x - l[0], y - l[1]) >= 10) p.push([x, y]); }
    if (p.length < 2) continue;
    const road = { k: q.k, n: Math.round(num(q.n, 1, 5, 1)), p }, c = [];
    for (const pt of Array.isArray(q.c) ? q.c : []) if (c.length < LIM.knots && Number.isFinite(pt?.[0]) && Number.isFinite(pt?.[1])) c.push([Math.round(Math.max(0, Math.min(w, pt[0]))), Math.round(Math.max(0, Math.min(h, pt[1])))]);
    if (c.length > 1) { road.c = c; road.h = [...new Set(Array.isArray(q.h) ? q.h : [])].filter((i) => Number.isInteger(i) && i > 0 && i < c.length - 1).sort((a, b) => a - b); } // the knots of the editor (road-knots.js)
    out.push(road);
  }
  return out;
}
export { roadPath };
/** How far the point is from the middle line of a curved road. */
export function roadGap(q, x, y) {
  const line = roadPath(q.p, 50); let best = Infinity;
  for (let i = 0; i + 1 < line.length; i++) {
    const [ax, ay] = line[i], dx = line[i + 1][0] - ax, dy = line[i + 1][1] - ay, l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l)) : 0;
    best = Math.min(best, Math.hypot(x - ax - dx * t, y - ay - dy * t));
  }
  return best;
}
/** The curved road under this point, or -1; `reach`: how far beside its edge it still counts. The last one lies on top. */
export function roadAt(map, x, y, reach = 0) {
  const list = map.roads ?? [];
  for (let i = list.length - 1; i >= 0; i--) if (roadGap(list[i], x, y) <= roadWidth(list[i].n) / 2 + reach) return i;
  return -1;
}
/** Where the editor lets a new road hold on (Bene 31.12.2026): the ends of roads, with the direction they point in, and their middle lines. skip: the curved road being shaped.
 *  -> { ends: [{ x, y, dx, dy }], lines: [{ h: half width, p: [[x, y], …] }] } */
export function roadAnchors(map, skip = -1) {
  const ends = [], lines = [];
  const end = (p, from) => { const l = Math.hypot(p[0] - from[0], p[1] - from[1]) || 1; ends.push({ x: Math.round(p[0]), y: Math.round(p[1]), dx: (p[0] - from[0]) / l, dy: (p[1] - from[1]) / l }); };
  (map.roads ?? []).forEach((q, i) => {
    if (i === skip) return;
    const p = roadPath(q.p, 25);
    end(p[0], p[1]); end(p[p.length - 1], p[p.length - 2]); lines.push({ h: roadWidth(q.n) / 2, p });
  });
  const tracks = dirtTracks(map);
  for (const q of roadRuns(map, new Set(tracks.map((t) => keyOf(t.c, t.r))))) {
    const a = q.v ? [q.x, q.y - q.len / 2] : [q.x - q.len / 2, q.y], b = q.v ? [q.x, q.y + q.len / 2] : [q.x + q.len / 2, q.y];
    end(a, b); end(b, a); lines.push({ h: roadWidth(q.n) / 2, p: [a, b] });
  }
  for (const t of tracks) { // a dirt track is drawn cell by cell: from the middle of a cell to the sides it leads out of
    const mid = [(t.c + 0.5) * CELL, (t.r + 0.5) * CELL], sides = t.arms.map((d) => [mid[0] + [1, 0, -1, 0][d] * (CELL / 2), mid[1] + [0, 1, 0, -1][d] * (CELL / 2)]);
    for (const s of sides) lines.push({ h: CELL / 2 - 9, p: [mid, s] });
    if (sides.length === 1) end([2 * mid[0] - sides[0][0], 2 * mid[1] - sides[0][1]], mid);
  }
  return { ends, lines };
}
/** The point to hold on to near (x, y): an end within `reach`, else the nearest point of a middle line the pointer is on. -> { x, y, dx, dy, end } (dx, dy: outwards, only at an end) or null. */
export function anchorAt(anchors, x, y, reach) {
  let best = null, bd = reach;
  for (const a of anchors.ends) { const d = Math.hypot(a.x - x, a.y - y); if (d <= bd) { bd = d; best = { ...a, end: true }; } }
  if (best) return best;
  let near = Infinity;
  for (const l of anchors.lines) for (let i = 0; i + 1 < l.p.length; i++) {
    const [ax, ay] = l.p[i], dx = l.p[i + 1][0] - ax, dy = l.p[i + 1][1] - ay, s = dx * dx + dy * dy, t = s ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / s)) : 0;
    const px = ax + dx * t, py = ay + dy * t, d = Math.hypot(x - px, y - py);
    if (d <= Math.max(l.h, reach / 2) && d < near) { near = d; best = { x: Math.round(px), y: Math.round(py), dx: 0, dy: 0, end: false }; }
  }
  return best;
}
/** Where paved roads meet (Bene 31.12.2026): the picture puts a crossing there, with zebra stripes, stop lines and traffic lights. Looks only, no rule reads it.
 *  -> [{ x, y, kind, surface: the outline of the open surface [[x, y], …], arms: [{ h: half width, mouth: where the arm leaves the surface, along its line, line: [[x, y], …] outwards }] }]
 *  with two more lists on it: bends (two roads that end at each other at an angle: the same surface, no markings) and cuts ([{ q: curved road | m: run of painted cells,
 *  from, to }], lengths along the line): there the road itself is not drawn, the surface takes its place, so that no edge line or road end reaches into it. */
export function junctions(map) {
  const PAVED = { aegis: 1, krasny: 1, cartel: 1 }, lines = [];
  const add = (kind, h, p, src) => { const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]); lines.push({ kind, h, p, src, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }); };
  (map.roads ?? []).forEach((q, i) => { if (PAVED[q.k]) add(q.k, roadWidth(q.n) / 2, roadPath(q.p), { q: i }); });
  roadRuns(map, new Set(dirtTracks(map).map((t) => keyOf(t.c, t.r)))).forEach((q, i) => { if (PAVED[q.kind]) { const a = q.len / 2; add(q.kind, roadWidth(q.n) / 2, q.v ? [[q.x, q.y - a], [q.x, q.y + a]] : [[q.x - a, q.y], [q.x + a, q.y]], { m: i }); } });
  // the point of a line nearest to (x, y): distance, segment, place and the length of the line up to there
  const nearest = (p, x, y) => {
    let at = 0, best = null;
    for (let s = 0; s + 1 < p.length; s++) {
      const [ax, ay] = p[s], dx = p[s + 1][0] - ax, dy = p[s + 1][1] - ay, l = Math.hypot(dx, dy), f = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (l * l))) : 0, d = Math.hypot(x - ax - dx * f, y - ay - dy * f);
      if (!best || d < best.d) best = { d, s, p: [ax + dx * f, ay + dy * f], at: at + l * f };
      at += l;
    }
    return best;
  };
  const found = [], meet = (x, y, i, j) => {
    const near = found.find((c) => Math.hypot(c.x - x, c.y - y) < Math.max(lines[i].h, lines[j].h) * 2 + 60);
    if (near) { near.ids.add(i).add(j); near.x = (near.x * near.n + x) / (near.n + 1); near.y = (near.y * near.n + y) / (near.n + 1); near.n++; }
    else found.push({ x, y, n: 1, ids: new Set([i, j]) });
  };
  // where do two lines cross? Each end reaches a little further, so that a road that stops on another one meets it.
  // The segments lie in bundles of eight with a box round each, so that only roads that are close are compared (this runs while the editor erases)
  const bundles = (p) => { const out = []; for (let i = 0; i + 1 < p.length; i += 8) { const q = p.slice(i, i + 9), xs = q.map((v) => v[0]), ys = q.map((v) => v[1]); out.push({ q, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }); } return out; };
  const apart = (a, b) => a[0] > b[2] || b[0] > a[2] || a[1] > b[3] || b[1] > a[3];
  const longer = (p, by) => { const end = (a, b) => { const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1; return [a[0] + ((a[0] - b[0]) / l) * by, a[1] + ((a[1] - b[1]) / l) * by]; }; return [end(p[0], p[1]), ...p.slice(1, -1), end(p[p.length - 1], p[p.length - 2])]; };
  for (let i = 0; i < lines.length; i++) for (let j = i + 1; j < lines.length; j++) {
    const A = lines[i], B = lines[j], pad = A.h + B.h + 60;
    if (A.box[0] > B.box[2] + pad || B.box[0] > A.box[2] + pad || A.box[1] > B.box[3] + pad || B.box[1] > A.box[3] + pad) continue;
    const b = bundles(longer(B.p, A.h + 30));
    for (const u of bundles(longer(A.p, B.h + 30))) for (const v of b) if (!apart(u.box, v.box)) for (let s = 0; s + 1 < u.q.length; s++) for (let t = 0; t + 1 < v.q.length; t++) {
      const a = u.q, b = v.q, ux = a[s + 1][0] - a[s][0], uy = a[s + 1][1] - a[s][1], vx = b[t + 1][0] - b[t][0], vy = b[t + 1][1] - b[t][1], cross = ux * vy - uy * vx;
      if (Math.abs(cross) < 0.42 * Math.hypot(ux, uy) * Math.hypot(vx, vy)) continue; // (nearly) side by side: no crossing
      const wx = b[t][0] - a[s][0], wy = b[t][1] - a[s][1], f = (wx * vy - wy * vx) / cross, g = (wx * uy - wy * ux) / cross;
      if (f < 0 || f > 1 || g < 0 || g > 1) continue;
      meet(a[s][0] + ux * f, a[s][1] + uy * f, i, j);
    }
    // a road that ends on the other one at a flat angle never crosses its middle line that steeply
    for (const [E, O, e, o] of [[A, B, i, j], [B, A, j, i]]) for (const [x, y] of [E.p[0], E.p[E.p.length - 1]]) { const n = nearest(O.p, x, y); if (n.d <= O.h) meet(n.p[0], n.p[1], e, o); }
  }
  const out = [], bends = [], cuts = [];
  for (const c of found) {
    if (keyOf(Math.floor(c.x / CELL), Math.floor(c.y / CELL)) in map.layers.water) continue;
    const ids = [...c.ids], wide = Math.max(...ids.map((i) => lines[i].h)), ways = []; // the two directions of every line from here
    for (const i of ids) {
      const L = lines[i], best = nearest(L.p, c.x, c.y);
      if (best.d > L.h + wide + 60) continue;
      const reach = Math.max(...ids.filter((k) => k !== i).map((k) => lines[k].h)) + 150;
      for (const fwd of [true, false]) {
        const line = fwd ? [best.p, ...L.p.slice(best.s + 1)] : [best.p, ...L.p.slice(0, best.s + 1).reverse()];
        let len = 0; for (let s = 1; s < line.length; s++) len += Math.hypot(line[s][0] - line[s - 1][0], line[s][1] - line[s - 1][1]);
        let near = line.length; for (let s = 1, l = 0; s < line.length; s++) { l += Math.hypot(line[s][0] - line[s - 1][0], line[s][1] - line[s - 1][1]); if (l > 900) { near = s + 1; break; } }
        const w = { i, fwd, at: best.at, len, line, near: line.slice(0, near), arm: false }; // near: as far as a mouth can reach
        if (len >= reach) { const to = alongLine(line, reach), dx = to.x - best.p[0], dy = to.y - best.p[1], l = Math.hypot(dx, dy) || 1; Object.assign(w, { arm: true, dx: dx / l, dy: dy / l, h: L.h, kind: L.kind }); }
        ways.push(w);
      }
    }
    // two directions are one road only if they stay on top of each other; a flat fork is two arms, with the crossing where they have come apart
    const together = (o, a) => { if (o.dx * a.dx + o.dy * a.dy <= 0.906) return false; const p = alongLine(a.line, Math.min(a.len, o.len, 700)); return nearest(o.near, p.x, p.y).d < o.h; };
    const kept = []; for (const a of ways.filter((w) => w.arm).sort((a, b) => b.h - a.h || b.len - a.len)) { const same = kept.find((o) => together(o, a)); if (same) a.as = same; else kept.push(a); }
    // two roads that end here at an angle: a joint without markings
    const bend = kept.length === 2 && kept[0].i !== kept[1].i && kept[0].dx * kept[1].dx + kept[0].dy * kept[1].dy > -0.985 && kept.every((a) => ways.some((w) => w.i === a.i && !w.arm && w.len < wide + 60));
    if (kept.length < 3 && !bend) continue; // a road that goes on is no crossing
    for (const a of kept) { // the arm begins where its edges are clear of every other road, however flat the angle
      let t = 0;
      for (const b of kept) {
        if (b === a || a.dx * b.dx + a.dy * b.dy < -0.906) continue;
        const end = Math.min(a.len, 700); let s = 0;
        for (; s < end; s += 6) { const p = alongLine(a.line, s), nx = -p.dy * a.h * 0.98, ny = p.dx * a.h * 0.98; if (Math.min(nearest(b.near, p.x + nx, p.y + ny).d, nearest(b.near, p.x - nx, p.y - ny).d) >= b.h - 1) break; }
        t = Math.max(t, s);
      }
      a.mouth = Math.min(a.len, t + 36); // 36: the round kerb of the corner
    }
    kept.sort((a, b) => Math.atan2(a.dy, a.dx) - Math.atan2(b.dy, b.dx));
    // the outline: across the mouth of every arm, then round the corner to the next one
    const ends = kept.map((a) => { const p = alongLine(a.line, a.mouth), nx = -p.dy * a.h, ny = p.dx * a.h; return [[p.x - nx, p.y - ny], [p.x + nx, p.y + ny]]; }), surface = [];
    kept.forEach((a, i) => {
      const k = (i + 1) % kept.length, b = kept[k], P = ends[i][1], R = ends[k][0], turn = (Math.atan2(b.dy, b.dx) - Math.atan2(a.dy, a.dx) + Math.PI * 2) % (Math.PI * 2);
      surface.push(ends[i][0], P);
      if (turn > 2.96 && !bend) return; // the straight side of a T
      const cross = a.dx * b.dy - a.dy * b.dx; if (Math.abs(cross) < 0.2) return;
      const ax = c.x - a.dy * a.h, ay = c.y + a.dx * a.h, bx = c.x + b.dy * b.h, by = c.y - b.dx * b.h, s = ((bx - ax) * b.dy - (by - ay) * b.dx) / cross;
      let C = [ax + a.dx * s, ay + a.dy * s]; const far = Math.hypot(C[0] - c.x, C[1] - c.y), most = turn > Math.PI ? wide * 2.5 : Math.max(a.mouth, b.mouth);
      if (far > most) C = [c.x + ((C[0] - c.x) * most) / far, c.y + ((C[1] - c.y) * most) / far];
      for (let f = 1; f < 6; f++) { const u = f / 6, v = 1 - u; surface.push([v * v * P[0] + 2 * u * v * C[0] + u * u * R[0], v * v * P[1] + 2 * u * v * C[1] + u * u * R[1]]); }
    });
    (bend ? bends : out).push({ x: c.x, y: c.y, kind: kept.reduce((m, a) => (a.h > m.h ? a : m)).kind, surface, arms: kept.map((a) => ({ h: a.h, mouth: a.mouth, len: a.len, line: a.line })) });
    // what the surface takes over: each line from here to the mouth of its arm; a short overshoot goes altogether
    for (const i of new Set(ways.map((w) => w.i))) {
      const [f, b] = [true, false].map((fwd) => ways.find((w) => w.i === i && w.fwd === fwd)), take = (w) => (w.arm ? (w.as ?? w).mouth : w.len < wide + 60 ? w.len + 1 : 0);
      cuts.push({ ...lines[i].src, from: f.at - take(b), to: f.at + take(f) });
    }
  }
  return Object.assign(out, { bends, cuts });
}
/** A line without the stretches [{ from, to }] (lengths along it) -> the pieces that are left. */
export function cutLine(p, cuts) {
  const at = [0];
  for (let i = 1; i < p.length; i++) at.push(at[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const len = at[at.length - 1], point = (s) => { let i = 0; while (i + 2 < p.length && at[i + 1] < s) i++; const f = (s - at[i]) / (at[i + 1] - at[i] || 1); return [p[i][0] + (p[i + 1][0] - p[i][0]) * f, p[i][1] + (p[i + 1][1] - p[i][1]) * f]; };
  const out = []; let from = 0;
  const keep = (to) => { if (to - from > 4) out.push([point(from), ...p.filter((_, i) => at[i] > from + 1 && at[i] < to - 1), point(to)]); };
  for (const c of [...cuts].sort((a, b) => a.from - b.from)) { if (c.from > from) keep(Math.min(len, c.from)); from = Math.max(from, c.to); if (from >= len) return out; }
  keep(len);
  return out;
}
/** The point this far along a line of points and the direction there. */
export function alongLine(line, s) {
  for (let i = 0; i + 1 < line.length; i++) {
    const [ax, ay] = line[i], dx = line[i + 1][0] - ax, dy = line[i + 1][1] - ay, l = Math.hypot(dx, dy);
    if ((s <= l && l > 0) || i + 2 === line.length) return { x: ax + (dx / (l || 1)) * s, y: ay + (dy / (l || 1)) * s, dx: dx / (l || 1), dy: dy / (l || 1) };
    s -= l;
  }
  return { x: line[0][0], y: line[0][1], dx: 1, dy: 0 };
}
/** Undo in the editor: `next` takes over every part of `old` that is the same (so that nothing is built anew for it). Returns the names of the parts that differ. */
export function takeOver(old, next) {
  const out = [];
  for (const k of new Set([...Object.keys(old), ...Object.keys(next)])) { if (JSON.stringify(old[k]) !== JSON.stringify(next[k])) out.push(k); else if (k in next) next[k] = old[k]; }
  return out;
}
/** Every unit and emplacement that can be placed (the cards of the duel simulator, plus barbed wire). */
export const unitKeys = (fac = null) => [...duelCards(fac), 'wire'];
const UNIT_KEYS = new Set(unitKeys());

/** The men or the vehicle of one placed card q = { k, team, x, y } as units of the fight b (a squad of recruits: several). */
export function menOf(b, side, q, id, wait) {
  const offs = q.k === 'rek' ? (side.res.wehr ? REK.offWehr : REK.off) : [[0, 0]], fwd = q.team ? -1 : 1;
  return offs.map(([ox, oy]) => { const u = simUnit(b, { id: id(), ...(WIKI_CARDS.includes(q.k) ? spawnOf(q.k) : { t: q.k }), team: q.team, x: q.x + fwd * ox, y: q.y + oy }, wait()); u.card = q.k; return u; });
}
/** A fight on the map, the same object as setUp of duel-sim.js makes: duelStep, tally and the stage (unit-stage.js) work with it. */
export function mapFight(map, seed = 1) {
  const b = createRt(seed, { factions: map.sides.map((s) => s.fac), city: false, houses: false });
  b.units = []; b.gnss = [true, true]; b.oilLv = [3, 3]; b.airLv = [5, 5]; b.chip = [false, false];
  b.sand = true; // a fight of the editor: no end strips, no time limit, targets are reached round water and walls (city.js cityTo)
  b.w = map.w; b.ch = map.h; b.airLine = 60; b.city = coarse(mapCity(map, { relief: RT.relief }), map.h); b.hz = makeHouses(b.city, 2);
  b.research = map.sides.map((s) => ({ ...s.res, ...ALT_RES })); // ranges, damage and shots as in the new "Classic", like the prices and the duels (Bene 01.01.2027)
  const men = [];
  map.units.forEach((q, from) => {
    const side = map.sides[q.team], l = menOf(b, side, q, () => b.nid++, () => b.rng() * 0.5), cost = priceOf(q.k, side) / l.length;
    for (const u of l) { u.from = from; b.units.push(u); men.push({ u, side: q.team, k: q.k, cost, s: null }); }
  });
  return { b, men, swap: false, over: null, t: 0, sand: true, tac: [{ left: {}, used: {} }, { left: {}, used: {} }], seen: new Map(), cost: new Map(men.map((m) => [m.u.id, m.cost])) };
}
/** How far a unit of this card reaches in this fight, with the research of its side: { r, min }, or null (a barbed wire reaches nowhere). */
export function reachOf(f, k, team) {
  const u = simUnit(f.b, { id: -1, ...(WIKI_CARDS.includes(k) ? spawnOf(k) : { t: k }), team, x: 0, y: 0 }, 0); u.card = k;
  const r = statsFor(f.b, u).r; return r > 0 ? { r, min: UNITS[u.t].min || 0 } : null;
}
/** Can a unit of this card stand here? Aircraft everywhere, the others not in water and not in a building. */
export function canStand(map, city, k, x, y) {
  if (x < 28 || y < 5 || x > map.w - 28 || y > map.h - 5) return false;
  const t = WIKI_CARDS.includes(k) ? spawnOf(k).t : k, pad = UNITS[t].air ? 0 : t === 'sol' ? 12 : 30;
  return !!UNITS[t].air || !city.some((c) => Math.abs(c.x - x) < c.hw + pad && Math.abs(c.y - y) < c.hh + pad);
}
/** A tactical strike at once, without price or cooldown (a map is there to try things out). Returns null, or why not. */
export function mapStrike(f, team, key, x, y) {
  const b = f.b;
  for (const k of ['strikeAt', 'gunAt', 'nukeAt', 'empAt']) b[k] = b[k].map((v, i) => (i === team ? -1e9 : v));
  if (b.tacAt?.[key]) b.tacAt = { ...b.tacAt, [key]: b.tacAt[key].map((v, i) => (i === team ? -1e9 : v)) };
  b.money[team] = 9e9;
  return rtApply(b, team, key === 'gunship' ? { type: key } : { type: key, x: Math.round(x), y: Math.round(y) });
}

// ---- what the editor asks before it changes something ----
/** Where an item comes to lie: big things on the grid of 100, small ones on its lines and middles, `free`: anywhere. */
export function snapped(a, deg, x, y, free) {
  if (a.snap && deg % 90 === 0) { const [hw, hh] = footOf(a, deg); return [Math.round((x - hw) / CELL) * CELL + hw, Math.round((y - hh) / CELL) * CELL + hh]; }
  const step = a.snap ? 10 : 50; // a building turned away from the grid: no lines to lie on
  return free ? [Math.round(x), Math.round(y)] : [Math.round(x / step) * step, Math.round(y / step) * step];
}
/** Ctrl held: the thing is attached to the piece by the pointer, on the side the pointer is on, edge against edge. Along that side it lies flush left (top), in the
 *  middle or flush right (bottom), whichever is nearest. Without a piece nearby it lies flush against the lines of the grid. skip: the item that is being moved. */
export function flushed(map, a, deg, x, y, skip = -1) {
  const [hw, hh] = footOf(a, deg);
  let best = null, bd = CELL, bc = 0;
  map.items.forEach((o, n) => {
    if (n === skip) return; const [w, h] = footOf(ASSETS[o.a], o.r), d = Math.hypot(Math.max(0, Math.abs(x - o.x) - w), Math.max(0, Math.abs(y - o.y) - h)), c = Math.hypot(x - o.x, y - o.y);
    if (d < bd || (d === bd && best && c < bc)) { best = { x: o.x, y: o.y, w, h }; bd = d; bc = c; }
  });
  if (!best) { const line = (v, half) => [-half, half].map((s) => Math.round((v + s) / CELL) * CELL - s).sort((p, q) => Math.abs(p - v) - Math.abs(q - v))[0]; return [line(x, hw), line(y, hh)]; }
  const nearest = (v, list) => list.reduce((m, c) => (Math.abs(c - v) < Math.abs(m - v) ? c : m));
  const along = (c, half, mine, v) => nearest(v, [c - half + mine, c, c + half - mine]);
  if (Math.abs(x - best.x) / best.w >= Math.abs(y - best.y) / best.h) return [best.x + (x < best.x ? -1 : 1) * (best.w + hw), along(best.y, best.h, hh, y)];
  return [along(best.x, best.w, hw, x), best.y + (y < best.y ? -1 : 1) * (best.h + hh)];
}
const SOLID = new Set(['house', 'block', 'low', 'wall']);
/** The footprint of an item as a box of tilt.js, turned as it lies (the picture and the editor only: the rules of a fight make theirs in map-town.js). */
export function itemBox(i) {
  const a = ASSETS[i.a], rest = i.r % 90 === 0 ? 0 : i.r - Math.round(i.r / 90) * 90, [hw, hh] = footOf(a, i.r - rest), r = (rest * Math.PI) / 180;
  return tilted({ x: i.x, y: i.y, hw, hh }, rest, Math.cos(r), Math.sin(r));
}
const cellBoxAt = (c, r) => ({ x: (c + 0.5) * CELL, y: (r + 0.5) * CELL, hw: CELL / 2, hh: CELL / 2 });
/** Can this item lie here? Solid things neither on each other nor in water, scenery not inside a house. skip: number of the item that is being moved. */
export function fits(map, i, skip = -1) {
  const a = ASSETS[i.a], [hw, hh] = footOf(a, i.r), solid = SOLID.has(a.col);
  if (solid ? i.x - hw < 0 || i.y - hh < 0 || i.x + hw > map.w || i.y + hh > map.h : i.x < 0 || i.y < 0 || i.x > map.w || i.y > map.h) return false;
  const me = itemBox(i);
  if (a.one && map.items.some((o, n) => n !== skip && o !== i && o.a === i.a)) return false; // only one of these a map
  if (solid) for (let c = Math.floor((i.x - hw + 1) / CELL); c <= Math.floor((i.x + hw - 1) / CELL); c++) for (let r = Math.floor((i.y - hh + 1) / CELL); r <= Math.floor((i.y + hh - 1) / CELL); r++) if (keyOf(c, r) in map.layers.water && (me.cs === undefined || overlap(me, cellBoxAt(c, r), 1))) return false;
  return !map.items.some((o, n) => { if (n === skip || !SOLID.has(ASSETS[o.a].col)) return false; const b = ASSETS[o.a].boxes ?? (ASSETS[o.a].body && [ASSETS[o.a].body]); if (b && !solid && o.r % 90) { const t = (-o.r * Math.PI) / 180, dx = i.x - o.x, dy = i.y - o.y, lx = dx * Math.cos(t) - dy * Math.sin(t), ly = dx * Math.sin(t) + dy * Math.cos(t); return b.some(([x, y, w, h]) => Math.abs(lx - x) < w / 2 - 1 && Math.abs(ly - y) < h / 2 - 1); }
    if (b && !solid) return b.some((q) => { const [x, y, w, h] = turnBox(q, o.r); return Math.abs(o.x + x - i.x) < w / 2 - 1 && Math.abs(o.y + y - i.y) < h / 2 - 1; }); /* small things may stand in the lanes of a market and in the yard of a house */ const other = itemBox(o); if (other.cs !== undefined || (solid && me.cs !== undefined)) return overlap(solid ? me : { x: i.x, y: i.y, hw: 0.5, hh: 0.5 }, other, 1); if (me.cs !== undefined) return overlap(me, other, 1); const [ow, oh] = footOf(ASSETS[o.a], o.r), px = solid ? hw : 0, py = solid ? hh : 0; return Math.abs(o.x - i.x) < ow + px - 1 && Math.abs(o.y - i.y) < oh + py - 1; });
}
/** The cells a brush of this width covers round a point. */
export function brush(map, x, y, size) {
  const c0 = Math.round(x / CELL - size / 2), r0 = Math.round(y / CELL - size / 2), out = [];
  for (let c = c0; c < c0 + size; c++) for (let r = r0; r < r0 + size; r++) if (c >= 0 && r >= 0 && c < map.w / CELL && r < map.h / CELL) out.push(keyOf(c, r));
  return out;
}
/** May this cell be painted? Water not under a solid thing, a bridge only over water. */
export function paintable(map, layer, key) {
  if (layer === 'bridge') return key in map.layers.water;
  if (layer !== 'water' && key in map.layers.water) return false; // water has to be taken away first
  if (layer === 'plaza' || layer === 'road') return true; // paving may lie under anything
  const [c, r] = cellOf(key), x = (c + 0.5) * CELL, y = (r + 0.5) * CELL;
  return !map.items.some((o) => { if (!SOLID.has(ASSETS[o.a].col)) return false; const [hw, hh] = footOf(ASSETS[o.a], o.r); if (o.r % 90) return overlap(itemBox(o), cellBoxAt(c, r), 1); return Math.abs(o.x - x) < hw + 49 && Math.abs(o.y - y) < hh + 49; });
}
/** Paints a cell; what cannot share it goes (LAYER_NOT). Returns whether anything changed. */
export function paint(map, layer, kind, key) {
  if (map.layers[layer][key] === kind || !paintable(map, layer, key)) return false;
  map.layers[layer][key] = kind; for (const l of LAYER_NOT[layer]) delete map.layers[l][key];
  return true;
}
/** How wide the surface of a road of n cells is, in field units. */
export const roadWidth = (n) => 82 + (n - 1) * CELL;
/** The dirt track of one lane: every dirt cell that is in no block of 2x2. It is drawn cell by cell, so it turns corners and runs into other tracks.
 *  -> [{ c, r, arms: the sides it leads out of (0 = +x, 1 = +y, 2 = -x, 3 = -y), to: what lies behind each arm: 'track', 'wide' (a dirt road of several lanes) or 'other' }] */
export function dirtTracks(map) {
  const { road, water, bridge } = map.layers, dirt = (c, r) => c >= 0 && r >= 0 && road[keyOf(c, r)] === 'dirt' && !(keyOf(c, r) in water);
  const wide = (c, r) => [[0, 0], [-1, 0], [0, -1], [-1, -1]].some(([x, y]) => dirt(c + x, r + y) && dirt(c + x + 1, r + y) && dirt(c + x, r + y + 1) && dirt(c + x + 1, r + y + 1));
  const out = [];
  for (const key of Object.keys(road).map(Number)) {
    const [c, r] = cellOf(key); if (!dirt(c, r) || wide(c, r)) continue;
    const arms = [], to = [];
    [[1, 0], [0, 1], [-1, 0], [0, -1]].forEach(([x, y], d) => { const a = c + x, b = r + y; if (a < 0 || b < 0) return; const k = keyOf(a, b); if (dirt(a, b)) { arms.push(d); to.push(wide(a, b) ? 'wide' : 'track'); } else if (k in bridge || (road[k] && !(k in water))) { arms.push(d); to.push('other'); } });
    out.push({ c, r, arms, to });
  }
  return out;
}
/** Roads: straight pieces. Cells of one kind side by side are one road, as many as there are (Bene, 25.12.2026: every further cell is one more lane); every piece runs along its longer side and reaches half a cell into a road or bridge it meets.
 *  -> [{ kind, v: 1 along y, n: cells across, len, x, y }] */
export function roadRuns(map, skip) { // skip: cell keys that are drawn another way (dirtTracks)
  const { road, water, bridge } = map.layers, has = (c, r, k) => c >= 0 && r >= 0 && road[keyOf(c, r)] === k && !(keyOf(c, r) in water), run = (c, r, k, dc, dr) => { let n = 1; for (const s of [-1, 1]) for (let i = 1; has(c + s * i * dc, r + s * i * dr, k); i++) n++; return n; }, along = new Map(), out = [];
  const cells = Object.keys(road).map(Number).filter((k) => !(k in water) && !skip?.has(k)).sort((a, b) => a - b);
  for (const key of cells) { const [c, r] = cellOf(key), k = road[key]; along.set(key, run(c, r, k, 0, 1) > run(c, r, k, 1, 0) ? 1 : 0); }
  // p: the way along the road, q: across it
  for (const v of [0, 1]) for (const k of new Set(cells.map((c) => road[c]))) {
    const key = (p, q) => (v ? keyOf(q, p) : keyOf(p, q)), mine = (p, q) => p >= 0 && q >= 0 && along.get(key(p, q)) === v && road[key(p, q)] === k, rows = new Map();
    for (const c of cells) if (along.get(c) === v && road[c] === k) { const [a, b] = cellOf(c), p = v ? b : a, q = v ? a : b; (rows.get(p) ?? rows.set(p, []).get(p)).push(q); }
    let open = new Map(); // across-range "q0,n" -> the piece that is still growing
    const ends = (o) => { const meet = (p) => { let hit = 0; for (let q = o.q; q < o.q + o.n; q++) { const at = p < 0 ? -1 : key(p, q); if (at in bridge || (road[at] && !(at in water))) hit++; } return hit * 2 >= o.n ? 0.5 : 0; }, flush = (p) => ([o.q - 1, o.q + o.n].some((q) => q >= 0 && road[key(p, q)] === k && !(key(p, q) in water)) ? (roadWidth(1) / CELL - 1) / 2 : 0), a = meet(o.p - 1) || flush(o.p), b = meet(o.p + o.l) || flush(o.p + o.l - 1), /* flush: a piece that ends in a crossing road stops at the edge of its surface, which is a little narrower than its cells */ mid = o.p + (o.l + b - a) / 2, side = o.q + o.n / 2; out.push({ kind: k, v, n: o.n, p: o.p, q: o.q, l: o.l, len: (o.l + a + b) * CELL, x: (v ? side : mid) * CELL, y: (v ? mid : side) * CELL }); };
    for (const p of [...rows.keys()].sort((a, b) => a - b)) {
      const next = new Map(), qs = rows.get(p).sort((a, b) => a - b);
      for (let i = 0; i < qs.length;) { let n = 1; while (mine(p, qs[i] + n)) n++; const id = qs[i] + ',' + n, o = open.get(id); if (o && o.p + o.l === p) { o.l++; next.set(id, o); open.delete(id); } else next.set(id, { p, q: qs[i], n, l: 1 }); i += n; }
      for (const o of open.values()) ends(o); open = next;
    }
    for (const o of open.values()) ends(o);
  }
  return out;
}
/** Junctions and kerb stones. Where a road ends at another one of its kind the surface stays open: { rects: [{ kind, x, y, w, h }] }; stones: along the free sides of concrete roads. */
export function roadExtras(map) {
  const runs = roadRuns(map), own = new Map(), rects = [], stones = [], at = (o, p, q) => (p < 0 || q < 0 ? -1 : o.v ? keyOf(q, p) : keyOf(p, q));
  for (const o of runs) for (let p = o.p; p < o.p + o.l; p++) for (let q = o.q; q < o.q + o.n; q++) own.set(at(o, p, q), o);
  for (const o of runs) {
    for (const s of [-1, 1]) {
      const first = s < 0 ? o.p - 1 : o.p + o.l, b = own.get(at(o, first, o.q + (o.n >> 1))); if (!b || b.kind !== o.kind || b.v === o.v) continue;
      const w = roadWidth(b.n) / 2, mid = (b.q + b.n / 2) * CELL, on = own.get(at(o, s < 0 ? b.q - 1 : b.q + b.n, o.q + (o.n >> 1))), far = on && on.kind === o.kind ? w + 4 : w - 3, near = w + 4, a = s < 0 ? mid - far : mid - near, e = s < 0 ? mid + near : mid + far, side = (o.q + o.n / 2) * CELL, W = roadWidth(o.n);
      rects.push(o.v ? { kind: o.kind, x: side, y: (a + e) / 2, w: W, h: e - a } : { kind: o.kind, x: (a + e) / 2, y: side, w: e - a, h: W });
    }
    if (o.kind === 'krasny') for (const s of [-1, 1]) for (let p = o.p; p < o.p + o.l; p++) { const n = at(o, p, s < 0 ? o.q - 1 : o.q + o.n); if (own.has(n) || n in map.layers.bridge) continue; const side = (o.q + o.n / 2) * CELL + s * (roadWidth(o.n) / 2 + 3.5); for (const i of [0, 1]) { const u = (p + 0.25 + i * 0.5) * CELL; stones.push(o.v ? { x: side, y: u, v: 1, red: i } : { x: u, y: side, v: 0, red: i }); } }
  }
  return { rects, stones };
}
