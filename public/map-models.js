// map-models.js - the drawings of the assets of the map editor (table: map-assets.js). Every drawing is the one the game already uses; new are only bridges, roads of several cells and the buildings of big-houses.js, public-houses.js, plaza-models.js.
// A new asset: one line in DRAW (scenery, drawn round (0, 0), its front along +x) with the id of its row in map-assets.js. Houses and main buildings are found by `col`.
import { turnDoor } from './house-door.js';
import * as THREE from 'three';
import { Q } from './sim.js';
import { WS, siteSection, kit, bake } from './models3d.js';
import { makeWorldKit, farKit, scaled, rng, mt, mv, shade, slimNormals, stretch } from './world-kit.js';
import { M } from './world-mats.js';
import * as PL from './world-plants.js';
import * as PR from './world-props.js';
import * as MOD from './props-modern.js';
import { buildHouse } from './world-house.js';
import { buildModern, kiosk } from './house-modern.js';
import { PAVE, LAMP } from './base-roads.js';
import { DESERT } from './city3d.js';
import { BIG } from './big-houses.js';
import { PUBLIC } from './public-houses.js';
import { WORK, YARDS } from './work-houses.js';
import { ORIENT } from './orient-houses.js';
import { PIECES, paveCell as paveStandard } from './plaza-models.js';
import { MONUMENTS, STATUES } from './monument-models.js';
import { OUTPOST } from './outpost-models.js';
import { hqMat, hqMatAttr } from './hq-tex.js';
import { ASSETS } from './map-assets.js';
import { roadWidth, partsOf, houseOf } from './map-data.js';
import { buildOutpost } from './houses-outpost.js';
import { DRAW_OUTPOST } from './props-outpost.js';
import { is2050, isOutpost, MAP } from './map-theme.js'; // the scenery style of the options: Standard or 2050
import { build2050 } from './houses-2050.js';
import { paneMat } from './smooth-kit.js';
import { DRAW2050, pave2050, PATH2050, pathTuft } from './props-2050.js';

import { KINDS } from './deco.js';

const S = Q * WS;
export const VARIANTS = 4; // how many drawings of one piece of scenery there are; the seed of an item picks one
/** The drawing of a piece of scenery that belongs to a seed. Cars have more of them, so that a car park is not all one colour. */
export const looksOf = (id) => (id === 'car' ? 10 : VARIANTS), lookOf = (id, s) => s % looksOf(id);
const big = (fn, s = 1.5) => (k, r) => fn(scaled(k, 0, 0, s), r); // the scenery of the town is drawn half as large again (DECO in city3d.js)
const modern = (kind) => (k, r) => MOD.drawPiece(kind, k, 0, 0, KINDS[kind][1] / Q, 0, r);
const lamp = (fac) => (k) => { mt(M.metalPaint); LAMP[fac]({ box: (...a) => k.box(...a), cyl: (...a) => k.cyl(...a), pyr: (x, y, w, d, z, h, c) => k.frustum(x, y, z, w * 0.7, 0.2, h, c, 4, { rot: Math.PI / 4 }) }); };

