// @ts-nocheck
// The map editor: its table of assets, the rules of a map and the way it becomes a battlefield. That every asset can be drawn is checked in the browser: test/map-editor-check.mjs.
import { describe, expect, it } from "vitest";
import { ASSETS, GROUPS, LAYERS, LAYER_AT, LAYER_NOT } from "../public/map-assets.js";
import { newMap, cleanMap, mapCity, mapFight, keyOf, paint, paintable, fits, turnBox, houseOf, canStand, roadRuns, roadExtras, WIDE } from "../public/map-data.js";
import { duelStep } from "../public/duel-sim.js";
import { cityBlast } from "../public/city.js";

const item = (a, x, y, r = 0, o = {}) => ({ a, x, y, r, s: 5, fl: ASSETS[a].fl ?? 1, ...o });
const road = (map, kind, c0, r0, c1, r1) => { for (let c = c0; c < c1; c++) for (let r = r0; r < r1; r++) paint(map, "road", kind, keyOf(c, r)); };

describe("map editor: the table", () => {
  it("every asset has both names and a group that exists", () => {
    const groups = new Set(GROUPS.map((g) => g.id));
    for (const [id, a] of Object.entries(ASSETS)) {
      expect(a.id, id).toBe(id); expect(a.de && a.en, id).toBeTruthy(); expect(groups.has(a.g), id).toBe(true); expect(a.w > 0 && a.h > 0, id).toBe(true);
    }
    for (const [layer, kinds] of Object.entries(LAYERS)) { expect(groups.has(LAYER_AT[layer]), layer).toBe(true); expect(LAYER_NOT[layer], layer).toBeTruthy(); for (const n of Object.values(kinds)) expect(n.length).toBe(2); }
  });
  it("the roof that carries the flag lies on its house", () => {
    for (const a of Object.values(ASSETS)) if (a.model) { const [x, y, w, h] = a.top; expect(Math.abs(x) + w <= a.w / 2 && Math.abs(y) + h <= a.h / 2, a.id).toBe(true); expect(a.fl).toBeLessThanOrEqual(6); }
  });
});

describe("map editor: the rules of a map", () => {
  it("a bridge needs water, water takes roads and paving away, paving and road exclude each other", () => {
    const m = newMap(), k = keyOf(5, 5);
    expect(paintable(m, "bridge", k)).toBe(false); expect(paint(m, "plaza", "sand", k)).toBe(true); expect(paint(m, "road", "aegis", k)).toBe(true); expect(m.layers.plaza[k]).toBeUndefined();
    expect(paint(m, "plaza", "mosaic", k)).toBe(true); expect(m.layers.road[k]).toBeUndefined(); expect(paint(m, "water", "water", k)).toBe(true); expect(m.layers.plaza[k]).toBeUndefined();
    expect(paint(m, "road", "aegis", k)).toBe(false); expect(paint(m, "bridge", "stone", k)).toBe(true); expect(paint(m, "bridge", "stone", k)).toBe(false);
  });
  it("cleaning keeps a good map as it is and drops what is unknown", () => {
    const m = newMap(3000, 2000); paint(m, "plaza", "sand", keyOf(3, 3)); m.items.push(item("slab", 1000, 1000, 90, { fl: 5 })); const c = cleanMap(m);
    expect(cleanMap(JSON.parse(JSON.stringify(c)))).toEqual(c); expect(c.items[0].fl).toBe(5); expect(c.layers.plaza[keyOf(3, 3)]).toBe("sand");
    const bad = cleanMap({ ...m, items: [{ a: "nothing", x: 1, y: 1 }, item("slab", 1000, 1000, 0, { fl: 99 })], layers: { plaza: { [keyOf(1, 1)]: "lava" } } }); expect(bad.items.length).toBe(1); expect(bad.items[0].fl).toBe(ASSETS.slab.floors); expect(Object.keys(bad.layers.plaza).length).toBe(0);
  });
  it("small things stand in the lanes of a market, but not in its stalls", () => {
    const m = newMap(); m.items.push(item("market", 2000, 1000)); expect(fits(m, item("crate", 2000, 1080))).toBe(true); expect(fits(m, item("crate", 2145, 1130))).toBe(false); expect(fits(m, item("house11", 2000, 1100))).toBe(false);
  });
  it("parts turn with their item", () => { expect(turnBox([10, 0, 4, 2], 90)).toEqual([-0, 10, 2, 4]); expect(turnBox([10, 5, 4, 2], 180)).toEqual([-10, -5, 4, 2]); expect(turnBox([10, 5, 4, 2], 270)).toEqual([5, -10, 2, 4]); });
});

