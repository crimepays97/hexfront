// vostokgorod.js - the map "Vostokgorod" of the Classic (docs/packages/welt-ost.md): the quarter of the style probe "Ost" as a field. Every building of the plan
// (ost/plan.js) stands here at its place and in its real size; the picture draws the same plan (ost-world.js), so what the rules count is what is seen.
// Before each end lies open ground with the avenue running out of town: there the units come in from their base. Pure data and rules, no DOM, no three.
import { PLAN, STOREYS, ROOF, footOf, TOWN, RIVER, BRIDGES, riverX, MASTS } from '../ost/plan.js';

/** Field units per metre (as the map "Außenposten": a figure is 2 m). */
export const UPM = 34;
/** The town is 860 m long; before each end APPROACH metres of open ground. The field reaches from Z0 to Z1 of the quarter (metres, z to the south).
 *  Bene 30.12.2026: half the way from a base to the first houses. It was 276 m in the west and 312 m in the east (APPROACH 170), now 126 m and 162 m: the field has to stay as long on
 *  both sides of the middle of the town and a whole number of hundreds of units, and 20 m comes nearest to half on both sides. */
export const QUARTER = TOWN, APPROACH = 20, Z0 = -318, Z1 = 332; // (length and width of the field come out as whole hundreds of units, as the rules round them)
export const W = (QUARTER + 2 * APPROACH) * UPM, H = (Z1 - Z0) * UPM; // 900 m by 650 m
/** A place of the quarter (metres) on the field (units), and back. */
export const toField = (x, z) => [(x + QUARTER / 2 + APPROACH) * UPM, (z - Z0) * UPM];
/** And back: a point of the field in metres of the quarter. */
export const fromField = (x, y) => [x / UPM - QUARTER / 2 - APPROACH, y / UPM + Z0];
export const toQuarter = (x, y) => [x / UPM - QUARTER / 2 - APPROACH, y / UPM + Z0];
/** The avenue runs the whole length and on out of town, the road both bases stand at (metres, z of its middle). */
export const AVENUE = 130;

/** The streets of the quarter as the picture paves them (ost/district.js), [x, z, width, depth] in metres: the vehicles bound to the roads drive here (tank-road.js). */
const ROADS = [[0, AVENUE, TOWN, 14], [-251, 0, 8, TOWN], [219, 0, 8, TOWN], [0, -150, TOWN, 7], [-41, 41, 420, 6.4], [0, 40, 94, 11.4], [0, -150, 94, 12.4]];

/** Points that win a match here (Bene 30.12.2026). */
export const GOAL = 1000;
/** Seconds a side has to stand alone at a building to take it (Bene 30.12.2026: a home 20, the factory 60; the others as a home, chosen by the AI). */
export const SECS = 20, SECS_OF = { factory: 60 };
/** What a kind of building is to the rules: zone (houses.js houseValue) and whether people lived in it (1 point each 20 s, Bene 30.12.2026). */
const KIND = { k5: ['suburb', 1], p9: ['suburb', 1], tower: ['suburb', 1], old: ['suburb', 1], school: ['city', 0], shop: ['city', 0], boiler: ['industry', 0], garage: ['suburb', 0], sub: ['suburb', 0], hospital: ['city', 0], factory: ['industry', 0] };
/** What a building that is no home gives the side that holds it: a line of BOONS (boons.js). */
const BOON_OF = { hospital: 'hospital', shop: 'shop', factory: 'factory', boiler: 'boiler', school: 'school', garage: 'garage', sub: 'sub' };
export const NEST_X = 2900; // (85 m from the end: the same place in the town as before the field was shortened)
/** The bases stand at the avenue, beyond the ends of the field, in the size of the town: five times what they are built in (Bene 30.12.2026: further out and much larger). Picture only (field-view.js FBASE). */
export const BASE = { s: 5, out: 500, dy: (AVENUE - (Z0 + Z1) / 2) * UPM, end: 1700 }; // the two fixed MG nests of a side stand where the avenue reaches the first houses

const lcg = (seed) => { let s = seed >>> 0; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; };
const hpOf = (fl, hw, hh) => Math.round((500 + fl * 300) * Math.max(1, Math.min(3, (4 * hw * hh) / 60000))); // as a large house of the map editor (map-town.js houseOf)