/** id -> (kit, random numbers): draws the piece in kit units (Q field units each). */
export const DRAW = {
  palm: big((k, r) => PL.palm(k, 0, 0, r)), datePalm: big((k, r) => PL.palmTree(k, 0, 0, r, { kind: 'date', h: 70 + r() * 20 })), grove: big((k, r) => PL.grove(k, 0, 0, r)), tree: (k, r) => PL.tree(k, 0, 0, r, 1.25), bush: big((k, r) => PL.bush(k, 0, 0, r, 1.4)),
  dryShrub: (k, r) => PL.dryShrub(k, 0, 0, r, 1.6), agave: (k, r) => PL.agave(k, 0, 0, r, 1.4), opuntia: (k, r) => PL.opuntia(k, 0, 0, r, 1.4), grass: big((k, r) => PL.grassPatch(k, 0, 0, 22, 8, r)), rocks: big((k, r) => PL.rocks(k, 0, 0, 5, 10, r)),
  leafTree: (k, r) => MOD.leafTree(k, 0, 0, r, 1.1), fir: (k, r) => MOD.fir(k, 0, 0, r, 1.1), woods: modern('grove'), shrub: modern('bush'), flowers: modern('plant'), boulders: modern('stones'),
  well: big((k, r) => PR.well(k, 0, 0, r)), camp: big((k, r) => PR.camp(k, 0, 0, r)), tarpShelter: (k, r) => PR.tarpShelter(k, 0, 0, 0, r), mudWall: big((k, r) => PR.mudWall(k, 0, 0, 0, r, DESERT.walls)), cart: big((k, r) => PR.cart(k, 0, 0, 0, r)),
  jars: big((k, r) => PR.jars(k, 0, 0, r)), sacks: (k, r) => PR.sacks(k, 0, 0, r), baskets: (k, r) => PR.baskets(k, 0, 0, r), crate: big((k, r) => PR.crate(k, 0, 0, r)), barrel: big((k, r) => PR.barrel(k, 0, 0, r)), lantern: big((k, r) => PR.lantern(k, 0, 0, 1, 0, r)),
  clayOven: (k, r) => PR.clayOven(k, 0, 0, r), firePit: (k, r) => PR.firePit(k, 0, 0, r), clothesLine: (k, r) => PR.clothesLine(k, 0, 0, 0, r), rugStand: (k, r) => PR.rugStand(k, 0, 0, 0, r), coop: (k, r) => PR.coop(k, 0, 0, 0, r), trough: (k, r) => PR.trough(k, 0, 0, 0, r),
  hayStack: (k, r) => PR.hayStack(k, 0, 0, r), signPost: (k, r) => PR.signPost(k, 0, 0, 0, r), stall: (k, r) => PR.stall(k, 0, -12 / Q, 0, 1, r),
  sandbags: big((k, r) => PR.sandbags(k, 0, 0, 0, 5, r)), hedgehog: (k, r) => PR.hedgehog(k, 0, 0, r), carWreck: (k, r) => PR.carWreck(k, 0, 0, 0, r), tyrePile: (k, r) => PR.tyrePile(k, 0, 0, r), oilDrums: (k, r) => PR.oilDrums(k, 0, 0, r), palletStack: (k, r) => PR.palletStack(k, 0, 0, 0, r),
  ammoBoxes: (k, r) => PR.ammoBoxes(k, 0, 0, 0, r), jerrycans: (k, r) => PR.jerrycans(k, 0, 0, r), floodlight: (k, r) => PR.floodlight(k, 0, 0, 0, r), campTable: (k, r) => PR.campTable(k, 0, 0, 0, r), hesco: (k, r) => PR.hesco(k, 0, 0, 0, 7, r),
  car: modern('carWreck'), fountain: modern('well'), playground: modern('camp'), pavilion: modern('tarpShelter'), hedge: modern('mudWall'), bench: modern('trough'), bikes: modern('cart'), bin: modern('barrel'), planter: modern('jar'), flowerBox: modern('baskets'), trash: modern('sacks'),
  barrier: modern('sandbags'), grill: modern('clayOven'), sign: modern('signPost'), roundBale: modern('hayStack'), lampModern: modern('lantern'), lampAegis: lamp('aegis'), lampKrasny: lamp('krasny'), lampCartel: lamp('cartel'), lampFreedom: lamp('freedom'), kiosk: (k, r) => kiosk(k, 0, -12 / Q, 0, 1, r),
  ...PIECES, ...YARDS, ...STATUES, ...OUTPOST,
};
const HOUSES = { ...BIG, ...PUBLIC, ...WORK, ...ORIENT, ...MONUMENTS };
/** The paving of one cell of a square. */
export const paveCell = (k, kind, x, y, open, seed) => (is2050() ? pave2050(k, x, y, open, seed, kind === 'lawn') : paveStandard(k, kind, x, y, open, seed));
/** Is there a drawing for this row of the table? (test/map-editor.test.ts) */
export const drawn = (a) => a.model ? !!HOUSES[a.model] && (!a.body || !!DRAW[yardOf(a)]) : a.col === 'house' || a.col === 'block' || !!DRAW[a.id];

