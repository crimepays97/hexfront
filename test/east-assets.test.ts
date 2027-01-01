// The town of the map Vostokgorod as pieces of the map editor (map-assets.js `east`, Bene 31.12.2026): its houses, the buildings one takes there, cars, trees and street furniture.
import { describe, it, expect } from "vitest";
// @ts-ignore
import { newMap, cleanMap, mapCity } from "../public/map-data.js";
// @ts-ignore
import { houseOf, wingsOf, shapes } from "../public/map-town.js";
// @ts-ignore
import { ASSETS, GROUPS, EAST_M } from "../public/map-assets.js";
// @ts-ignore
import { sizeOf, ROOF, STOREYS, PLAN } from "../public/ost/plan.js";
// @ts-ignore
import { createRt, rtStep } from "../public/rt.js";
// @ts-ignore
import { simUnit } from "../public/sim.js";
// @ts-ignore
import { houseTop, cityBlast } from "../public/city.js";
// @ts-ignore
import { fallHouse } from "../public/house-fall.js";
// @ts-ignore
import { topBox } from "../public/house-up.js";
// @ts-ignore
import { BOONS, boonKey } from "../public/boons.js";
// @ts-ignore
import { KINDS } from "../public/deco.js";

const EAST = Object.values(ASSETS as Record<string, any>).filter((a) => a.east);
const base = (items: any[]) => { const m = newMap(8000, 4000); m.items = items; return cleanMap(m); };
const match = (map: any) => createRt(5, { probe: true, alt: true, factions: ["aegis", "krasny"], map } as any) as any;
const man = (b: any, team: number, x: number, y: number) => { const u = simUnit(b, { id: b.nid++, t: "sol", w: "ak", team, x, y } as any, 0); b.units.push(u); return u; };
const run = (b: any, ticks: number) => { for (let i = 0; i < ticks; i++) rtStep(b, []); };

describe("the pieces of Vostokgorod in the table of the editor", () => {
  it("has its own group, names in both languages and every kind of building of the town", () => {
    expect(GROUPS.some((g: any) => g.id === "east")).toBe(true);
    expect(EAST.length).toBeGreaterThan(40);
    for (const a of EAST) { expect(a.g).toBe("east"); expect(a.de && a.en, a.id).toBeTruthy(); expect(a.w > 0 && a.h > 0, a.id).toBe(true); }
    const kinds = new Set(EAST.filter((a) => a.east.kind).map((a) => a.east.kind));
    for (const p of PLAN) expect(kinds.has(p.kind), p.kind).toBe(true);
  });
  it("a building stands in its real size, 34 field units a metre, and its place covers all its parts", () => {
    for (const a of EAST.filter((a) => a.east.kind)) {
      const [L, D] = sizeOf({ kind: a.east.kind, o: a.east.o }), [, , w, h] = a.east.parts[0];
      expect(w).toBe(Math.round(L * EAST_M)); expect(h).toBe(Math.round(D * EAST_M));
      expect(a.fl).toBe(STOREYS[a.east.kind]); expect(a.roofZ).toBe(Math.round(ROOF[a.east.kind] * EAST_M));
      for (const [x, y, pw, ph] of a.east.parts) { expect(Math.abs(x) + pw / 2, a.id).toBeLessThanOrEqual(a.w / 2); expect(Math.abs(y) + ph / 2, a.id).toBeLessThanOrEqual(a.h / 2); }
    }
  });
  it("cars are low things with a box and HP, trees and furniture are scenery of a known kind", () => {
    for (const a of EAST.filter((a) => a.east.car)) { expect(a.col).toBe("low"); expect(a.hp).toBeGreaterThan(0); }
    for (const a of EAST.filter((a) => a.east.draw)) { expect(KINDS[a.col], a.id).toBeTruthy(); expect(a.rad).toBeGreaterThan(0); }
  });
  it("homes keep the usual area, the other buildings may have theirs shaped; each of those gives what it gives in the town", () => {
    for (const a of EAST.filter((a) => a.east.kind)) {
      if (a.home) { expect(shapes(a)).toBe(false); expect(a.boon).toBeUndefined(); }
      else { expect(shapes(a)).toBe(true); expect(BOONS[a.boon], a.id).toBeTruthy(); }
    }
  });
});