/** The river as the rules know it (map-town.js: water is a low thing nobody walks over; shots, rockets and aircraft cross it): strips STEP metres long from edge to edge of the
 *  field with a gap at each bridge as wide as its deck. A strip reaches QUAY metres past the edge of the bank: the parapet and the railing stand there (ost/river.js), so whoever walks along the
 *  river walks on the promenade behind them and not through the railing (Bene 30.12.2026). */
const STEP = 12, QUAY = 1.2;
export function riverRects() {
  const out = [], cuts = [...BRIDGES].sort((a, b) => a.z - b.z), spans = []; let z = Z0;
  for (const b of cuts) { spans.push([z, b.z - b.hw]); z = b.z + b.hw; } spans.push([z, Z1]);
  for (const [a, e] of spans) { const n = Math.max(1, Math.round((e - a) / STEP)); for (let i = 0; i < n; i++) { const z0 = a + ((e - a) * i) / n, z1 = a + ((e - a) * (i + 1)) / n, [x, y] = toField(riverX((z0 + z1) / 2), (z0 + z1) / 2);
    out.push({ fl: 0, roof: 0, seed: 0, comp: -1, stall: 1, dead: false, dieTick: -1, low: 1, water: 1, mh: Infinity, hp: Infinity, x: Math.round(x), y: Math.round(y), hw: Math.round((RIVER.bank + QUAY) * UPM), hh: Math.ceil(((z1 - z0) / 2) * UPM) }); } }
  return out;
}

/** The town of the map for a match, as the rules read b.city. `ost`: number of the building in the plan, `part`: which of its rectangles (the picture draws the building at part 0). */
export function vostokCity() {
  const r = lcg(30122026), city = [], map = { name: 'Vostokgorod', style: 'ost', w: W, h: H, layers: { water: {}, bridge: {}, road: {}, plaza: {} }, items: [], units: [], sides: [] };
  PLAN.forEach((p, n) => {
    const [zone, home] = KIND[p.kind], fl = STOREYS[p.kind], seed = Math.floor(r() * 1e6), roof = Math.floor(r() * 5);
    footOf(p).forEach(([x, z, w, d], part) => {
      const [fx, fy] = toField(x, z), hw = Math.round((w * UPM) / 2), hh = Math.round((d * UPM) / 2), mh = hpOf(fl, hw, hh);
      city.push({ kind: p.kind, ost: n, part, roofZ: Math.round(ROOF[p.kind] * UPM), // roofZ: its roof in field units, for what the picture puts on it (the flag)
        x: Math.round(fx), y: Math.round(fy), hw, hh, fl, zone, roof, seed, comp: n, mirror: false, secs: SECS_OF[p.kind] ?? SECS, ...(home ? { pts: 1 } : {}), ...(BOON_OF[p.kind] ? { boon: BOON_OF[p.kind] } : {}), mh, hp: mh, dead: false, dieTick: -1 });
    });
  });
  const town = { x0: Math.min(...city.map((c) => c.x - c.hw)), x1: Math.max(...city.map((c) => c.x + c.hw)) };
  city.push(...riverRects()); city.forEach((c, i) => { c.id = i; });
  city.h = H; city.deco = []; city.$map = map; city.$plaza = null;
  city.$town = town;
  city.$roadRects = ROADS.map(([x, z, w, d]) => [...toField(x - w / 2, z - d / 2), ...toField(x + w / 2, z + d / 2)]);
  city.$cell = 20; city.$nav = { ...city.$town };
  return city;
}

/** The posts of this map (outpost.js): a radio mast for each side. */
export const POSTS = MASTS.map(([x, z], home) => { const [fx, fy] = toField(x, z); return { kind: 'mast', home, x: Math.round(fx), y: Math.round(fy), boxes: [[0, 0, 70]] }; });

export const MAP = { posts: POSTS, v: 1, id: 'vostokgorod', name: 'Vostokgorod', style: 'ost', w: W, h: H, nestX: NEST_X, goal: GOAL, base: BASE, spawnY: (AVENUE - Z0) * UPM, layers: {}, items: [], units: [], sides: [], town: vostokCity };