/** The drawing of the yard of a house. */
export const yardOf = (a) => a.id + 'Yard';

let mats = null;
/** The materials all of it shares: single meshes and instanced ones (scenery). */
export const materials = () => (mats ??= (() => { return { one: hqMat(PL.windMaterial()), many: hqMatAttr(PL.windMaterial(), true) }; })()); // two of their own: a copy of `one` would carry the high-quality shader twice and draw nothing

const paneMesh = (g) => { const o = new THREE.Mesh(g, paneMat()); o.renderOrder = 1; return o; };

const shapes = new Map();
/** The shape of a piece of scenery (kept: every one of its kind on the map uses it). */
export function shapeOf(id, variant = 0) {
  const new2050 = isOutpost() ? DRAW_OUTPOST[id] : is2050() && DRAW2050[id], key = (new2050 ? (isOutpost() ? 'out:' : '2050:') : '') + MAP.id + id + variant; let g = shapes.get(key);
  if (!g) { const k = makeWorldKit(S); mt(M.none); mv(variant & 3); (new2050 || DRAW[id])(k, rng(7919 * (variant + 1) + id.length * 131)); mv(0); mt(M.none); g = k.done(); g.computeBoundingBox(); if (k.glass) g.userData.glass = k.glass.done(); /* its panes, map-view3d.js */ shapes.set(key, g); }
  return g;
}
/** A house as two levels of detail, round (0, 0). near: the houses beside it, so that touching walls have no windows. */
export function houseMesh(c, near = []) {
  if (is2050() || isOutpost()) return house2050(c, near);
  const k = makeWorldKit(S), far = farKit(S), M3 = c.model && HOUSES[c.model], all = [c, ...near], m = materials().one; mv(c.seed & 3); mt(M.none);
  if (M3) for (const q of [k, far]) q.rise = stretch(MAP.lift, 2 + c.fl * 58), M3(q, { w: (c.w0 - 8) / Q - 2, d: (c.h0 - 8) / Q - 2, fl: c.fl, r: rng(c.seed) });
  else if (c.style === 'modern') { buildModern(k, c, all); buildModern(far, c, all, true); } else { buildHouse(k, c, DESERT, all); buildHouse(far, c, DESERT, all); }
  mv(0);
  const lod = new THREE.LOD(), mesh = (g) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };
  const near0 = k.done(), far0 = far.done(); if (M3 && c.turn) for (const g of [near0, far0]) g.rotateY((-c.turn * Math.PI) / 180);
  slimNormals(near0); slimNormals(far0); lod.userData.door = turnDoor(k.door, M3 ? c.turn : 0);
  lod.addLevel(mesh(near0), 0); lod.addLevel(mesh(far0), M3 ? 70 : 34);
  return lod;
}
function house2050(c, near) {
  const lod = new THREE.LOD(), m = materials().one, all = [c, ...near]; mv(c.seed & 3);
  const solid = (g) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; }, draw = (far) => { const k = makeWorldKit(S); mt(M.none); (isOutpost() ? buildOutpost : build2050)(k, c, all, far); return k; };
  const k = draw(false); lod.userData.door = k.door; const close = solid(slimNormals(k.done())), g = k.glass?.done();
  if (g) { const p = paneMesh(g); close.add(p); lod.userData.panes = [p]; } // in a match all panes of the town become one drawing (smooth-kit.js joinPanes)
  lod.addLevel(close, 0);
  lod.addLevel(solid(slimNormals(draw(true).done())), 28);
  mv(0); mt(M.none); return lod;
}
/** What lies round the house of an item or on it as scenery: [{ id, x, y, r, s, part }], on the field. */
export function dressing(i) { const a = ASSETS[i.a]; return [...(a.body ? [{ id: yardOf(a), x: i.x, y: i.y, r: i.r, s: i.s, part: -1 }] : []), ...partsOf(i).map((p) => ({ ...p, id: p.a }))]; }
/** A whole item as one group round its middle, already turned (the ghost under the pointer, the pictures of the palette). The shapes of the scenery are shared: userData.kept. */
export function wholeItem(i, near = true) {
  const g = new THREE.Group(), a = ASSETS[i.a], put = (o, x, y, r) => { o.position.set((x - i.x) * WS, 0, (y - i.y) * WS); o.rotation.y = (-r * Math.PI) / 180; g.add(o); return o; }, piece = (id, x, y, r, s) => { const q = shapeOf(id, lookOf(id, s)), o = put(new THREE.Mesh(q, materials().one), x, y, r); o.userData.kept = true; if (q.userData.glass) { const p = paneMesh(q.userData.glass); p.userData.kept = true; o.add(p); } };
  if (a.col === 'house') { const c = houseOf(i), h = houseMesh(c); put(near ? h.levels[0].object : h, c.x, c.y, 0); } else piece(i.a, i.x, i.y, i.r, i.s);
  for (const p of dressing(i)) piece(p.id, p.x, p.y, p.r, p.s);
  return g;
}
const sites = new Map();
/** A main building of a faction, with its moving parts: { root, spins, pumps } (base-anim.js moves them). */
export function siteMesh(id, fac, team = 0, look = '') {
  const key = [id, fac, team, look].join(); let make = sites.get(key);
  if (!make) sites.set(key, (make = siteSection(id, fac, team === 1, ASSETS[id].h)));
  return make();
}
export const forgetSites = () => sites.clear(); // other team colours