describe("map editor: roads", () => {
  it("one to four cells side by side are one road, five are two", () => {
    for (let n = 1; n <= WIDE; n++) for (const kind of ["aegis", "dirt"]) { const m = newMap(); road(m, kind, 2, 2, 12, 2 + n); const runs = roadRuns(m); expect(runs.length).toBe(1); expect(runs[0]).toMatchObject({ kind, v: 0, n, len: 1000, x: 700, y: 200 + n * 50 }); }
    const m = newMap(); road(m, "aegis", 2, 2, 7, 14); const runs = roadRuns(m); expect(runs.map((r) => r.n).sort()).toEqual([1, 4]); expect(runs.every((r) => r.v === 1)).toBe(true);
  });
  it("different kinds side by side stay apart, every road cell belongs to exactly one piece", () => {
    const m = newMap(); road(m, "aegis", 2, 2, 12, 3); road(m, "krasny", 2, 3, 12, 4); road(m, "aegis", 20, 0, 22, 20); road(m, "aegis", 14, 8, 30, 10); road(m, "dirt", 40, 4, 43, 7);
    const runs = roadRuns(m), seen = new Set(); for (const o of runs) for (let p = o.p; p < o.p + o.l; p++) for (let q = o.q; q < o.q + o.n; q++) { const k = o.v ? keyOf(q, p) : keyOf(p, q); expect(seen.has(k)).toBe(false); seen.add(k); expect(m.layers.road[k]).toBe(o.kind); }
    expect(seen.size).toBe(Object.keys(m.layers.road).length); expect(roadExtras(m).rects.length).toBeGreaterThan(0);
  });
});

describe("map editor: the battlefield", () => {
  it("a large house has more HP, a lane of a market is open, a gate lets through", () => {
    const m = newMap(); m.items.push(item("house11", 500, 500), item("courtBlock", 1500, 1000), item("market", 3000, 1000), item("cityGate", 4500, 1000)); const c = mapCity(m);
    const [small, large] = c; expect(small.mh).toBe(800); expect(large.mh).toBe(Math.round((500 + ASSETS.courtBlock.fl * 300) * 3)); expect(c.filter((q) => q.item === 2).length).toBe(5);
    expect(canStand(m, c, "ak", 3000, 1070)).toBe(true); expect(canStand(m, c, "ak", 3145, 1130)).toBe(false); expect(canStand(m, c, "ak", 4500, 1000)).toBe(true); expect(canStand(m, c, "ak", 4608, 1000)).toBe(false);
  });
  it("a truck drives through the gate of a wall", () => {
    const m = newMap(3000, 1100); m.sides.forEach((s) => { s.fac = null; }); m.items.push(item("cityGate", 1550, 550, 90), item("cityWall", 1550, 250, 90), item("cityWall", 1550, 850, 90), item("wallTower", 1550, 50), item("wallTower", 1550, 1050));
    m.units = [{ k: "tec", team: 0, x: 500, y: 550 }, { k: "mg", team: 1, x: 2850, y: 550 }]; const f = mapFight(cleanMap(m), 3); let through = false, inWall = 0;
    for (let i = 0; i < 40 * 60 && !f.over && !through; i++) { duelStep(f, []); const u = f.b.units.find((q) => q.team === 0); if (!u) break; if (f.b.city.some((c) => Math.abs(c.x - u.x) < c.hw - 2 && Math.abs(c.y - u.y) < c.hh - 2)) inWall++; if (u.x > 1650) through = true; }
    expect(through).toBe(true); expect(inWall).toBe(0);
  });
  it("the atom bomb fells houses and stalls, never water, main buildings or town walls", () => {
    const m = newMap(); m.items.push(item("slab", 1500, 1000), item("market", 2200, 1000), item("cityWall", 1500, 1300), item("hq", 2500, 1700, 0, { fac: "aegis", team: 0 })); for (let r = 0; r < 40; r++) paint(m, "water", "water", keyOf(30, r));
    const c = mapCity(cleanMap(m)), b = { city: c, units: [], tick: 1 }; cityBlast(b, 2000, 1000, 5000, Infinity, [], true);
    expect(c.filter((q) => q.item === 0 || q.item === 1).every((q) => q.dead)).toBe(true); expect(c.filter((q) => q.mh === Infinity).length).toBeGreaterThan(2); expect(c.filter((q) => q.mh === Infinity).some((q) => q.dead)).toBe(false);
  });
});