describe("such a building in the rules", () => {
  // V817: the wings of a fallen hospital went on standing unseen, stopped shots and threw their shadow into the fog; a wing that fell alone stopped the whole picture
  it.each(["eastHospital", "eastSchool", "eastFactory"])("%s has one health and falls as a whole, whichever part is hit", (a) => {
    for (const at of [0, 1]) {
      const b = match(base([{ a, x: 4000, y: 2000, r: 0, s: 1 }, { a: "eastShop", x: 6500, y: 2000, r: 0, s: 2 }])), all = b.city.filter((c: any) => c.east === a), shop = b.city.find((c: any) => c.east === "eastShop"), mh = all[0].mh, ev: any[] = [];
      expect(all.length).toBe(ASSETS[a].east.parts.length); expect(new Set(all.map((c: any) => c.mh)).size).toBe(1);
      cityBlast(b, 4000, 2000, 1500, 100, ev); expect(all.map((c: any) => c.hp)).toEqual(all.map(() => mh - 100)); // a blast over all its parts counts once
      cityBlast(b, all[at].x, all[at].y, 1, mh, ev);
      expect(all.every((c: any) => c.dead && c.dieTick === b.tick)).toBe(true); expect(shop.dead).toBe(false); expect(ev.filter((e) => e.k === "bld").length).toBe(all.length);
    }
  });
  it("a bunker strengthens the whole building", () => {
    const b = match(base([{ a: "eastHospital", x: 4000, y: 2000, r: 0, s: 1 }])), all = b.city.filter((c: any) => c.east), mh = all[0].mh;
    b.hup = [{ i: b.city.indexOf(all[1]), key: "bunker", team: 0 }]; rtStep(b, []);
    for (const c of all) { expect(c.bk).toBe(1); expect(c.hp).toBe(2 * mh); expect(c.mh).toBe(2 * mh); }
  });
  it("a house without a shape of its own falls without an error, its heap rises", () => {
    const it: any = { hb: { traverse() {}, userData: {} } };
    expect(fallHouse(it, 0.9, { id: 3 }, 1)).toBe(true); expect(it.heap).toBeGreaterThan(0.1); expect(fallHouse(it, 60, { id: 3 }, 1)).toBe(false);
  });
  it("a hospital is one building of three boxes, turned with its item", () => {
    const i = { a: "eastHospital", x: 4000, y: 2000, r: 0, s: 1 }, main = houseOf(i), wings = wingsOf(i);
    expect(wings.length).toBe(2); expect(main.east).toBe("eastHospital"); expect(main.part).toBeUndefined(); expect(wings.map((w: any) => w.part)).toEqual([1, 2]);
    expect([main.hw * 2, main.hh * 2]).toEqual([2652, 510]);
    const t = houseOf({ ...i, r: 90 }), tw = wingsOf({ ...i, r: 90 });
    expect([t.hw * 2, t.hh * 2]).toEqual([510, 2652]);
    expect([t.x - 4000, t.y - 2000]).toEqual([-(main.y - 2000), main.x - 4000]); // a quarter to the right: (x, y) -> (-y, x)
    expect([tw[0].x - 4000, tw[0].y - 2000]).toEqual([-(wings[0].y - 2000), wings[0].x - 4000]);
    const city = mapCity(base([i])), cells = city.filter((c: any) => c.east);
    expect(cells.length).toBe(3); expect(new Set(cells.map((c: any) => c.comp)).size).toBe(1); expect(cells.every((c: any) => c.item === 0 && boonKey(c) === "hospital")).toBe(true);
  });
  it("is taken as one house, counts once and gives its bonus to the side that holds it", () => {
    const b = match(base([{ a: "eastHospital", x: 2000, y: 2000, r: 0, s: 1 }, { a: "eastK5s", x: 2000, y: 600, r: 0, s: 2 }]));
    expect(b.hz.ids.length).toBe(2);
    const k = b.hz.ids.findIndex((id: number) => b.city[id].east === "eastHospital"); expect(b.hz.mem[k].length).toBe(3); expect(b.hz.bon?.[k]).toBe("hospital");
    const c = b.city[b.hz.ids[k]]; man(b, 0, c.x, c.y + c.hh + 40);
    run(b, 60 * 25); expect(b.hz.own[k]).toBe(0); expect(b.boon[0].heal).toBe(BOONS.hospital.heal); expect(b.boon[1].heal).toBe(0);
  });
  it("its roof lies at its real height: for the eye on it, for what is drawn on it and for the line of sight over it", () => {
    const tower = houseOf({ a: "eastTower", x: 3000, y: 2000, r: 0, s: 3 });
    expect(houseTop(tower)).toBe(Math.round(48 * EAST_M)); expect(topBox(tower).z).toBe(tower.roofZ);
    expect(houseTop({ fl: 3 })).toBeCloseTo(1.15 * (2 + 3 * 58 + 1.5)); // every other house as before
  });
  it("a car stops a man, a tree is scenery; a map without such pieces has no such house", () => {
    const city = mapCity(base([{ a: "eastTruck", x: 1000, y: 1000, r: 0, s: 0 }, { a: "eastPoplar", x: 1500, y: 1000, r: 0, s: 0 }]));
    const car = city.find((c: any) => c.low && !c.water); expect([car.hw * 2, car.hh * 2]).toEqual([228, 84]); expect(car.hp).toBe(1500);
    expect(city.deco.length).toBe(1); expect(city.deco[0].kind).toBe("tree");
    expect(mapCity(base([{ a: "house22", x: 1000, y: 1000, r: 0, s: 0 }])).some((c: any) => c.east)).toBe(false);
  });
});