const roads = new Map();
const SURFACE = { aegis: '#4c4b47', krasny: '#969287', cartel: '#b4684a' };
/** The open surface of the junctions (no lane lines) and the kerb stones, as one mesh. rects: [{ kind, x, y, w, h }], stones: [{ x, y, v, red }], both in field units. */
export function roadJoints(rects, stones) {
  const r = new THREE.Group(), k = kit(r, false); for (const q of rects) if (SURFACE[q.kind]) k.box(q.x / Q, q.y / Q, q.w / Q, q.h / Q, 0.9, 0.95, SURFACE[q.kind]);
  for (const s of stones) k.box(s.x / Q, s.y / Q, s.v ? 3.4 : 12, s.v ? 12 : 3.4, 0.3, 3.2, s.red ? '#a8352b' : '#d8d4c8');
  const g = bake(r); g.traverse((o) => { o.castShadow = false; }); return g;
}
/** A dirt track of n cells: trodden earth with soft, uneven edges that run out into the sand, two ruts per cell, grass between them. */
function dirtRoad(L, z, n) {
  const k = makeWorldKit(S), r = rng(Math.round(L) * 13 + n), W = roadWidth(n) / Q, one = W / n, N = Math.max(2, Math.round(L / 13)), ph = r() * 9, wave = (i, j) => Math.sin(i * 0.55 + j * 2.1 + ph) * 3 + Math.sin(i * 0.23 + j * 5.3 + ph) * 4;
  const { EDGE, EARTH, RUT, MID } = is2050() ? PATH2050 : { EDGE: '#cbaa78', EARTH: '#b19672', RUT: n > 1 ? '#a0835f' : '#957853', MID: '#b9a07a' }, rows = []; // the lines along the road: [across, colour]
  const line = [[-W / 2 - 7, EDGE, 1.6], [-W / 2 + 7, EARTH, 0.9]]; for (let q = 0; q < n; q++) { const c = -W / 2 + one * (q + 0.5); for (const s of [-1, 1]) { const u = c + s * one * 0.23; line.push([u - 6, EARTH, 0.3], [u - 2.5, RUT, 0.3], [u + 2.5, RUT, 0.3], [u + 6, EARTH, 0.3]); if (s < 0) line.push([c, MID, 0.3]); } if (q < n - 1) line.push([c + one / 2, MID, 0.4]); } line.push([W / 2 - 7, EARTH, 0.9], [W / 2 + 7, EDGE, 1.6]);
  for (let i = 0; i <= N; i++) { const end = i === 0 || i === N; rows.push(line.map(([v, c, m], j) => ({ p: [-L / 2 + (L * i) / N + (end ? (r() - 0.5) * 8 : 0), v + wave(i, m > 0.5 ? j : 0) * m, z + (m > 1 ? 0.12 : 0.5)], c: shade(c, 0.94 + r() * 0.12) }))); }
  mt(M.sand); for (let i = 0; i < N; i++) for (let j = 0; j < line.length - 1; j++) { const a = rows[i][j], b = rows[i + 1][j], c = rows[i + 1][j + 1], d = rows[i][j + 1]; k.quad(a.p, b.p, c.p, d.p, a.c, [a.p[0], a.p[1], -99], [a.c, b.c, c.c, d.c]); }
  for (let i = 0; i < (L * n) / 46; i++) { const x = (r() - 0.5) * L * 0.94, q = Math.floor(r() * (n + 1)), u = r() < 0.5 && q < n ? -W / 2 + one * (q + 0.5) + (r() - 0.5) * 6 : (r() < 0.5 ? -1 : 1) * (W / 2 + r() * 6); PL.grassTuft(k, x, u, r, 4, 6); if (r() < 0.4) { mt(M.rock); const s = 1.4 + r() * 2.4; k.blob(x + 12, (r() < 0.5 ? -1 : 1) * (W / 2 + r() * 7), z + s * 0.4, s, s, s * 0.7, '#9a8f7c', r, 0.5, true); } }
  return new THREE.Mesh(k.done(), materials().one);
}
/** One cell of a one-lane dirt track (map-data.js dirtTracks) into the kit, in kit units. Straight, a bend round the corner of the cell, or a junction where the
 *  ruts turn off. The unevenness comes from the place alone, so neighbouring cells meet without a seam. */
