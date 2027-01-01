// @ts-nocheck
// The map editor: its table of assets, the rules of a map and the way it becomes a battlefield. That every asset can be drawn is checked in the browser: test/map-editor-check.mjs.
import { describe, expect, it } from "vitest";
import { ASSETS, GROUPS, LAYERS, LAYER_AT, LAYER_NOT } from "../public/map-assets.js";
import { newMap, cleanMap, mapCity, mapFight, keyOf, paint, paintable, fits, turnBox, houseOf, partsOf, canStand, roadRuns, roadExtras } from "../public/map-data.js";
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
    for (const a of Object.values(ASSETS)) if (a.model) { const [x, y, w, h] = a.top, [, , bw, bh] = a.body ?? [0, 0, a.w, a.h]; expect(Math.abs(x) + w <= bw / 2 && Math.abs(y) + h <= bh / 2, a.id).toBe(true); expect(a.fl).toBeLessThanOrEqual(6); }
  });
});

describe("map editor: houses with a yard", () => {
  it("the house and all that comes with it lie inside the item, in every turn", () => {
    for (const a of Object.values(ASSETS)) for (const r of [0, 90, 180, 270]) for (const s of [1, 2, 3]) {
      if (!a.body && !a.with) continue; const i = item(a.id, 2000, 2000, r, { s }), [W, H] = r % 180 ? [a.h, a.w] : [a.w, a.h];
      if (a.body) { const c = houseOf(i); expect(Math.abs(c.x - 2000) + c.hw <= W / 2 && Math.abs(c.y - 2000) + c.hh <= H / 2, a.id + r).toBe(true); }
      for (const p of partsOf(i)) { expect(ASSETS[p.a], p.a).toBeTruthy(); expect(Math.abs(p.x - 2000) <= W / 2 && Math.abs(p.y - 2000) <= H / 2, a.id + r + p.a).toBe(true); }
    }
  });
  it("the cars of a car park do not stand in the house or on each other", () => {
    for (const id of ["supermarket", "parking"]) for (let s = 1; s < 9; s++) {
      const i = item(id, 2000, 2000, 0, { s }), all = partsOf(i), cars = all.filter((p) => p.a === "car"); expect(partsOf(i)).toEqual(all); expect(cars.length).toBeGreaterThan(0);
      cars.forEach((p, n) => cars.slice(n + 1).forEach((q) => expect(Math.abs(p.x - q.x) >= 40 || Math.abs(p.y - q.y) >= 76).toBe(true)));
      if (ASSETS[id].body) { const c = houseOf(i); for (const p of cars) expect(p.y - 34).toBeGreaterThan(c.y + c.hh); }
    }
  });
  it("only the house of a supermarket is taken and blocks, its car park is open and counts its scenery once", () => {
    const m = newMap(); m.items.push(item("supermarket", 2000, 1500)); const c = mapCity(cleanMap(m)); expect(c.length).toBe(1); expect(c[0]).toMatchObject({ x: 2000, y: 1350, mh: 2000 });
    expect(canStand(m, c, "ak", 2000, 1660)).toBe(true); expect(canStand(m, c, "ak", 2000, 1400)).toBe(false); expect(c.deco.length).toBe(partsOf(m.items[0]).length); expect(new Set(c.deco.map((d) => d.part)).size).toBe(c.deco.length);
  });
  it("small things stand in a yard, but not in the house, and no second house does", () => {
    const m = newMap(); m.items.push(item("supermarket", 2000, 1500)); expect(fits(m, item("crate", 2000, 1660))).toBe(true); expect(fits(m, item("crate", 2000, 1350))).toBe(false); expect(fits(m, item("house11", 2000, 1700))).toBe(false);
  });
  it("a tank crosses the car park, the house can fall", () => {
    const m = newMap(4200, 1600); m.sides.forEach((s) => { s.fac = null; }); m.items.push(item("supermarket", 1500, 700)); m.units = [{ k: "kol", team: 0, x: 900, y: 860 }, { k: "mg", team: 1, x: 4000, y: 860 }]; // both reach 50 m
    const f = mapFight(cleanMap(m), 3); let far = 0; for (let i = 0; i < 40 * 60 && !f.over; i++) { duelStep(f, []); far = Math.max(far, f.b.units.find((u) => u.team === 0)?.x ?? 0); } expect(far).toBeGreaterThan(1750);
    cityBlast(f.b, 1500, 550, 400, Infinity, [], true); expect(f.b.city[0].dead).toBe(true);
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
  it("cells side by side are one road, however many there are", () => {
    for (const n of [1, 2, 4, 5, 9]) for (const kind of ["aegis", "dirt"]) { const m = newMap(); road(m, kind, 2, 2, 22, 2 + n); const runs = roadRuns(m); expect(runs.length).toBe(1); expect(runs[0]).toMatchObject({ kind, n, v: 0 }); }
    const m = newMap(); road(m, "aegis", 2, 2, 8, 30); const runs = roadRuns(m); expect(runs.map((r) => [r.n, r.v])).toEqual([[6, 1]]);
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

describe("map editor: the field of Classic as a template", () => {
  it("has every house of the town exactly where it stands in the match, and loses nothing on loading", async () => {
    const { classicMap } = await import("../public/maps/classic.js"), { makeCity } = await import("../public/city.js"), { RT } = await import("../public/rt.js");
    const raw = classicMap(), m = cleanMap(raw), town = makeCity(RT.w, RT.h, RT.nestX), city = mapCity(m), at = (l: any[]) => l.filter((c) => !c.stall).map((c) => [c.x, c.y, c.hw, c.hh, c.fl, c.mh].join()).sort();
    expect(m.items.length).toBe(raw.items.length); expect(m.w).toBe(RT.w); expect(at(city)).toEqual(at(town));
    expect(city.filter((c: any) => c.stall).length).toBe(town.filter((c: any) => c.stall).length);
  });
});

describe("map editor: the range circle (Bene 27.12.2026)", () => {
  it("is the range the unit has in the test fight, with minimum range and research, and leaves the fight alone", async () => {
    const { reachOf } = await import("../public/map-data.js"), { statsFor } = await import("../public/sim.js"), { duelCards } = await import("../public/duel-sim.js");
    const m = newMap(6000, 3000); m.sides[0].fac = "aegis"; const cards = duelCards("aegis"); m.units = cards.map((k: string, i: number) => ({ k, team: 0, x: 300 + i * 200, y: 1500 }));
    const f = mapFight(cleanMap(m), 3), n = f.b.units.length, nid = f.b.nid;
    for (const q of f.men) expect(reachOf(f, q.k, 0)?.r ?? 0, q.k).toBe(statsFor(f.b, q.u).r || 0);
    expect(reachOf(f, "mor", 0)!.min).toBe(750); expect(reachOf(f, "wire", 0)).toBeNull(); expect([f.b.units.length, f.b.nid]).toEqual([n, nid]);
  });
});
