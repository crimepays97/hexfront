// Groups of things kept as an asset of the player's own (map-stamp.js, Bene 31.12.2026): cut out of a map, turned, set down again.
import { describe, it, expect } from "vitest";
// @ts-ignore
import { cutStamp, cleanStamp, turnStamp, pasteStamp, stampRect, stampAt, stampBoxes, STAMP } from "../public/map-stamp.js";
// @ts-ignore
import { newMap, cleanMap, paint, keyOf } from "../public/map-data.js";
// @ts-ignore
import { groundStroke, groundAt } from "../public/map-ground.js";

/** A little quarter: a hospital with a shaped area, a turned house, a palm, a road, a plaza cell, a pond, two curved roads and a patch of paint. */
function quarter() {
  const m = newMap(6000, 3000);
  m.items = [{ a: "hospital", x: 1500, y: 1500, r: 0, s: 1, fl: 4, zone: { r: 400 } }, { a: "house22", x: 2100, y: 1300, r: 90, s: 7, fl: 2 }, { a: "palm", x: 1210, y: 1890, r: 0, s: 1 }, { a: "house22", x: 4000, y: 1500, r: 0, s: 1, fl: 2 }];
  for (let c = 10; c < 24; c++) paint(m, "road", "aegis", keyOf(c, 20));
  paint(m, "plaza", "cobble", keyOf(12, 22)); paint(m, "water", "water", keyOf(22, 22));
  m.roads = [{ k: "aegis", n: 1, p: [[1100, 1150], [1500, 1100], [2300, 1150]] }, { k: "aegis", n: 1, p: [[1100, 1150], [5000, 1100]] }];
  groundStroke(m, 3, { radius: 120, hard: 1 }).to(1800, 2300);
  return cleanMap(m);
}
const RECT = [1000, 1000, 2500, 2500];

describe("a group of things as an asset of the player's own", () => {
  it("takes what lies in the rectangle: items by their middle, cells, a curved road only when all of it is inside, the paint", () => {
    const m = quarter(), s = cutStamp(m, RECT);
    expect([s.w, s.h]).toEqual([1500, 1500]);
    expect(s.items.map((i: any) => [i.a, i.x, i.y])).toEqual([["hospital", 500, 500], ["house22", 1100, 300], ["palm", 210, 890]]);
    expect(s.items[0].zone).toEqual({ r: 400 }); // the shaped area travels with its building
    expect(Object.keys(s.layers.road).length).toBe(14); expect(Object.keys(s.layers.water)).toEqual([String(keyOf(12, 12))]); expect(s.layers.plaza[keyOf(2, 12)]).toBe("cobble");
    expect(s.roads.length).toBe(1); expect(s.roads[0].p[0]).toEqual([100, 150]);
    expect(s.g.length % 6).toBe(0); expect(s.g.length).toBeGreaterThan(60);
    expect(cutStamp(m, [4500, 2000, 5000, 2500])).toBeNull(); expect(cutStamp(m, [0, 0, 50, 50])).toBeNull(); // nothing there, no room
    expect(cleanStamp(JSON.parse(JSON.stringify(s)))).toEqual(s); // it survives the browser's storage
  });
  it("is set down somewhere else with everything in it, and leaves the map it came from alone", () => {
    const m = quarter(), s = cutStamp(m, RECT), was = JSON.stringify(m), to = pasteStamp(m, s, 4200, 1300);
    expect(JSON.stringify(m)).toBe(was); expect(to).not.toBeNull();
    expect(to.items.length).toBe(m.items.length + 3); expect(to.items.at(-3)).toMatchObject({ a: "hospital", x: 4700, y: 1800, zone: { r: 400 } });
    expect(to.layers.road[keyOf(42 + 5, 13 + 10)]).toBe("aegis"); expect(to.layers.water[keyOf(42 + 12, 13 + 12)]).toBe("water");
    expect(to.roads.length).toBe(3); expect(to.roads[2].p[0]).toEqual([4300, 1450]);
    expect(groundAt(to, 1800 + 3200, 2300 + 300)).toEqual(groundAt(m, 1800, 2300)); expect(groundAt(to, 1800 + 3200, 2300 + 300)[0][0]).toBe(3);
    expect(cleanMap(structuredClone(to)).items.length).toBe(to.items.length); // and it is a map the game takes
  });
  it("all or nothing: a building in the way, the rim of the map, a place off the cells", () => {
    const m = quarter(), s = cutStamp(m, RECT);
    expect(pasteStamp(m, s, 1000, 1000)).toBeNull(); // on itself
    expect(pasteStamp(m, s, 3400, 1000)).toBeNull(); // its hospital would stand in the house at 4000
    expect(pasteStamp(m, s, 4600, 1000)).toBeNull(); expect(pasteStamp(m, s, 4200, 1600)).toBeNull(); expect(pasteStamp(m, s, -100, 0)).toBeNull(); // over the rim
    expect(pasteStamp(m, s, 4250, 1300)).toBeNull();
    expect(stampAt(s, 4950, 2050)).toEqual([4200, 1300]);
  });
  it("turned four times it is itself again; once, every piece lies a quarter further", () => {
    const m = quarter(), s = cutStamp(m, [1000, 1000, 2500, 2200]), t = turnStamp(s);
    expect([t.w, t.h]).toEqual([1200, 1500]);
    expect(t.items[0]).toMatchObject({ a: "hospital", x: 700, y: 500, r: 90 }); expect(t.items[1]).toMatchObject({ a: "house22", x: 900, y: 1100, r: 180 });
    expect(Object.keys(t.layers.road).length).toBe(Object.keys(s.layers.road).length);
    expect(t.roads[0].p[0]).toEqual([1050, 100]); expect(t.layers.road[keyOf(1, 0)]).toBe("aegis");
    let q = s; for (let i = 0; i < 4; i++) q = turnStamp(q);
    const sort = (x: any) => ({ ...x, layers: Object.fromEntries(Object.entries(x.layers).map(([k, v]: any) => [k, Object.fromEntries(Object.entries(v).sort())])) });
    expect(sort(q)).toEqual(sort(s));
    const flat = newMap(6000, 3000), down = pasteStamp(cleanMap(flat), t, 3000, 500); expect(down).not.toBeNull(); expect(down.items[0]).toMatchObject({ x: 3700, y: 1000, r: 90 });
  });
  it("the rectangle lies on the cells and is no larger than a group may be; broken groups are none", () => {
    const m = quarter();
    expect(stampRect(m, [1030, 1990], [2440, 1010])).toEqual([1000, 1000, 2500, 2000]);
    const big = stampRect(m, [0, 0], [6000, 3000]); expect(big[2] - big[0]).toBe(STAMP.max);
    expect(cleanStamp(null)).toBeNull(); expect(cleanStamp({ w: 150, h: 100, items: [] })).toBeNull(); expect(cleanStamp({ w: 500, h: 500, items: [{ a: "nope", x: 1, y: 1 }], layers: {} })).toBeNull();
    const s = cleanStamp({ w: 500, h: 500, items: [{ a: "palm", x: 100, y: 100 }, { a: "palm", x: 900, y: 100 }], layers: { road: { 1001: "aegis", 9009: "aegis", 2002: "what" } }, g: [0, 0, 3, 0, 63, 0, 99, 0, 3, 0, 63, 0] });
    expect(s.items.length).toBe(1); expect(s.layers.road).toEqual({ 1001: "aegis" }); expect(s.g).toEqual([0, 0, 3, 0, 63, 0]);
    expect(stampBoxes(cutStamp(m, RECT), 0, 0).length).toBe(3); // the frame and the two houses, not the palm
  });
});