export function dirtCell(k, t) {
  const H = 50 / Q, W = roadWidth(1) / Q / 2, cx = ((t.c + 0.5) * 100) / Q, cy = ((t.r + 0.5) * 100) / Q, D = [[1, 0], [0, 1], [-1, 0], [0, -1]], r = rng((t.c * 73 + 7) * (t.r * 151 + 3)), has = (d) => t.arms.includes(d);
  const new2050 = is2050(), { EDGE, EARTH, RUT, MID } = new2050 ? PATH2050 : { EDGE: '#cbaa78', EARTH: '#b19672', RUT: '#957853', MID: '#b9a07a' }, U = W * 0.46, ground = new2050 ? M.smooth : M.sand;
  const noise = (x, y) => [Math.sin(x * 0.071 + y * 0.047) * 1.6 + Math.sin(y * 0.19) * 1.1, Math.sin(y * 0.067 - x * 0.053) * 1.6 + Math.sin(x * 0.17) * 1.1];
  const tone = (c, x, y) => shade(c, 0.95 + (((Math.sin(x * 12.99 + y * 78.23) * 43758.5) % 1 + 1) % 1) * 0.1);
  const full = (open) => { const side = (s) => (open === s ? [EARTH, EARTH] : [EDGE, EARTH]), [e0, a0] = side(-1), [e1, a1] = side(1); const L = [[-W - 7, e0, 1.6], [-W + 7, a0, 0.9]]; for (const s of [-1, 1]) { const u = s * U; L.push([u - 6, EARTH, 0.3], [u - 2.5, RUT, 0.3], [u + 2.5, RUT, 0.3], [u + 6, EARTH, 0.3]); if (s < 0) L.push([0, MID, 0.3]); } L.push([W - 7, a1, 0.9], [W + 7, e1, 1.6]); return L; };
  const rut = (u) => [[u - 5, EARTH, 0.3], [u - 2.5, RUT, 0.3], [u + 2.5, RUT, 0.3], [u + 5, EARTH, 0.3]];
  // a way through the cell: at(f) -> [x, y, tx, ty]
  const seg = (ax, ay, bx, by) => { const l = Math.hypot(bx - ax, by - ay) || 1; return (f) => [cx + ax + (bx - ax) * f, cy + ay + (by - ay) * f, (bx - ax) / l, (by - ay) / l]; };
  const bend = (a, b) => { const ox = (D[a][0] + D[b][0]) * H, oy = (D[a][1] + D[b][1]) * H, a0 = Math.atan2(D[a][1] * H - oy, D[a][0] * H - ox); let da = Math.atan2(D[b][1] * H - oy, D[b][0] * H - ox) - a0; da = Math.atan2(Math.sin(da), Math.cos(da)); const s = Math.sign(da); return (f) => { const w = a0 + da * f; return [cx + ox + Math.cos(w) * H, cy + oy + Math.sin(w) * H, -Math.sin(w) * s, Math.cos(w) * s]; }; };
  const strip = (at, line, z, N = 8) => { const rows = []; for (let i = 0; i <= N; i++) { const [x, y, tx, ty] = at(i / N); rows.push(line.map(([v, c, m]) => { const px = x - ty * v, py = y + tx * v, [nx, ny] = noise(px, py); return { p: [px + nx, py + ny, z + (m > 1 ? 0.12 : 0.5)], c: tone(c, px, py) }; })); }
    mt(ground); for (let i = 0; i < N; i++) for (let j = 0; j < line.length - 1; j++) { const a = rows[i][j], b = rows[i + 1][j], c = rows[i + 1][j + 1], d = rows[i][j + 1]; k.quad(a.p, b.p, c.p, d.p, a.c, [a.p[0], a.p[1], -99], [a.c, b.c, c.c, d.c]); } };
  // the end of an arm: half way into a road of another kind, a little into a wide dirt road
  const far = (d) => H + ({ other: H, wide: 12 }[t.to[t.arms.indexOf(d)]] ?? 0), end = (d, l = far(d)) => [D[d][0] * l, D[d][1] * l];
  const straight = (a, b, open, z) => strip(seg(...end(a), ...end(b)), full(open), z);
  const n = t.arms.length, turns = (a, b) => { const q = bend(a, b); for (const s of [-1, 1]) strip(q, rut(s * U), 0.38, 10); };
  const tufts = (at) => { for (let i = 0; i < 2; i++) { const [x, y, tx, ty] = at(r()), v = (r() < 0.5 ? -1 : 1) * (W + r() * 6); if (new2050) pathTuft(k, x - ty * v, y + tx * v, r); else PL.grassTuft(k, x - ty * v, y + tx * v, r, 4, 6); } };
  if (n === 0) strip(seg(-H * 0.6, 0, H * 0.6, 0), full(0), 0.3, 4);
  else if (n === 1) { const at = seg(...end(t.arms[0]), -D[t.arms[0]][0] * 10, -D[t.arms[0]][1] * 10); strip(at, full(0), 0.3); tufts(at); }
  else if (n === 2 && (t.arms[0] + 2) % 4 === t.arms[1]) { straight(t.arms[0], t.arms[1], 0, 0.3); tufts(seg(...end(t.arms[0]), ...end(t.arms[1]))); }
  else if (n === 2) { const [a, b] = t.arms; for (const d of t.arms) if (far(d) > H) strip(seg(...end(d, H), ...end(d)), full(0), 0.28, 3); strip(bend(a, b), full(0), 0.3, 12); tufts(bend(a, b)); }
  else if (n === 3) {
    const b = t.arms.find((d) => !has((d + 2) % 4)), a = (b + 1) % 4, c = (b + 3) % 4; // b: the branch; a, c: the way through
    // the side of the way through that faces the branch gets no sandy rim
    const tx = D[c][0] - D[a][0], ty = D[c][1] - D[a][1], open = Math.sign(-ty * D[b][0] + tx * D[b][1]);
    straight(a, c, open, 0.3); strip(seg(...end(b), D[b][0] * (W - 9), D[b][1] * (W - 9)), full(0), 0.26); turns(b, a); turns(b, c);
  } else { straight(2, 0, 0, 0.3); straight(3, 1, 0, 0.27); for (let d = 0; d < 4; d++) turns(d, (d + 1) % 4); }
}
/** A stretch of road along x, round (0, 0), n cells wide. z: its height class, so that crossing roads do not flicker. */
export function roadMesh(kind, len, z, n = 1) {
  const key = [kind, len, z, n, MAP.id].join(); let g = roads.get(key);
  if (!g) { const r = new THREE.Group(); if (kind === 'dirt') r.add(dirtRoad(len / Q, z, n)); else PAVE[kind](kit(r, false), len / Q, roadWidth(n) / Q, z, n, false); g = kind === 'dirt' ? r : bake(r); g.traverse((o) => { o.castShadow = false; }); roads.set(key, g); }
  return g.clone();
}

