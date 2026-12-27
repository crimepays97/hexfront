// classic-front.js - what stands between the bases and the town of the new "Classic" (Bene 27.12.2026, docs/features/aussenposten-713.md): two dirt roads on each side, a filling station and a
// radio mast, fields, wells, wrecks. Added to the map (classic-v2.js) when a match begins; the map itself, as the editor opens it, stays as it is. Pure data, the same for every match.
// Everything is written for the west side; the east side is its mirror image, so both sides have exactly the same ground.
import { CELL, keyOf } from "../map-town.js";

export const FRONT = {
  w: 20400, // length of the field
  roads: [1800, 4300], // the middle of each road (field units across); each is two cells wide and leads into the street of the town
  posts: [
    { kind: "fuel", a: "fuelStation", x: 3300, y: 2090, r: 180, boxes: [[97, -30, 46], [0, -30, 46], [-94, 39, 66]] }, // boxes: [x, y, radius] of what units walk round, as it stands
    { kind: "mast", a: "radioMast", x: 5400, y: 4020, r: 0, boxes: [[0, 0, 50]] },
  ],
};
/** The posts of both sides: [{ kind, home, x, y, boxes }]. w: length of the field. */
export const frontPosts = (w) => [0, 1].flatMap((home) => FRONT.posts.map((p) => ({ kind: p.kind, home, x: home ? w - p.x : p.x, y: p.y, boxes: p.boxes.map(([x, y, r]) => [home ? -x : x, y, r]) })));

// the scenery: [asset, x, y, degrees]
const FARM = (x, y) => [
  ["cropField", x, y, 0], ["cropField", x + 440, y, 0], ["cropField", x, y + 340, 0],
  ["well", x + 330, y + 270, 0], ["hayStack", x + 420, y + 250, 0], ["hayStack", x + 480, y + 290, 40], ["cart", x + 560, y + 330, 20], ["tarpShelter", x + 400, y + 400, 0], ["tree", x + 250, y + 440, 0], ["bigTree", x + 620, y + 220, 0],
  ["mudWall", x - 240, y - 60, 90], ["mudWall", x - 240, y + 60, 90], ["mudWall", x - 80, y - 190, 0], ["mudWall", x + 60, y - 190, 0], ["datePalm", x - 235, y - 175, 0], ["datePalm", x + 215, y - 185, 0], ["datePalm", x + 215, y + 170, 0],
];
const RUIN = (x, y) => [
  ["mudWall", x, y, 0], ["mudWall", x + 90, y, 0], ["mudWall", x - 55, y + 60, 90], ["mudWall", x + 150, y + 90, 90], ["debris", x + 60, y + 70, 0], ["debris", x + 230, y + 20, 0], ["clayOven", x + 20, y + 110, 0],
  ["carWreck", x + 300, y + 130, 30], ["tyrePile", x + 350, y + 180, 0], ["deadTree", x - 110, y + 150, 0], ["barrels", x + 110, y + 150, 0],
];
const line = (a, x0, x1, step, y, deg = 0) => Array.from({ length: Math.floor((x1 - x0) / step) + 1 }, (_, i) => [a, x0 + i * step, y, deg]);
const WEST = [
  ...FARM(1300, 820), ...FARM(2300, 5080), ...FARM(1700, 2900),
  ...RUIN(3000, 700), ...RUIN(3700, 3080), ...RUIN(4000, 5350), ...RUIN(5150, 2350),
  ...line("powerPole", 500, 6000, 500, 1660), // the line that feeds the station
  ...line("datePalm", 700, 6000, 660, 4455), ["signPost", 600, 1945, 0], ["signPost", 600, 4150, 0], ["billboard", 2700, 1950, 0],
  ["oilDrums", 3520, 2050, 0], ["jerrycans", 3530, 2110, 0], ["carWreck", 3080, 2180, 100], ["tyrePile", 3060, 2110, 0], ["car", 3300, 1965, 0], ["cargo", 3500, 2190, 10],
  ["bagWall", 5260, 4110, 90], ["bagWall", 5400, 3880, 0], ["cargo", 5520, 4060, 80], ["ammoBoxes", 5490, 3950, 0], ["jerrycans", 5300, 3930, 0], ["floodlight", 5290, 4010, 0],
  ["carWreck", 4100, 1920, 20], ["carWreck", 2450, 4180, 170], ["cart", 1500, 4190, 0], ["hedgehog", 5000, 1980, 0], ["hedgehog", 5070, 2030, 0], ["hedgehog", 5010, 4480, 0],
  ["grove", 900, 3050, 0], ["grove", 4550, 3050, 0], ["well", 4640, 3130, 0], ["camp", 4420, 3160, 0], ["grove", 2850, 5700, 0], ["grove", 5500, 900, 0], ["camp", 5350, 5250, 0], ["firePit", 5430, 5190, 0],
];
/** Loose stones, shrubs and grass over the open ground, away from roads, posts and nests. Integer arithmetic only: the rules count what lies here, too. */
function scatter() {
  const kinds = ["dryShrub", "grass", "dryShrub", "grass", "bush", "agave", "grass", "opuntia", "dryShrub", "rocks"], out = []; let q = 20261227;
  const next = (n) => { q = (Math.imul(q, 1103515245) + 12345) & 0x7fffffff; return (q >>> 8) % n; };
  for (let i = 0; i < 230; i++) {
    const x = 420 + next(5500), y = 120 + next(5860), a = kinds[next(kinds.length)], deg = next(360);
    if (FRONT.roads.some((r) => Math.abs(y - r) < 150) || FRONT.posts.some((p) => Math.abs(x - p.x) < 300 && Math.abs(y - p.y) < 220) || (Math.abs(x - 4560) < 260 && (Math.abs(y - 1525) < 260 || Math.abs(y - 4575) < 260))) continue;
    if (WEST.some(([b, u, v]) => Math.abs(u - x) < (b === "cropField" ? 230 : 60) && Math.abs(v - y) < (b === "cropField" ? 180 : 60))) continue;
    out.push([a, x, y, deg]);
  }
  return out;
}
/** A thing of the map that lies on one of the new roads stands beside it in the match: the palm, the barrels. In the streets of the town nothing moves. */
function beside(it) {
  const end = Math.min(it.x, FRONT.w - it.x), r = FRONT.roads.find((y) => Math.abs(it.y - y) < 130);
  return r === undefined || end < 0 || end > 6000 ? it : { ...it, y: r + (it.y < r ? -150 : 150) };
}
/** The map of a match: `map` with the roads, posts and scenery of both sides. */
export function withFront(map) {
  const road = { ...map.layers.road }, items = map.items.map(beside), cols = map.w / CELL, all = [...WEST, ...scatter()];
  for (const y of FRONT.roads) for (const row of [y / CELL - 1, y / CELL]) for (let c = 2; c < 66; c++) for (const col of [c, cols - 1 - c]) { const k = keyOf(col, row); if (!(k in road) && !(k in (map.layers.plaza ?? {}))) road[k] = "dirt"; }
  for (const side of [0, 1]) {
    for (const p of FRONT.posts) items.push({ a: p.a, x: side ? map.w - p.x : p.x, y: p.y, r: p.r, s: 7 });
    all.forEach(([a, x, y, deg], i) => items.push({ a, x: side ? map.w - x : x, y, r: side ? (540 - deg) % 360 : deg, s: i * 7 + 3 }));
  }
  return { ...map, layers: { ...map.layers, road }, items };
}