/** One cell of a bridge into the kit, at (x, y) in kit units. along: 0 = the way runs along x, 1 = along y. open: [before, after, left, right], true where the bridge ends or has its edge. */
export function bridgeCell(k, kind, x, y, along, [e0, e1, s0, s1], deep) {
  const L = 100 / Q, H = L / 2, r = rng(((x * 73) ^ (y * 151)) >>> 0), at = (u, v) => (along ? [x - v, y + u] : [x + u, y + v]), box = (u, v, l, w, z, h, c, m) => { const p = at(u, v); mt(m); k.box(p[0], p[1], along ? w : l, along ? l : w, z, h, c); };
  const a = -H - (e0 ? 12 : 0), b = H + (e1 ? 12 : 0), rail = (v) => { // the edge of the bridge
    if (kind === 'wood') { for (const u of [-H * 0.7, 0, H * 0.7]) { box(u, v, 3.4, 3.4, -6, 23, '#6d5030', M.woodPlank); } for (const z of [8, 14.5]) box((a + b) / 2, v, b - a, 2, z, 2, '#86683f', M.woodPlank); }
    else if (kind === 'stone') { box((a + b) / 2, v, b - a, 6, -6, 17, '#a08e70', M.sandstone); box((a + b) / 2, v, b - a, 8, 11, 2.4, '#b8a687', M.sandstone); }
    else { box((a + b) / 2, v, b - a, 2.4, 0, 2.4, '#4a5356', M.steel); box((a + b) / 2, v, b - a, 2.4, 20, 2.4, '#4a5356', M.steel); for (let i = -2; i <= 2; i++) box((i * L) / 5, v, 2.2, 2.2, 0, 21, '#566064', M.steel); }
  };
  if (kind === 'wood') { const n = 13, w = (b - a) / n; for (let i = 0; i < n; i++) box(a + w * (i + 0.5), 0, w - 0.7, L + 0.2, -2.6, 3 + r() * 0.35, shade('#8e6f49', 0.86 + r() * 0.26), M.woodPlank); for (const v of [-H * 0.6, H * 0.6]) box((a + b) / 2, v, b - a, 6, -8, 5.4, '#5d4529', M.woodPlank); }
  else if (kind === 'stone') { box((a + b) / 2, 0, b - a, L + 0.1, -9, 9.2, '#9a8a6e', M.sandstone); for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) box((i - 2) * L * 0.2, (j - 2) * L * 0.2, L * 0.19, L * 0.19, 0.2, 0.45, shade('#b09f80', 0.86 + r() * 0.24), M.sandstone); }
  else { box((a + b) / 2, 0, b - a, L + 0.1, -4, 4.3, '#6b7375', M.steel); for (let i = -4; i <= 4; i++) box((i * L) / 9, 0, 1, L * 0.96, 0.3, 0.35, '#7d8688', M.steel); for (const v of [-H * 0.62, H * 0.62]) box((a + b) / 2, v, b - a, 5, -12, 8, '#3f474a', M.steel); }
  if (s0) rail(-H + 2.4); if (s1) rail(H - 2.4);
  for (const v of [-H * 0.62, H * 0.62]) { const p = at(0, v); mt(kind === 'wood' ? M.woodPlank : M.concrete); k.frustum(p[0], p[1], -deep, kind === 'wood' ? 4 : 7, kind === 'wood' ? 3.6 : 6, deep - 5, kind === 'wood' ? '#5d4529' : '#8b867a', 8); } // the piers, down to the bed
}
